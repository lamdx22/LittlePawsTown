// What all building sites have in common: what it costs, the carpenter who hammers away at the nearest one, the sign that counts
// down, and the lunch that finishes the work.
import * as THREE from 'three';
import type { Act } from '../core/acts';
import { Actor } from '../core/actors';
import { sfx } from '../core/audio';
import { flow } from '../core/flow';
import { burst } from '../core/fx';
import { me } from '../core/player';
import { el, fly, icon, tag, toast, untag } from '../core/ui';
import { phrase } from '../core/words';
import type { Circle } from '../core/world';
import { bag, has, pay, take } from './bag';
import { ITEMS, ITEM_IDS, label } from './items';
import type { ItemId } from './items';
import { chapter } from './progress';
import { canMake } from './slots';
import { count } from './stats';
import './build.css';

export interface Bill { cost: number; /** what has to be brought along */ goods?: Partial<Record<ItemId, number>> }
const goodsOf = (b: Bill): [ItemId, number][] => Object.entries(b.goods ?? {}) as [ItemId, number][];
/** The first thing it needs that the player cannot make yet. */
export const unknown = (b: Bill): ItemId | undefined => goodsOf(b).map(([id]) => id).find((id) => !canMake(id) || ITEMS[id].from > chapter());
export const affords = (b: Bill): boolean => bag.coins >= b.cost && goodsOf(b).every(([id, n]) => has(id) >= n);
/** Pay, and hand over the goods. When something is missing it is said, and nothing is taken. */
export function settle(b: Bill): boolean {
  const miss = goodsOf(b).find(([id, n]) => has(id) < n);
  if (bag.coins < b.cost || miss) {
    sfx('bad');
    toast(bag.coins < b.cost ? phrase`You need ${b.cost - bag.coins} more coins` : phrase`Bring ${miss![1]} ${label(miss![0]).toLowerCase()} first`);
    return false;
  }
  pay(b.cost);
  for (const [id, n] of goodsOf(b)) take(id, n);
  return true;
}
/** How long it takes, what else there is to know, and what has to be brought. */
export function facts(b: Bill, seconds: number, ...more: (Node | false)[]): HTMLElement[] {
  const lacks = unknown(b);
  return [
    el('div', { class: 'facts' }, el('span', {}, phrase`Ready in ${tellTime(seconds)}`), ...more, ...goodsOf(b).map(([id, n]) => el('span', { class: has(id) < n ? 'less' : '' }, icon(id), `${Math.min(has(id), n)}/${n}`))),
    ...(lacks ? [el('small', { class: 'less' }, phrase`You will learn about ${label(lacks).toLowerCase()} later in the story.`)] : []),
  ];
}

export const tellTime = (s: number): string => (s < 60 ? phrase`${Math.ceil(s)} s` : s < 3600 ? phrase`${Math.ceil(s / 60)} min` : phrase`${Math.floor(s / 3600)} h ${Math.ceil((s % 3600) / 60)} min`);
const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** A sign over a building site: what is left of the time. */
export interface Countdown { tell(left: number, total: number): void; off(): void }
export function countdown(x: number, y: number, z: number): Countdown {
  const words = el('span', {}), bar = el('i', { class: 'bar' }), t = tag(el('div', { class: 'timer' }, words, bar), new THREE.Vector3(x, y, z));
  return {
    tell(left, total) { words.textContent = clock(Math.max(0, left)); bar.style.setProperty('--p', `${Math.max(0, 1 - left / total)}`); },
    off() { untag(t); },
  };
}

/** The lunch basket: one dish and the work is done. */
const lunch = (): ItemId | undefined => ITEM_IDS.filter((id) => ITEMS[id].kind === 'dish' && has(id) > 0).sort((a, b) => ITEMS[a].price - ITEMS[b].price)[0];
/** What there is to do at a building site: wait, or bring something to eat. */
export function siteAct(one: Pick<Act, 'key' | 'at' | 'r' | 'body'>, left: number, finish: () => void): Act {
  const food = lunch();
  return food
    ? { ...one, img: food, text: 'Bring lunch', run: () => { take(food); finish(); count('lunches'); me.strike('cheer'); fly('Finished!', one.at); } }
    : { ...one, img: 'jam', text: phrase`Ready in ${tellTime(Math.max(5, Math.ceil(left / 5) * 5))}`, off: true, run: () => toast('Bring the carpenter something you cooked, and it is done at once') };
}

/** A building site: its middle, half its width, and how far in front of the middle the carpenter works. */
export interface Job { key: string; x: number; z: number; hw: number; front: number }
/** Rusty's cousin, always at the building site that is nearest to the player. */
export class Carpenter {
  private dog: Actor | null = null;
  private job = '';
  private beat = 0;
  tick(dt: number, jobs: Job[]): void {
    const far = (j: Job): number => Math.hypot(j.x - me.pos.x, j.z - me.pos.z), j = jobs.sort((a, b) => far(a) - far(b))[0];
    if (!j || far(j) > 45) { this.dog?.leave(); this.dog = null; this.job = ''; return; }
    if (!this.dog || this.job !== j.key) {
      this.dog?.leave();
      this.job = j.key;
      this.dog = new Actor('dog', j.x - j.hw * 0.55, j.z + j.front + 0.55, 0.96, 0.62);
      this.dog.tool('trowel');
    }
    const { dog } = this;
    dog.speed = 0;
    dog.face(j.x - j.hw * 0.4, j.z);
    if ((this.beat -= dt) <= 0) {
      this.beat = 0.75;
      dog.strike('dig');
      if (dog.pos.distanceTo(me.pos) < 12) sfx('hammer');
      burst(new THREE.Vector3(j.x + (Math.random() - 0.5) * j.hw * 1.2, dog.pos.y, j.z + j.front), ['#e9dcc0', '#d7b98a', '#fff4dc'], 5, { y: 0.4 + Math.random() * 2, out: 1.2, up: 1.4, size: 0.1 });
    }
    dog.update(dt, flow.now);
  }
}

/** Circles that fill a piece of ground, from the back at `z0` to the front at `z1`. */
export function filled(x: number, hw: number, z0: number, z1: number): Circle[] {
  const R = 0.62, dz = z1 - z0, nx = Math.ceil((hw * 2) / 1.1), nz = Math.ceil(dz / 1.1);
  return Array.from({ length: (nx + 1) * (nz + 1) }, (_, i) => ({ x: x - hw + R * 0.8 + ((i % (nx + 1)) / nx) * (hw * 2 - R * 1.6), z: z0 + R * 0.8 + (Math.floor(i / (nx + 1)) / nz) * (dz - R * 1.6), r: R }));
}

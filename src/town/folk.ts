// The neighbours in the street: where they stand and stroll, and what floats over their heads.
// Modules borrow them: `sendOn` gives one something to do, `showBubble` and `say` speak for them.
import { Actor } from '../core/actors';
import { flow } from '../core/flow';
import { STROLLS } from '../core/hub';
import type { GameModule } from '../core/module';
import { findPath, follow, lengthOf } from '../core/path';
import { awaited, me } from '../core/player';
import { el, tag, untag } from '../core/ui';
import type { Tag } from '../core/ui';
import { shot } from '../core/view';
import { hasModel } from '../core/assets';
import { NPCS, NPC_IDS } from './people';
import type { NpcId } from './people';
import * as THREE from 'three';

/** Something a neighbour is busy with, called every frame until it returns true. */
export type Task = (f: Folk, dt: number) => boolean;
export interface Folk {
  id: NpcId;
  a: Actor;
  /** someone is talking to them: they stand and listen */
  busy: boolean;
  task: Task | null;
  path: THREE.Vector3[];
  strolling: boolean;
  /** until they change their mind about where to go */
  t: number;
  bubble: Tag | null;
  sig: string;
  /** seconds their own words still hang there */
  said: number;
}
export const folk: Folk[] = [];
export const personOf = (id: NpcId): Folk => folk.find((f) => f.id === id)!;
/** The act of talking to someone is always called this, so that they wait for a player who is on the way. */
export const talkKey = (id: NpcId): string => `npc_${id}`;

/** Neighbours who have time: not keeping shop, not talking, not already sent somewhere. */
export const idlers = (): Folk[] => folk.filter((f) => !NPCS[f.id].home && !f.busy && !f.task);
export function sendOn(f: Folk, x: number, z: number, task: Task): void {
  f.path = findPath(f.a.pos, x, z, true);
  f.task = task;
  f.a.strike('none');
}
/** One step along their path, unless the player stands closer than `gap`. True once they are there. */
export function step(f: Folk, dt: number, speed: number, gap = 0.75): boolean {
  const d = follow(f.path, f.a.pos, 0.25);
  if (!d) return true;
  if (Math.hypot(me.pos.x - f.a.pos.x, me.pos.z - f.a.pos.z) >= gap) f.a.move(d[0], d[1], speed, dt);
  return false;
}

const over = (f: Folk): THREE.Vector3 => f.a.pos.clone().setY(f.a.pos.y + f.a.top + 0.15);
/** Words over their head for a moment. */
export function say(f: Folk, text: string): void {
  untag(f.bubble);
  f.sig = 'say';
  f.said = 1.4;
  f.bubble = tag(el('div', { class: 'bubble' }, el('p', { style: 'font-size:1em' }, text)), over(f), 1.5);
}
/** A lasting bubble. Call it every frame: it is drawn again only when `sig` changes, and an empty `sig` takes it away. */
export function showBubble(f: Folk, sig: string, draw: () => HTMLElement): void {
  if (f.said > 0 || sig === f.sig) return;
  untag(f.bubble);
  f.sig = sig;
  f.bubble = sig ? tag(draw(), over(f)) : null;
}

function idle(f: Folk, dt: number): void {
  const { a } = f, home = NPCS[f.id].home;
  const far = a.pos.distanceTo(me.pos);
  if (home) { if (far < 3) a.face(me.pos.x, me.pos.z); else a.heading = home[2]; return; }
  if (f.strolling) {
    if (a.pose === 'cheer') a.strike('none');
    // someone strolling stops for a player who stands next to them
    if (step(f, dt, 1.35, me.speed === 0 ? 1.6 : 0.75) || f.t < -14) { f.strolling = false; f.t = 3 + Math.random() * 6; }
    return;
  }
  if (a.pose === 'cheer' && a.t > 0.9) a.strike('none');
  if (far < 1.8) a.face(me.pos.x, me.pos.z);
  if (f.t > 0) return;
  // mostly not too far: of two places the nearer one
  const [x, z] = [0, 0].map(() => STROLLS[(Math.random() * STROLLS.length) | 0]).sort((p, q) => Math.hypot(p[0] - a.pos.x, p[1] - a.pos.z) - Math.hypot(q[0] - a.pos.x, q[1] - a.pos.z))[0];
  f.path = findPath(a.pos, x + Math.random() - 0.5, z + Math.random() - 0.5, true);
  f.strolling = true;
  f.t = lengthOf(f.path, a.pos) / 1.35;
}

export const folkService: GameModule = {
  id: 'folk',
  icons() {
    for (const n of NPC_IDS) shot(`face_${n}`, ['head', 'eyes', 'body', 'armL', 'armR'].map((p) => `${n}_${p}`).filter(hasModel), 0.25, 0.08);
  },
  init() {
    for (const id of NPC_IDS) {
      const { home, start = [0, 0], size = 1 } = NPCS[id];
      const [x, z] = home ?? start;
      const a = new Actor(id, x, z, size);
      if (home) a.heading = a.g.rotation.y = home[2];
      folk.push({ id, a, busy: false, task: null, path: [], strolling: false, t: Math.random() * 3, bubble: null, sig: '', said: 0 });
    }
  },
  reset() {
    for (const f of folk) {
      f.busy = f.strolling = false;
      f.task = null;
      f.t = Math.random() * 2;
      f.said = 0;
      f.a.strike('none');
      untag(f.bubble);
      f.bubble = null;
      f.sig = '';
    }
  },
  tick(dt) {
    const wanted = awaited();
    for (const f of folk) {
      f.t -= dt;
      f.said -= dt;
      f.a.speed = 0;
      if (f.busy || wanted === talkKey(f.id)) f.a.face(me.pos.x, me.pos.z);
      else if (!f.task) idle(f, dt);
      else if (f.task(f, dt)) { f.task = null; f.strolling = false; f.t = 0.2; }
      f.a.update(dt, flow.now);
      f.bubble?.at.copy(over(f));
    }
  },
};

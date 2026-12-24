// The player's own stall: put goods on trays, set a price, and neighbours come to buy.
import * as THREE from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { bonus } from '../../core/bonus';
import { burst } from '../../core/fx';
import type { GameModule } from '../../core/module';
import { me } from '../../core/player';
import { slice, touch } from '../../core/save';
import { coin, el, fly, openPanel, toast } from '../../core/ui';
import { shot } from '../../core/view';
import { STALL, scene } from '../../core/world';
import { earn, give, goods, has, take, worth } from '../../town/bag';
import { cell } from '../../town/cells';
import { idlers, say, sendOn, step } from '../../town/folk';
import type { Folk, Task } from '../../town/folk';
import { hearts } from '../../town/friends';
import { ITEMS } from '../../town/items';
import type { ItemId } from '../../town/items';
import { level } from '../../town/levels';
import { NPCS } from '../../town/people';
import type { NpcId } from '../../town/people';
import { means, stallNotes, upgrades } from '../../town/slots';
import { count } from '../../town/stats';
import { CUSTOMER_EVERY, PRICES, TRAYS, TRAY_SIZE } from './data';
import './style.css';

interface Tray { item: ItemId; n: number; price: number }
const stall = slice('stall', () => ({ trays: [] as Tray[] }));
const trayCount = (): number => TRAYS[level('stall')];

const local = (lx: number, lz: number): THREE.Vector3 => {
  const c = Math.cos(STALL.r), s = Math.sin(STALL.r);
  return new THREE.Vector3(STALL.x + lx * c + lz * s, 0, STALL.z - lx * s + lz * c);
};
const FRONT = local(0, 1.5);

/** The goods on the counter. */
const shelf = new THREE.Group();
function drawShelf(): void {
  shelf.clear();
  stall.trays.forEach((t, i) => {
    const x = ((i + 0.5) / trayCount() - 0.5) * 2.7;
    const k = Math.min(t.n, 4);
    for (let j = 0; j < k; j++) {
      const m = make(`item_${t.item}`);
      m.scale.setScalar(0.72);
      m.position.set(x + ((j % 2) - 0.5) * (k > 1 ? 0.26 : 0), 0, k > 2 ? (j < 2 ? -0.12 : 0.2) : 0.05);
      m.rotation.y = j * 1.3;
      shelf.add(m);
    }
  });
}

// ───────── customers ─────────
const QUEUE = [local(-0.85, 1.35), local(0.1, 1.4), local(1.0, 1.35)];
const taken = QUEUE.map(() => false);
let next = 2;

const likes = (id: NpcId, item: ItemId): boolean => NPCS[id].likes.includes(item);
function buy(f: Folk): void {
  const { trays } = stall;
  if (!trays.length) { say(f, '…'); return; }
  // what they like is three times as tempting
  const pull = (t: Tray): number => (likes(f.id, t.item) ? 3 : 1);
  let r = Math.random() * trays.reduce((s, t) => s + pull(t), 0);
  const tray = trays.find((t) => (r -= pull(t)) <= 0) ?? trays[0];
  const p = PRICES[tray.price];
  if (Math.random() > p.chance + (likes(f.id, tray.item) ? 0.25 : 0) + hearts(f.id) * 0.05) { say(f, 'Hmm…'); return; }
  const n = Math.min(tray.n, 1 + (Math.random() < 0.4 ? 1 : 0) + (tray.price === 0 && Math.random() < 0.5 ? 1 : 0));
  const gain = Math.max(1, Math.round(worth(tray.item) * p.mul * n));
  tray.n -= n;
  if (tray.n <= 0) trays.splice(trays.indexOf(tray), 1);
  earn(gain);
  count('sold', n);
  count(`sold_${tray.item}`, n);
  if (ITEMS[tray.item].kind === 'dish') count('sold_cooked', n);
  drawShelf();
  fly(`+${gain}`, f.a.pos, coin());
  burst(f.a.pos, ['#f0b83e', '#ffe89a'], 7, { y: 1.3, up: 2.6, size: 0.05 });
  sfx('coin');
  f.a.strike('cheer');
}
/** Walk up, look, buy or not, leave. */
function visit(slot: number): Task {
  let stage: 'come' | 'look' | 'leave' = 'come', t = 35;
  return (f, dt) => {
    t -= dt;
    if (stage === 'come') {
      // with the player standing at the counter, being almost there is enough
      const inTheWay = f.a.pos.distanceTo(me.pos) < 0.8 && f.a.pos.distanceTo(QUEUE[slot]) < 1.6;
      if (!step(f, dt, 2.3) && !inTheWay && t > 0) return false;
      stage = 'look';
      t = 0.9;
      f.a.strike('none');
    }
    f.a.face(STALL.x, STALL.z);
    if (t > 0) return false;
    if (stage === 'look') {
      stage = 'leave';
      t = 1.4;
      buy(f);
      if (f.a.pose === 'none' && f.said <= 0) f.a.strike('talk');
      return false;
    }
    f.a.strike('none');
    taken[slot] = false;
    return true;
  };
}
function callCustomer(): void {
  const slot = taken.indexOf(false), free = idlers();
  if (!stall.trays.length || slot < 0 || !free.length) return;
  // the nearest one, or somebody from the nearer half: from the other side of the houses it is a long way around
  free.sort((a, b) => a.a.pos.distanceTo(FRONT) - b.a.pos.distanceTo(FRONT));
  taken[slot] = true;
  sendOn(free[Math.random() < 0.6 ? 0 : (Math.random() * Math.ceil(free.length / 2)) | 0], QUEUE[slot].x, QUEUE[slot].z, visit(slot));
}

// ───────── the panel ─────────
function fill(id: ItemId): void {
  let t = stall.trays.find((q) => q.item === id && q.n < TRAY_SIZE);
  if (!t) {
    if (stall.trays.length >= trayCount()) { toast('Every tray is taken'); return; }
    t = { item: id, n: 0, price: stall.trays.find((q) => q.item === id)?.price ?? 1 };
    stall.trays.push(t);
  }
  const n = Math.min(has(id), TRAY_SIZE - t.n);
  take(id, n);
  t.n += n;
  count('stocked', n);
  sfx('pop');
  drawShelf();
}
function empty(t: Tray): void {
  give(t.item, t.n);
  stall.trays.splice(stall.trays.indexOf(t), 1);
  touch();
  sfx('tap');
  drawShelf();
}
function openStall(): void {
  const notes = stallNotes.all().map((f) => f()).filter((s) => s !== null);
  openPanel('Your stall', (b, redraw) => {
    const trays = Array.from({ length: trayCount() }, (_, i) => {
      const t = stall.trays[i];
      if (!t) return el('div', { class: 'tray none' }, 'Empty tray');
      return el('div', { class: 'tray' },
        cell(t.item, t.n, () => { empty(t); redraw(); }, `${Math.round(worth(t.item) * PRICES[t.price].mul)} each`),
        el('div', { class: 'seg', role: 'group', 'aria-label': 'Price' }, ...PRICES.map((p, k) => el('button', { class: k === t.price ? 'sel' : '', onclick: () => { t.price = k; touch(); sfx('tap'); redraw(); } }, p.name))));
    });
    const g = goods();
    b.append(
      el('div', { class: 'trays' }, ...trays),
      el('h3', {}, g.length ? 'Touch something to put it on the stall' : 'Nothing in your basket to sell yet'),
      el('div', { class: 'grid' }, ...g.map((i) => cell(i, has(i), () => { fill(i); redraw(); }))),
      el('p', { class: 'aside-note' }, 'Touch a tray to take the goods back.'));
  }, { img: 'up_stall', tone: 'var(--red)', sub: () => notes[0] ?? 'What would you like to sell?' });
}

export const stallModule: GameModule = {
  id: 'stall',
  places: { stall: { at: () => FRONT, front: 0.1, arrow: 3.1 } },
  icons() { shot('up_stall', ['stall'], 0.4, 0.35); },
  init() {
    shelf.position.set(STALL.x, 0.92, STALL.z);
    shelf.rotation.y = STALL.r;
    scene.add(shelf);
    means.add(() => stall.trays.length > 0);
    upgrades.add({ id: 'stall', name: 'Bigger stall', text: TRAYS.slice(1).map((n) => `${n} trays`), cost: [70, 180, 360], bought: drawShelf }, 10);
  },
  reset() {
    taken.fill(false);
    next = 2;
    drawShelf();
  },
  tick(dt) {
    if ((next -= dt) > 0) return;
    next = (CUSTOMER_EVERY / bonus('customers', 1)) * (0.75 + Math.random() * 0.5);
    callCustomer();
  },
  acts: () => [{ key: 'stall', at: new THREE.Vector3(STALL.x, 0, STALL.z), r: 2.15, img: 'up_stall', text: 'Your stall', body: [2.2, 1.2], run: openStall }],
};

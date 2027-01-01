// The player's own stall: put goods on trays, set a price, and neighbours come to buy. It has two counters, on Market Square and at the farm,
// and one set of trays: whatever was laid out is on the counter that the player is nearer to.
import * as THREE from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { bonus } from '../../core/bonus';
import { MARKET } from '../../core/farmland';
import { burst } from '../../core/fx';
import { by } from '../../core/hub';
import type { Stand } from '../../core/hub';
import type { GameModule } from '../../core/module';
import { me } from '../../core/player';
import { slice, touch } from '../../core/save';
import { button, closePanel, coin, el, fly, openPanel, toast } from '../../core/ui';
import { shot } from '../../core/view';
import { STALL, scene } from '../../core/world';
import { earn, give, goods, has, take, worth } from '../../town/bag';
import { cell } from '../../town/cells';
import { beside, folk, hurry, idlers, say, sendOn, step, talkKey } from '../../town/folk';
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
import { vi } from './vi';
import './style.css';
import { phrase } from '../../core/words';

interface Tray { item: ItemId; n: number; price: number }
const stall = slice('stall', () => ({ trays: [] as Tray[] }));
const trayCount = (): number => TRAYS[level('stall')];

interface Counter {
  at: THREE.Vector3; r: number;
  /** The player keeps shop at the end of the counter: the goods and the customers can be seen from there. */
  front: THREE.Vector3;
  /** along the counter, so that there is room for customers wherever the player stands */
  queue: THREE.Vector3[];
  /** around these corners somebody comes who was far away when they were called */
  corners: [number, number][];
}
const counter = (s: Stand, corners: [number, number][]): Counter => {
  const spot = (right: number, front: number): THREE.Vector3 => { const [x, z] = by(s, right, front); return new THREE.Vector3(x, 0, z); };
  return { at: new THREE.Vector3(s.x, 0, s.z), r: s.r, front: spot(1.75, 1.1), queue: [spot(-1.75, 1.15), spot(-1, 1.35), spot(-0.2, 1.4), spot(0.62, 1.4), spot(1.45, 1.3)], corners };
};
const COUNTERS = [counter(STALL, []), counter(MARKET.stall, [[71, 57], [79.8, 51], [62, 50], [84, 61], [79.8, 38]])];
let here = COUNTERS[0];
/** Somebody halfway between the two does not make the goods jump to and fro. */
const LOYAL = 6;
function nearer(): boolean {
  const far = (c: Counter): number => c.at.distanceTo(me.pos) - (c === here ? LOYAL : 0), to = COUNTERS.reduce((a, b) => (far(b) < far(a) ? b : a));
  if (to === here) return false;
  here = to;
  shelf.position.set(here.at.x, 0.92, here.at.z);
  shelf.rotation.y = here.r;
  return true;
}

/** The goods on the counter: from the middle outwards, and as wide apart as there is room, so that one kind alone looks like something, too. */
const shelf = new THREE.Group();
const COUNTER = 2.6;
function drawShelf(): void {
  shelf.clear();
  const { trays } = stall, room = Math.min(1.05, COUNTER / Math.max(1, trays.length)), wide = room > 0.8 ? 3 : 2, gap = room / (wide + 0.4);
  trays.forEach((t, i) => {
    const n = Math.min(t.n, wide * 2), front = Math.ceil(n / 2);
    for (let j = 0; j < n; j++) {
      const back = j >= front, row = back ? n - front : front, m = make(`item_${t.item}`);
      m.scale.setScalar(0.84);
      m.position.set((i - (trays.length - 1) / 2) * room + ((back ? j - front : j) - (row - 1) / 2) * gap, back ? 0.05 : 0, n < 2 ? 0.05 : back ? -0.16 : 0.2);
      m.rotation.y = j * 1.3;
      shelf.add(m);
    }
  });
}

// ───────── customers ─────────
const PLACES = COUNTERS[0].queue.length, AT_ONCE = 3;
/** The visit that each place is meant for. It is free again once nobody is on that visit, however it ended. */
const visits: (Task | null)[] = Array.from({ length: PLACES }, () => null);
const taken = (slot: number): boolean => folk.some((f) => !!f.task && f.task === visits[slot]);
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
  const to = here;
  let stage: 'come' | 'look' | 'leave' = 'come', t = 35;
  return (f, dt) => {
    t -= dt;
    // the goods are at the other counter now
    if (to !== here) return true;
    if (stage === 'come') {
      // with the player standing at the counter, being almost there is enough
      const inTheWay = f.a.pos.distanceTo(me.pos) < 0.8 && f.a.pos.distanceTo(to.queue[slot]) < 1.6;
      if (!step(f, dt, 2.3) && !inTheWay && t > 0) return false;
      stage = 'look';
      t = 0.9;
      f.a.strike('none');
    }
    f.a.face(to.at.x, to.at.z);
    if (t > 0) return false;
    if (stage === 'look') {
      stage = 'leave';
      t = 1.4;
      buy(f);
      if (f.a.pose === 'none' && f.said <= 0) f.a.strike('talk');
      return false;
    }
    f.a.strike('none');
    return true;
  };
}
/** Where the next one may stand: not on somebody else's paws, and least of all on the player's. */
function freeSpot(): number {
  const free = here.queue.map((q, i) => ({ i, d: q.distanceTo(me.pos) })).filter(({ i }) => !taken(i));
  return PLACES - free.length >= AT_ONCE ? -1 : free.filter(({ d }) => d > 0.95).sort((a, b) => b.d - a.d)[0]?.i ?? -1;
}
function callCustomer(): void {
  const slot = freeSpot(), free = idlers();
  if (!stall.trays.length || slot < 0 || !free.length) return;
  // the nearest one, or somebody from the nearer half: from the other side of the houses it is a long way around
  free.sort((a, b) => a.a.pos.distanceTo(here.front) - b.a.pos.distanceTo(here.front));
  const f = free[Math.random() < 0.6 ? 0 : (Math.random() * Math.ceil(free.length / 2)) | 0], { x, z } = here.queue[slot];
  hurry(f, x, z, here.corners);
  sendOn(f, x, z, visits[slot] = visit(slot));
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
        cell(t.item, t.n, () => { empty(t); redraw(); }, phrase`${Math.round(worth(t.item) * PRICES[t.price].mul)} each`),
        el('div', { class: 'seg', role: 'group', 'aria-label': 'Price' }, ...PRICES.map((p, k) => el('button', { class: k === t.price ? 'sel' : '', onclick: () => { t.price = k; touch(); sfx('tap'); redraw(); } }, p.name))));
    });
    const g = goods();
    b.append(
      el('div', { class: 'trays' }, ...trays),
      el('h3', {}, g.length ? 'Touch something to put it on the stall' : stall.trays.length ? 'All laid out! Now let them look' : 'Nothing in your basket to sell yet'),
      el('div', { class: 'grid' }, ...g.map((i) => cell(i, has(i), () => { fill(i); redraw(); }))),
      ...(stall.trays.length ? [el('p', { class: 'aside-note' }, 'Touch a tray to take the goods back.')] : []));
  }, {
    img: 'up_stall', tone: 'var(--red)', sub: () => notes[0] ?? 'What would you like to sell?',
    foot: () => [stall.trays.length ? button('Open the stall', closePanel, 'main') : button('Later', closePanel, 'plain')],
  });
}

export const stallModule: GameModule = {
  id: 'stall',
  words: { vi },
  places: { stall: { at: () => here.front, front: 0, arrow: 2.6 } },
  icons() { shot('up_stall', ['stall'], 0.4, 0.35); },
  init() {
    shelf.position.set(here.at.x, 0.92, here.at.z);
    shelf.rotation.y = here.r;
    scene.add(shelf);
    means.add(() => stall.trays.length > 0);
    upgrades.add({ id: 'stall', name: 'Bigger stall', text: TRAYS.slice(1).map((n) => phrase`${n} trays`), cost: [70, 180, 360], bought: drawShelf }, 10);
  },
  reset() {
    visits.fill(null);
    nearer();
    next = 2;
    drawShelf();
  },
  tick(dt) {
    if (nearer()) next = 2;
    if ((next -= dt) > 0) return;
    next = (CUSTOMER_EVERY / bonus('customers', 1)) * (0.75 + Math.random() * 0.5);
    callCustomer();
  },
  acts() {
    // whoever comes to buy does not take the button away from the one who sells
    const guest = beside();
    return [{ key: 'stall', at: here.at, r: 2.4, img: 'up_stall', text: 'Your stall', pair: guest && talkKey(guest.id), body: [2.2, 1.2], run: openStall }];
  },
};

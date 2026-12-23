// The neighbours: where they stroll, what they order, and how they shop at the player's stall.
import * as THREE from 'three';
import { Actor } from './actors';
import { make } from './assets';
import { sfx } from './audio';
import { CHAPTERS, ITEMS, ITEM_IDS, NPCS, NPC_IDS, PRICES, TRAYS } from './data';
import type { ItemId, NpcId } from './data';
import { burst } from './fx';
import { findPath, follow } from './path';
import { S, charm, count, earn, has, hearts, isCooked, touch, trayCount, worth } from './state';
import { coin, el, fly, icon, tag, untag } from './ui';
import type { Tag } from './ui';
import { STALL, scene } from './world';

type Mode = 'keep' | 'stroll' | 'wait' | 'toStall' | 'shop';
export interface Folk { id: NpcId; a: Actor; mode: Mode; path: THREE.Vector3[]; t: number; slot: number; bubble: Tag | null; sig: string; busy: boolean }
export const folk: Folk[] = [];

const SPOTS: [number, number][] = [[-9.2, 1.3], [-4.4, 1.3], [0.8, 0.9], [2.6, -1.6], [0.8, -4.4], [8.4, 0.6], [12.6, 0.9], [-0.9, 7], [3.6, 7.2], [-8.6, -2.4], [7.2, -2.9], [-1.2, 4.6], [-7.6, 6.4], [10, 1.6], [16.5, 1.6], [-13.4, 1.6]];
const START: Record<NpcId, [number, number]> = { bear: [0, 0], pig: [0, 0], bunny: [-4.4, 1.6], fox: [1.8, 0.4], mouse: [0.8, -4.4], dog: [9.6, 1.0], sheep: [-8.6, -2.4], frog: [12.6, 0.9], raccoon: [-9.2, 1.3], duck: [3.6, 7.2] };
const SIZE: Partial<Record<NpcId, number>> = { bear: 1.12, mouse: 0.86, frog: 0.9, duck: 0.88, sheep: 0.96 };

const local = (lx: number, lz: number): THREE.Vector3 => {
  const c = Math.cos(STALL.r), s = Math.sin(STALL.r);
  return new THREE.Vector3(STALL.x + lx * c + lz * s, 0, STALL.z - lx * s + lz * c);
};
const queue = [local(-0.85, 1.35), local(0.1, 1.4), local(1.0, 1.35)];
export const stallFront = local(0, 1.5);

const shelf = new THREE.Group();
export function initFolk(): void {
  for (const id of NPC_IDS) {
    const h = NPCS[id].home;
    const a = new Actor(id, h ? h[0] : START[id][0], h ? h[1] : START[id][1], SIZE[id] ?? 1);
    if (h) a.heading = a.g.rotation.y = h[2];
    folk.push({ id, a, mode: h ? 'keep' : 'wait', path: [], t: Math.random() * 3, slot: -1, bubble: null, sig: '', busy: false });
  }
  shelf.position.set(STALL.x, 0.92, STALL.z);
  shelf.rotation.y = STALL.r;
  scene.add(shelf);
}

/** Put on the counter what the trays hold. */
export function drawShelf(): void {
  shelf.clear();
  const n = TRAYS[S.up.stall];
  S.trays.forEach((t, i) => {
    const x = ((i + 0.5) / n - 0.5) * 2.7;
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

// ───────── orders ─────────
let orderT = 0;
function newOrder(): void {
  const free = folk.filter((f) => !S.orders[f.id]);
  if (!free.length) return;
  const f = free[(Math.random() * free.length) | 0];
  const known = ITEM_IDS.filter((id) => ITEMS[id].sell && ITEMS[id].from <= S.chapter && id !== 'koi');
  const liked = known.filter((id) => NPCS[f.id].likes.includes(id));
  const from = liked.length && Math.random() < 0.55 ? liked : known;
  const item = from[(Math.random() * from.length) | 0];
  const n = ITEMS[item].price > 30 ? 1 : 1 + ((Math.random() * 3) | 0);
  S.orders[f.id] = { item, n, pay: Math.ceil(worth(item) * n * 1.5) + 4 + hearts(f.id) * 3 };
  touch();
}

// ───────── customers ─────────
let custT = 2;
const appeal = (item: ItemId, id: NpcId): number => (NPCS[id].likes.includes(item) ? 3 : 1);

function buy(f: Folk): void {
  if (!S.trays.length) { say(f, '…'); return; }
  let sum = 0;
  for (const t of S.trays) sum += appeal(t.item, f.id);
  let r = Math.random() * sum, tray = S.trays[0];
  for (const t of S.trays) { r -= appeal(t.item, f.id); if (r <= 0) { tray = t; break; } }
  const p = PRICES[tray.price];
  if (Math.random() > p.chance + (appeal(tray.item, f.id) > 1 ? 0.25 : 0) + hearts(f.id) * 0.05) { say(f, 'Hmm…'); return; }
  const n = Math.min(tray.n, 1 + (Math.random() < 0.4 ? 1 : 0) + (tray.price === 0 && Math.random() < 0.5 ? 1 : 0));
  const gain = Math.max(1, Math.round(worth(tray.item) * p.mul * n));
  tray.n -= n;
  if (tray.n <= 0) S.trays.splice(S.trays.indexOf(tray), 1);
  earn(gain);
  count('sold', n);
  count(`sold_${tray.item}`, n);
  if (isCooked(tray.item)) count('sold_cooked', n);
  drawShelf();
  fly(`+${gain}`, f.a.pos, coin());
  burst(f.a.pos, ['#f0b83e', '#ffe89a'], 7, { y: 1.3, up: 2.6, size: 0.05 });
  sfx('coin');
  f.a.strike('cheer');
}
function say(f: Folk, text: string): void {
  untag(f.bubble);
  f.sig = 'say';
  f.bubble = tag(el('div', { class: 'bubble' }, el('p', { style: 'font-size:1em' }, text)), f.a.pos.clone().setY(f.a.pos.y + f.a.top + 0.15), 1.5);
}

function bubble(f: Folk): void {
  if (f.sig === 'say') { if (f.t > 0 && f.mode === 'shop') return; f.sig = ''; untag(f.bubble); f.bubble = null; }
  const o = S.orders[f.id];
  const ready = !!o && has(o.item) >= o.n;
  const sig = o ? `${o.item}${o.n}${ready}` : '';
  if (sig !== f.sig) {
    f.sig = sig;
    untag(f.bubble);
    f.bubble = o ? tag(el('div', { class: `bubble${ready ? ' ready' : ''}` }, icon(o.item), o.n > 1 && el('span', { class: 'n' }, `${o.n}`)), new THREE.Vector3()) : null;
  }
  f.bubble?.at.set(f.a.pos.x, f.a.pos.y + f.a.top + 0.15, f.a.pos.z);
}

export function resetFolk(): void {
  orderT = 0;
  custT = 2;
  for (const f of folk) {
    f.busy = false;
    if (f.mode !== 'keep') { f.mode = 'wait'; f.t = Math.random() * 2; f.slot = -1; }
    f.a.strike('none');
    untag(f.bubble);
    f.bubble = null;
    f.sig = '';
  }
}

export function tickFolk(dt: number, now: number, player: THREE.Vector3, awaited: NpcId | null, still: boolean): void {
  // orders come in from the second chapter on
  orderT -= dt;
  const want = S.chapter < 1 ? 0 : S.chapter < 5 ? 2 : 3;
  if (orderT <= 0) {
    const open = Object.keys(S.orders).length;
    if (open < want) newOrder();
    orderT = open + 1 < want ? 0.5 : 9;
  }
  custT -= dt;
  if (custT <= 0) {
    custT = (S.chapter === CHAPTERS.length - 1 ? 2.6 : 4.2) / (1 + charm()) * (0.75 + Math.random() * 0.5);
    const slot = [0, 1, 2].find((i) => !folk.some((f) => f.slot === i));
    const free = folk.filter((f) => (f.mode === 'stroll' || f.mode === 'wait') && !f.busy);
    if (S.trays.length && slot !== undefined && free.length) {
      const f = free.sort((a, b) => a.a.pos.distanceTo(stallFront) - b.a.pos.distanceTo(stallFront))[Math.random() < 0.6 ? 0 : free.length - 1];
      f.mode = 'toStall';
      f.slot = slot;
      f.path = findPath(f.a.pos, queue[slot].x, queue[slot].z);
    }
  }
  for (const f of folk) {
    const a = f.a;
    f.t -= dt;
    a.speed = 0;
    if (f.busy || f.id === awaited) a.face(player.x, player.z);
    else if (f.mode === 'keep') { if (a.pos.distanceTo(player) < 3) a.face(player.x, player.z); else a.heading = NPCS[f.id].home![2]; }
    else if (f.mode === 'wait') {
      if (a.pose === 'cheer' && a.t > 0.9) a.strike('none');
      if (a.pos.distanceTo(player) < 1.8) a.face(player.x, player.z);
      if (f.t <= 0) {
        const s = SPOTS[(Math.random() * SPOTS.length) | 0];
        f.path = findPath(a.pos, s[0] + Math.random() - 0.5, s[1] + Math.random() - 0.5);
        f.mode = 'stroll';
        f.t = 24;
      }
    } else if (f.mode === 'shop') {
      a.face(STALL.x, STALL.z);
      if (f.t <= 0 && a.pose === 'none' && f.sig !== 'say') { buy(f); f.t = 1.4; if (a.pose === 'none' && f.sig !== 'say') a.strike('talk'); }
      else if (f.t <= 0) { a.strike('none'); f.mode = 'wait'; f.slot = -1; f.t = 0.2; }
    } else {
      if (a.pose === 'cheer') a.strike('none');
      const d = follow(f.path, a.pos, 0.25);
      // someone strolling stops for a player who stands next to them; a customer on the way to the stall does not
      const gap = Math.hypot(player.x - a.pos.x, player.z - a.pos.z);
      const near = gap < 0.75 || (still && f.mode === 'stroll' && gap < 1.6);
      if (d && f.t > -14) { if (!near) a.move(d[0], d[1], f.mode === 'toStall' ? 2.3 : 1.35, dt); }
      else if (f.mode === 'toStall') { f.mode = 'shop'; f.t = 0.9; a.strike('none'); }
      else { f.mode = 'wait'; f.t = 3 + Math.random() * 6; }
    }
    a.update(dt, now);
    bubble(f);
  }
}

export const emptyTray = (): boolean => S.trays.length < trayCount();

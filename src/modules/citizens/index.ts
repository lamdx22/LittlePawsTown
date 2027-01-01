// Everyday life in the streets: people go shopping, sit at the café, fish, chat, wait for the train and go home again.
// Only those around the player are really there; the rest wait behind their doors.
import * as THREE from 'three';
import { Actor } from '../../core/actors';
import { hasModel, inOtherClothes } from '../../core/assets';
import { sfx } from '../../core/audio';
import { SEATS, beforeSeat } from '../../core/city';
import { DOOR, HOUSES, LANES, PLAZA, SIZE, STREETS } from '../../core/citymap';
import { HOME_LOT, LOTS, TOWN_STREETS, facing, type Lot } from '../../core/map';
import { byNight, quarter } from '../../core/clock';
import { flow } from '../../core/flow';
import { roadGap } from '../../core/lines';
import type { GameModule } from '../../core/module';
import { findPath, follow } from '../../core/path';
import { awaited, me } from '../../core/player';
import { slice, touch } from '../../core/save';
import { speak, talking } from '../../core/talk';
import { coin, el, fly, icons, tag, untag } from '../../core/ui';
import type { Tag } from '../../core/ui';
import { shotNow } from '../../core/view';
import { dodge, isFree } from '../../core/world';
import { addCoins } from '../../town/bag';
import { everyone, person, residents } from '../../town/residents';
import type { Resident } from '../../town/residents';
import { count } from '../../town/stats';
import { today } from '../../town/today';
import { isOn } from '../../town/week';
import { CHILDISH, DAY, HELLOS, SPOTS, TALK } from './data';
import type { Doing, Spot } from './data';
import { vi } from './vi';

/** So many at a time, fewer where the ten neighbours are about as well, and how near and how far from the player they are. */
const MOST = 13, AMONG_FRIENDS = 10, OUT_OF_SIGHT = 21, GONE = 46;
const TIP = 2;
/** A hello is worth more on the day of the street party. */
const helloPay = (): number => (isOn('party') ? TIP * 3 : TIP);
/** The last day the player said hello to somebody. */
const met = slice('met', (): Record<string, number> => ({}), { keep: true });

interface Body { who: Resident; a: Actor; spot: Spot | null; path: THREE.Vector3[]; /** seconds until they have had enough of it */ t: number; there: boolean; busy: boolean; bubble: Tag | null; hello: number; step: number }
const bodies: Body[] = [];
const taken = new Set<Spot>();
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const near = (x: number, z: number, p: THREE.Vector3): number => Math.hypot(x - p.x, z - p.z);
const amongFriends = (): boolean => near(PLAZA.x, (PLAZA.z + HOME_LOT.z) / 2, me.pos) < 34;

const spots: Spot[] = [...SPOTS];
/** Where the neighbours' numbers begin: nobody in the city has one of these. */
const NEXT_DOOR = 268;
const SHOPS = ['bakery', 'cafe', 'bookshop', 'florist', 'fishhall', 'inn'];
/** Before the front door of a yard: its z. */
const doorstep = (l: Lot): number => l.z + facing(l) * (SIZE[l.m][1] + 0.8);
function findSpots(): void {
  for (const s of SEATS) spots.push({ doing: s.by === 'bench' ? 'bench' : 'cafe', x: s.x, z: s.z, heading: s.heading, seat: s.y, on: s, from: beforeSeat(s), time: [18, 45] });
  for (const h of HOUSES) {
    const z = h.z + SIZE[h.m][1] + 1.1;
    if (SHOPS.includes(h.m)) for (const o of [-1.2, 0.4]) spots.push({ doing: 'shop', x: h.x + o, z, heading: Math.PI, time: [6, 14] });
    spots.push({ doing: 'home', x: h.x + DOOR[h.m], z: z - 0.3, heading: Math.PI, time: [0.4, 0.5] });
  }
  for (const l of LOTS) if (!l.mine) spots.push({ doing: 'home', x: l.x, z: doorstep(l), heading: facing(l) > 0 ? Math.PI : 0, time: [0.4, 0.5] });
  // somewhere along a street or a lane
  for (const p of [...[...STREETS, ...TOWN_STREETS].filter((s) => s.w > 2).map((s) => s.pts), ...LANES.filter((l) => l.length > 2 && (l[0][1] > 22 || l[0][1] < -20))]) for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], n = Math.floor(Math.hypot(bx - ax, bz - az) / 9);
    for (let k = 1; k <= n; k++) {
      // on the pavement where the middle belongs to the vehicles, now on this side and now on that one
      const l = Math.hypot(bx - ax, bz - az), ox = (-(bz - az) / l) * (k % 2 ? 0.1 : -0.1), oz = ((bx - ax) / l) * (k % 2 ? 0.1 : -0.1);
      let x = ax + ((bx - ax) * k) / (n + 1), z = az + ((bz - az) * k) / (n + 1);
      while (roadGap(x, z) < 0.38) { x += ox; z += oz; }
      spots.push({ doing: 'stroll', x, z, heading: k, time: [1, 4] });
    }
  }
}

function choose(who: Resident, x: number, z: number, reach: number, fits: (s: Spot) => boolean = () => true): Spot | null {
  const hour = quarter(), at = new THREE.Vector3(x, 0, z);
  let sum = 0;
  const all = spots.flatMap((s) => {
    if (taken.has(s) || s.on?.taken || (who.child ? !CHILDISH.includes(s.doing) : s.doing === 'play')) return [];
    const d = near(s.x, s.z, at);
    if (d > reach || !fits(s)) return [];
    // many places to stroll to, few to fish from: what counts is what they feel like
    const w = (DAY[s.doing][hour] / MANY[s.doing]) * (1 / (1 + d / 12));
    sum += w;
    return [{ s, w }];
  });
  let r = Math.random() * sum;
  return all.find((q) => (r -= q.w) <= 0)?.s ?? null;
}
const MANY = {} as Record<Doing, number>;

/** Nobody else may have it now, not even one of the ten neighbours. */
function take(b: Body, s: Spot): void {
  taken.add(s);
  if (s.on) s.on.taken = true;
  b.spot = s;
}
function settle(b: Body): void {
  const { a, spot: s } = b;
  if (!s) return;
  b.there = true;
  b.t = s.time[0] + Math.random() * (s.time[1] - s.time[0]);
  a.heading = s.heading;
  if (s.seat !== undefined) { a.pos.x = s.x; a.pos.z = s.z; a.sit(s.seat); }
  if (s.tool) a.tool(s.tool);
  if (s.pose) a.strike(s.pose);
}
function getUp(b: Body): void {
  const s = b.spot;
  if (!s) return;
  taken.delete(s);
  if (s.on) s.on.taken = false;
  if (b.there && s.from) { b.a.pos.x = s.from[0]; b.a.pos.z = s.from[1]; }
  b.a.stand();
  b.a.tool('');
  b.there = false;
  b.spot = null;
}
function plan(b: Body): void {
  getUp(b);
  const s = choose(b.who, b.a.pos.x, b.a.pos.z, 34);
  if (!s) { b.t = 3; b.there = true; return; }
  take(b, s);
  b.path = findPath(b.a.pos, ...(s.from ?? [s.x, s.z] as [number, number]), true);
  b.t = 60;
}

function appear(first: boolean): void {
  const here = new Set(bodies.map((b) => b.who.id)), all = everyone().filter((r) => !here.has(r.id) && !(r.child && byNight()));
  if (!all.length) return;
  // whoever lives nearby, and a few visitors
  const who = all.map((r) => ({ r, w: Math.random() * (near(r.door[0], r.door[1], me.pos) < 45 ? 3 : 1) })).sort((p, q) => q.w - p.w)[0].r;
  const s = choose(who, me.pos.x, me.pos.z, GONE - 6, (q) => q.doing !== 'home' && (first || near(q.x, q.z, me.pos) > OUT_OF_SIGHT));
  if (!s) return;
  const b: Body = { who, a: new Actor(who.kind, s.x, s.z, who.child ? 0.7 : 0.94, who.turn), spot: null, path: [], t: 0, there: false, busy: false, bubble: null, hello: Math.random() * 8, step: 0 };
  take(b, s);
  settle(b);
  b.t *= Math.random();
  b.a.g.rotation.y = b.a.heading;
  bodies.push(b);
}
function vanish(b: Body): void {
  getUp(b);
  untag(b.bubble);
  b.a.leave();
  bodies.splice(bodies.indexOf(b), 1);
}

function live(b: Body, dt: number): void {
  const { a, spot: s } = b, d = near(a.pos.x, a.pos.z, me.pos);
  b.t -= dt;
  b.hello -= dt;
  a.speed = 0;
  if (b.busy || awaited() === `hi_${b.who.id}`) { if (!a.perch) a.face(me.pos.x, me.pos.z); return; }
  if (!b.there) {
    const to = follow(b.path, a.pos, 0.2);
    // somebody stands in the way: wait a moment
    if (to && d > 0.8) { a.move(to[0], to[1], b.who.child ? 2.4 : 1.45, dt); dodge(a.pos, 0.28); }
    if (!to) { if (s?.doing === 'home') { vanish(b); return; } settle(b); } else if (b.t < 0) plan(b);
    return;
  }
  if (b.t < 0) { plan(b); return; }
  if (s?.run) {
    // tag: around and around
    b.step += dt * 1.25;
    const cx = s.x - Math.sin(phase(s)) * s.run, cz = s.z - Math.cos(phase(s)) * s.run, w = phase(s) + b.step + 0.35;
    a.move(cx + Math.sin(w) * s.run - a.pos.x, cz + Math.cos(w) * s.run - a.pos.z, 2.5, dt);
    return;
  }
  if (s?.doing === 'chat' && a.t > 1.4 + (s.x % 1)) a.strike(Math.random() < 0.45 ? 'talk' : 'none');
  if (s?.doing === 'shop' && a.t > 3) { a.heading = s.heading + (Math.random() - 0.5) * 1.3; a.t = 0; }
  if (s?.pose === 'water' && a.t > 1.6) a.strike('water');
}
/** Where on the ring a child started. */
const phase = (s: Spot): number => { const k = spots.indexOf(s) % 3; return k * 2.1; };

function hello(b: Body): void {
  const { who, a } = b, face = `face_${who.id}`;
  icons[face] ??= (shotNow(face, ['head', 'eyes', 'body', 'armL', 'armR'].map((p) => `${who.kind}_${p}`).filter(hasModel), 0.25, 0.08, (p) => inOtherClothes(p, who.turn)), icons[face]);
  me.face(a.pos.x, a.pos.z);
  if (talking()) return;
  b.busy = true;
  if (!a.perch && !b.spot?.tool) a.strike('talk');
  if (met[who.id] !== today.day) {
    met[who.id] = today.day;
    addCoins(helloPay());
    count('greeted');
    fly(`+${helloPay()}`, a.pos, coin());
    touch();
  }
  sfx('pop');
  const lines = who.child ? TALK.child : [...TALK.any, ...TALK[who.district], ...TALK[who.district]];
  speak([{ img: face, name: who.name, text: who.line && Math.random() < 0.6 ? who.line : pick(lines) }], { done: () => { b.busy = false; if (a.pose === 'talk') a.strike('none'); } });
}

let look = 0, first = true;
export const citizensModule: GameModule = {
  id: 'citizens',
  words: { vi },
  places: { citizens: { at: () => { const b = [...bodies].sort((p, q) => near(p.a.pos.x, p.a.pos.z, me.pos) - near(q.a.pos.x, q.a.pos.z, me.pos))[0]; return b ? b.a.pos : new THREE.Vector3(78, 0, 1.6); }, front: 0.9, arrow: 2.2 } },
  init() {
    const homes = HOUSES.filter((h) => !['cityhall', 'fishhall', 'school'].includes(h.m)).map((h, i) => person(i, h.d, [h.x + DOOR[h.m], h.z + SIZE[h.m][1] + 0.8]));
    // two in every house with a garden: in the old village, behind it, and around the player's home
    LOTS.filter((l) => !l.mine).forEach((l, i) => { for (const k of [0, 1]) homes.push(person(NEXT_DOOR + i * 2 + k, l.x > 50 ? 'green' : l.z < -20 ? 'meadow' : 'old', [l.x, doorstep(l)])); });
    residents.add(() => homes);
    findSpots();
    for (let i = spots.length - 1; i >= 0; i--) { const s = spots[i]; if (s.seat === undefined && s.doing !== 'home' && s.doing !== 'wait' && (roadGap(s.x, s.z) < 0.15 || !isFree(s.x, s.z, 0.2))) spots.splice(i, 1); }
    for (const s of spots) MANY[s.doing] = (MANY[s.doing] ?? 0) + 1;
  },
  reset() { while (bodies.length) vanish(bodies[0]); first = true; },
  tick(dt) {
    if ((look -= dt) <= 0) {
      look = 0.4;
      for (const b of [...bodies]) if (near(b.a.pos.x, b.a.pos.z, me.pos) > GONE) vanish(b);
      // after dark most of them are at home, and the children are in bed
      const want = Math.round((amongFriends() ? AMONG_FRIENDS : MOST) * (byNight() ? 0.5 : 1));
      if (!bodies.length) first = true;
      for (let i = 0; i < (first ? want : 1) && bodies.length < want; i++) appear(first);
      first = false;
    }
    for (const b of [...bodies]) {
      live(b, dt);
      b.a.update(dt, flow.now);
      if (b.bubble) { b.bubble.at.copy(b.a.pos).setY(b.a.pos.y + b.a.top + 0.12); if (b.bubble.life <= 0) b.bubble = null; }
      else if (b.hello < 0 && !b.busy && me.speed > 0 && near(b.a.pos.x, b.a.pos.z, me.pos) < 3) {
        b.hello = 30 + Math.random() * 40;
        b.bubble = tag(el('div', { class: 'bubble hi' }, el('p', {}, pick(HELLOS))), b.a.pos.clone().setY(b.a.pos.y + b.a.top + 0.12), 1.9);
      }
    }
  },
  acts: () => bodies.filter((b) => !b.busy).map((b) => ({ key: `hi_${b.who.id}`, at: b.a.pos, r: 1.35, img: icons[`face_${b.who.id}`] ? `face_${b.who.id}` : `face_${b.who.kind}`, text: 'Say hello', body: [1.1, 0.5] as [number, number], run: () => hello(b) })),
};

// Everybody has something to do: the ten neighbours work, each at their own trade, and sit down in the evening.
// Without this module they only stroll. It fills the slot `pastimes`; town/folk.ts walks them there and back.
import * as THREE from 'three';
import { BLOWS } from '../../core/actors';
import { day } from '../../core/app';
import { make } from '../../core/assets';
import { SEATS, beforeSeat } from '../../core/city';
import type { Seat } from '../../core/city';
import { DOOR, HOUSES, SIZE } from '../../core/citymap';
import { burst } from '../../core/fx';
import { LOTS, facing } from '../../core/map';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { me } from '../../core/player';
import { DAY_LENGTH, scene } from '../../core/world';
import { mailboxOf } from '../../core/yards';
import type { Folk, Pastime } from '../../town/folk';
import { NPCS } from '../../town/people';
import type { NpcId } from '../../town/people';
import { pastimes } from '../../town/slots';
import { HABITS, RESTS, STROLL, WORKBENCH } from './data';
import type { Habit, Where } from './data';
import { vi } from './vi';

const between = ([a, b]: [number, number]): number => a + Math.random() * (b - a);
/** One of them, by weight; null when nothing weighs anything. */
function draw<T>(list: readonly T[], weight: (t: T) => number): T | null {
  const w = list.map(weight);
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  return list.find((_, i) => (r -= w[i]) < 0) ?? null;
}
const away = (f: Folk, x: number, z: number): number => Math.hypot(x - f.a.pos.x, z - f.a.pos.z);
/** Rather near than far. */
const nearby = (f: Folk) => ([x, z]: readonly [number, number, ...number[]]): number => 1 / (4 + away(f, x, z));

// ───────── what stands about ─────────
let easel: THREE.Object3D, basket: THREE.Object3D, bench: THREE.Object3D;
function setUp(o: THREE.Object3D, x: number, z: number, r: number): void {
  o.position.set(x, 0, z);
  o.rotation.y = r;
  o.visible = true;
}
/** Nobody walks through the workbench, nor through the picture. */
function block(): void {
  setObstacles('routines', [...[-0.55, 0, 0.55].map((o) => ({ x: WORKBENCH.x + o, z: WORKBENCH.z, r: 0.36 })), { x: WORKBENCH.x + 0.98, z: WORKBENCH.z, r: 0.22 }, ...(easel.visible ? [{ x: easel.position.x, z: easel.position.z, r: 0.34 }] : [])]);
}
/** The easel stands before her until she paints somewhere else; the wool goes wherever the knitting goes. */
const BRINGS: Record<NonNullable<Habit['brings']>, Pick<Pastime, 'begin' | 'end'>> = {
  easel: { begin({ doing: p }) { setUp(easel, p!.x + Math.sin(p!.heading) * 0.62, p!.z + Math.cos(p!.heading) * 0.62, p!.heading + Math.PI); block(); } },
  basket: {
    begin({ doing: p }) {
      // on the outside of the bench, where nobody sits
      const { x, z, heading: r } = p!, other = SEATS.find((s) => s.by === 'bench' && s.x !== x && Math.hypot(s.x - x, s.z - z) < 0.8);
      const side = other && (other.x - x) * Math.cos(r) - (other.z - z) * Math.sin(r) > 0 ? -1 : 1;
      setUp(basket, x + Math.cos(r) * side * 0.68 + Math.sin(r) * 0.16, z - Math.sin(r) * side * 0.68 + Math.cos(r) * 0.16, r + (side < 0 ? Math.PI : 0));
    },
    end() { basket.visible = false; },
  },
};

// ───────── small things that fly about, while somebody is near enough to see them ─────────
const HAND = new THREE.Vector3();
const DUST: Partial<Record<NonNullable<Habit['pose']>, (f: Folk, dt: number) => void>> = {
  hammer({ a }, dt) {
    const beat = (t: number): number => Math.floor(t * BLOWS.rate), n = beat(a.t);
    if (n === beat(a.t - dt) || n % BLOWS.of === 0 || n % BLOWS.of > BLOWS.hit) return;
    const at = a.toolPoint(0, -0.05, 0.27);
    if (at) burst(at, ['#f0cf9c', '#e2b277'], 3, { y: 0, up: 1.1, out: 0.7, size: 0.028, spread: 0.03, life: 0.45 });
  },
  water({ a }) {
    if (a.t < 0.2 || a.t > 1.2) return;
    const at = a.toolPoint(0, -0.05, 0.47);
    if (at && Math.random() < 0.5) burst(at, ['#8fd6ef', '#d8f3ff', '#ffffff'], 2, { y: 0, up: 0.4, out: 0.7, size: 0.035, spread: 0.06, life: 0.55 });
  },
  sweep({ a }, dt) {
    if (Math.random() > dt * 5) return;
    const at = a.toolPoint(0, -0.45, 0);
    if (at) burst(at, ['#e9dcc0', '#d8b878', '#c98f4e'], 1, { y: 0, up: 0.7, out: 0.8, size: 0.035, spread: 0.1, life: 0.5 });
  },
};

// ───────── what comes next ─────────
/** Where Jasper goes: every door in this part of the city, and the player's mailbox, over the fence. */
const doors: Where[] = [];
const last = new Map<NpcId, Habit>(), rung: Where[] = [];

function placeFor(f: Folk, h: Habit): (Pick<Pastime, 'x' | 'z' | 'heading'> & { sits?: Seat }) | null {
  if (h.where === 'bench' || h.where === 'terrace') {
    const s = draw(SEATS.filter((q) => q.by === h.where && !q.taken && !q.yard && Math.hypot(q.x - 78, q.z - 22) < 30), (q) => nearby(f)([q.x, q.z]));
    return s && { x: s.x, z: s.z, heading: s.heading, sits: s };
  }
  // not the doors he has just been to
  const list = h.where === 'doors' ? doors.filter((d) => !rung.includes(d)) : h.where;
  const w = draw(list, h.where === 'doors' ? (d) => nearby(f)(d) ** 2 : nearby(f));
  if (!w) return null;
  if (h.where === 'doors') { rung.push(w); if (rung.length > doors.length - 3) rung.shift(); }
  return { x: w[0], z: w[1], heading: w[2] };
}
function next(f: Folk): Pastime | null {
  const hour = Math.floor(((day.t % DAY_LENGTH) / DAY_LENGTH) * 4), own = HABITS[f.id], all = NPCS[f.id].home ? own : [...own, ...RESTS];
  // not twice the same, except for the post; and now and then nothing at all
  const h = draw<Habit | null>([...all, null], (q) => (!q ? STROLL : q === last.get(f.id) && q.where !== 'doors' ? 0 : q.hours[hour]));
  if (h) last.set(f.id, h); else last.delete(f.id);
  const at = h && placeFor(f, h);
  if (!at) return null;
  const { sits, ...where } = at, extra = h.brings && BRINGS[h.brings], dust = h.pose && DUST[h.pose];
  if (sits) sits.taken = true;
  return {
    ...where, time: between(h.time), pose: h.pose, tool: h.tool, every: h.every, says: h.says,
    ...(sits && { seat: sits.y, from: beforeSeat(sits) }),
    begin: extra?.begin,
    during: dust && ((g, dt) => { if (HAND.copy(g.a.pos).distanceTo(me.pos) < 18) dust(g, dt); }),
    end(g) { if (sits) sits.taken = false; extra?.end?.(g); },
  };
}

export const routinesModule: GameModule = {
  id: 'routines',
  words: { vi },
  init() {
    [bench, easel, basket] = ['workbench', 'easel', 'woolbasket'].map((n) => { const o = make(n); o.visible = false; scene.add(o); return o; });
    easel.scale.setScalar(0.8);
    basket.scale.setScalar(0.9);
    setUp(bench, WORKBENCH.x, WORKBENCH.z, WORKBENCH.r);
    for (const h of HOUSES) if (h.m !== 'cityhall' && h.z > -10 && Math.hypot(h.x - 78, h.z - 16) < 30) doors.push([h.x + DOOR[h.m], h.z + SIZE[h.m][1] + 1, Math.PI]);
    // the player's gate, and the ones around it
    for (const l of LOTS) if (l.x > 50) doors.push([mailboxOf(l).x, l.front + facing(l) * 0.62, facing(l) > 0 ? Math.PI : 0]);
    block();
    pastimes.add(next);
  },
};

// Lanes, crossings and right of way. From the roads in citymap.ts come lanes on the right side of each road and curves over the
// crossings; vehicles follow them, keep their distance, and enter a crossing only when nobody's way through it cuts theirs.
// Plain numbers only: tools/check-traffic.mjs drives half an hour through it before every build.
import { CROSSROADS, CYCLES, ROADS } from './citymap';

type Point = [number, number];
export interface Pose { x: number; z: number; heading: number }
export interface Lane {
  id: string;
  /** a point every STEP metres */
  pts: Point[];
  length: number;
  /** where one can go on from here */
  next: Lane[];
  /** a curve over this crossing; nobody else may be on one of its `clash` meanwhile */
  over?: string;
  clash: Set<Lane>;
}

/** How far right of the middle one drives, half the width of a lane (two of them just meet in the middle), and how far before a crossing one waits. */
export const LANE = { off: 0.87, half: 0.88, stop: 3.4 };
const STEP = 0.25;
/** The tightest bend of a road, and how close two ways over a crossing may come. */
const BEND = 3.4, APART = 1.7;

// ───────────────────────── lines ─────────────────────────
const gap = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The same line with a point every STEP metres. */
function even(line: Point[]): { pts: Point[]; length: number } {
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + gap(line[i - 1], line[i]));
  const length = far[far.length - 1], n = Math.max(1, Math.ceil(length / STEP)), pts: Point[] = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const d = Math.min(length, i * STEP);
    while (k < far.length - 2 && far[k + 1] < d) k++;
    const t = (d - far[k]) / (far[k + 1] - far[k] || 1);
    pts.push([line[k][0] + (line[k + 1][0] - line[k][0]) * t, line[k][1] + (line[k + 1][1] - line[k][1]) * t]);
  }
  return { pts, length };
}
const curve = (a: Point, b: Point, c: Point, d: Point, n = 24): Point[] => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, u = 1 - t, f = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [f[0] * a[0] + f[1] * b[0] + f[2] * c[0] + f[3] * d[0], f[0] * a[1] + f[1] * b[1] + f[2] * c[1] + f[3] * d[1]];
});
/** Corners become bends. A closed line is bent at its first point too. */
function bend(line: Point[], closed = false): Point[] {
  const n = line.length, out: Point[] = [];
  for (let i = 0; i < n; i++) {
    const p = line[i], a = line[(i + n - 1) % n], b = line[(i + 1) % n];
    if (!closed && (i === 0 || i === n - 1)) { out.push(p); continue; }
    const la = gap(a, p), lb = gap(p, b), u: Point = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v: Point = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2, t = Math.min(BEND / Math.tan(half), la * 0.49, lb * 0.49), k = 0.45;
    if (t < 0.02) { out.push(p); continue; }
    const from: Point = [p[0] + u[0] * t, p[1] + u[1] * t], to: Point = [p[0] + v[0] * t, p[1] + v[1] * t];
    out.push(...curve(from, [from[0] - u[0] * t * (1 - k), from[1] - u[1] * t * (1 - k)], [to[0] - v[0] * t * (1 - k), to[1] - v[1] * t * (1 - k)], to, 16));
  }
  if (closed) out.push(out[0]);
  return out;
}
/** The way one looks at a point of a line, as a unit vector. */
function along(pts: Point[], i: number): Point {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = gap(a, b) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
}
const aside = (pts: Point[], off: number): Point[] => pts.map((p, i) => { const [x, z] = along(pts, i); return [p[0] - z * off, p[1] + x * off]; });

/** Where one is after `s` metres of a lane; before its start and behind its end it goes straight on. */
export function on(lane: Lane, s: number): Pose {
  const { pts, length } = lane, last = pts.length - 1, u = Math.max(0, Math.min(length, s)) / STEP, i = Math.min(last - 1, Math.floor(u));
  const a = pts[i], b = pts[i + 1], t = i === last - 1 ? Math.min(1, ((u - i) * STEP) / (gap(a, b) || 1)) : u - i;
  const [p, q] = [along(pts, i), along(pts, i + 1)], x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, l = Math.hypot(x, z) || 1, more = s < 0 ? s : Math.max(0, s - length);
  return { x: a[0] + (b[0] - a[0]) * t + (x / l) * more, z: a[1] + (b[1] - a[1]) * t + (z / l) * more, heading: Math.atan2(x, z) };
}

// ───────────────────────── the network ─────────────────────────
export const LANES_BY_ID = new Map<string, Lane>();
/** The middle of every road that is driven both ways, from crossing to crossing. */
export const MIDDLES: Point[][] = [];
const lane = (id: string, line: Point[], over?: string): Lane => { const l: Lane = { id, ...even(line), next: [], over, clash: new Set() }; LANES_BY_ID.set(id, l); return l; };
{
  const into: Record<string, { l: Lane; road: number }[]> = {}, out: typeof into = {};
  ROADS.forEach((r, road) => {
    const mid = even(bend([CROSSROADS[r.from], ...(r.via ?? []), CROSSROADS[r.to]])).pts, cut = Math.round(LANE.stop / STEP), open = mid.slice(cut, mid.length - cut);
    if (open.length < 8) throw new Error(`The road from ${r.from} to ${r.to} is too short: nothing is left of it between its crossings`);
    if (!r.oneway) MIDDLES.push(open);
    for (const [from, to, line] of [[r.from, r.to, open], ...(r.oneway ? [] : [[r.to, r.from, [...open].reverse()] as const])] as const) {
      const l = lane(`${from}-${to}${LANES_BY_ID.has(`${from}-${to}`) ? "'" : ''}`, aside(line as Point[], r.oneway ? 0 : LANE.off));
      (out[from] ??= []).push({ l, road });
      (into[to] ??= []).push({ l, road });
    }
  });
  // over every crossing, from each road into each other one; nobody turns back
  for (const [name, list] of Object.entries(into)) {
    const turns: Lane[] = [];
    for (const a of list) for (const b of out[name] ?? []) {
      if (a.road === b.road && !ROADS[a.road].oneway) continue;
      const p = a.l.pts[a.l.pts.length - 1], q = b.l.pts[0], [ux, uz] = along(a.l.pts, a.l.pts.length - 1), [vx, vz] = along(b.l.pts, 0), k = gap(p, q) * 0.39;
      const t = lane(`${a.l.id}>${b.l.id}`, curve(p, [p[0] + ux * k, p[1] + uz * k], [q[0] - vx * k, q[1] - vz * k], q), name);
      a.l.next.push(t);
      t.next.push(b.l);
      turns.push(t);
    }
    for (const t of turns) for (const o of turns) if (t === o || t.pts.some((p) => o.pts.some((q) => gap(p, q) < APART))) t.clash.add(o);
  }
  for (const [name, line] of Object.entries(CYCLES)) { const l = lane(name, bend(line, true)); l.next.push(l); }
}
/** Every lane and curve as a line, for the ground and for whoever has to keep off the road. */
export const ROAD_LINES: { pts: Point[]; w: number }[] = [...LANES_BY_ID.values()].filter((l) => !(l.id in CYCLES)).map((l) => ({ pts: [...l.pts.filter((_, i) => i % 3 === 0), l.pts[l.pts.length - 1]], w: LANE.half * 2 }));
/** The rounds that only bicycles make. */
export const CYCLE_LINES: { pts: Point[]; w: number }[] = Object.keys(CYCLES).map((id) => ({ pts: LANES_BY_ID.get(id)!.pts, w: LANE.half * 2 }));

// ───────────────────────── who drives there ─────────────────────────
/** A walker, or anything else one must not run over. */
export interface Thing { x: number; z: number; r: number }
export interface Vehicle {
  len: number;
  wide: number;
  /** metres a second on a straight road */
  top: number;
  lane: Lane;
  /** the lanes it keeps to, when it does not drive all over the city */
  beat?: string[];
  /** its middle, in metres along `lane` */
  s: number;
  v: number;
  /** the lanes it takes next, and the one it comes from */
  ahead: Lane[];
  from: Lane | null;
  /** the curve that is kept free for it */
  holds: Lane | null;
  /** since when it has been waiting for a crossing */
  asked: number;
  /** what it stopped for */
  stop: 'thing' | 'vehicle' | 'crossing' | null;
}
interface Span { who: Vehicle; from: number; to: number }
const BRAKE = 2.6, HARD = 8, GO = 1.8, SIDEWAYS = 1.7;
/** How fast one takes the bend at a point of a lane. */
const pace = new WeakMap<Lane, number[]>();
function paces(l: Lane): number[] {
  let p = pace.get(l);
  if (!p) {
    const turn = (i: number): number => { const [ax, az] = along(l.pts, Math.max(0, i - 2)), [bx, bz] = along(l.pts, Math.min(l.pts.length - 1, i + 2)); return Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) / (4 * STEP); };
    pace.set(l, p = l.pts.map((_, i) => Math.sqrt(SIDEWAYS / Math.max(0.02, turn(i)))));
  }
  return p;
}

export class Traffic {
  readonly all: Vehicle[] = [];
  private now = 0;
  private dice: () => number;
  constructor(dice: () => number = Math.random) { this.dice = dice; }

  add(on: string, s: number, top: number, len: number, wide: number, beat?: string[]): Vehicle {
    const lane = LANES_BY_ID.get(on);
    if (!lane) throw new Error(`There is no lane ${on}`);
    const v: Vehicle = { len, wide, top, lane, beat, s, v: 0, ahead: [], from: null, holds: null, asked: -1, stop: null };
    this.plan(v);
    this.all.push(v);
    return v;
  }
  private plan(v: Vehicle): void {
    while (v.ahead.length < 3) {
      const { next } = v.ahead[v.ahead.length - 1] ?? v.lane, mine = next.filter((l) => v.beat?.some((b) => b === l.id || b === l.next[0]?.id)), ways = mine.length ? mine : next;
      v.ahead.push(ways[Math.floor(this.dice() * ways.length)]);
    }
  }
  /** Where a point of it is, `d` metres in front of its middle, on the way that it is going to take. */
  at(v: Vehicle, d = 0): Pose {
    let s = v.s + d, lane = v.lane;
    if (s < 0 && v.from) return on(v.from, v.from.length + s);
    for (let i = 0; s > lane.length && i < v.ahead.length; i++) { s -= lane.length; lane = v.ahead[i]; }
    return on(lane, s);
  }
  /** Its middle and the way it looks: from its back axle to its front axle. */
  pose(v: Vehicle): Pose {
    const f = this.at(v, v.len * 0.3), b = this.at(v, -v.len * 0.3);
    return { x: (f.x + b.x) / 2, z: (f.z + b.z) / 2, heading: Math.atan2(f.x - b.x, f.z - b.z) };
  }

  tick(dt: number, things: readonly Thing[] = []): void {
    this.now += dt;
    const { all } = this, spans = new Map<Lane, Span[]>();
    const take = (l: Lane, who: Vehicle, from: number, to: number): void => { (spans.get(l) ?? spans.set(l, []).get(l)!).push({ who, from, to }); };
    for (const v of all) {
      const back = v.s - v.len / 2, front = v.s + v.len / 2;
      take(v.lane, v, back, front);
      if (back < 0 && v.from) take(v.from, v, v.from.length + back, v.from.length);
      if (front > v.lane.length) take(v.ahead[0], v, front - v.lane.length - v.len, front - v.lane.length);
    }

    // who may cross: first come, first served, and nobody drives into a crossing without room behind it
    const asking = all.filter((v) => {
      const near = v.ahead[0].over && !v.holds && v.lane.length - v.s - v.len / 2 < (v.v * v.v) / (2 * BRAKE) + 1.4;
      if (near && v.asked < 0) v.asked = this.now;
      return near;
    }).sort((a, b) => a.asked - b.asked);
    const kept: Lane[] = all.flatMap((v) => v.holds ?? []);
    for (const v of asking) {
      const [turn, exit] = v.ahead;
      if ((spans.get(exit) ?? []).some((q) => q.who !== v && q.from < v.len + 1.1)) continue;
      if (!kept.some((h) => turn.clash.has(h))) { v.holds = turn; v.asked = -1; }
      kept.push(turn);
    }

    const moves = all.map((v) => {
      let room = 1e9, want = v.top;
      v.stop = null;
      const limit = (d: number, why: Vehicle['stop']): void => { if (d < room) { room = d; if (d < 2.5) v.stop = why; } };
      // the bends ahead
      const reach = (v.top * v.top) / (2 * BRAKE) + 0.5;
      for (let d = 0, base = -v.s, i = -1; i < v.ahead.length; i++) {
        const l = i < 0 ? v.lane : v.ahead[i], p = paces(l);
        for (; d < reach && d - base <= l.length; d += 0.5) want = Math.min(want, Math.sqrt(p[Math.min(p.length - 1, Math.round((d - base) / STEP))] ** 2 + 2 * BRAKE * d));
        // whoever drives in front, as far as one can see
        for (const q of spans.get(l) ?? []) if (q.who !== v && base + q.to > 0 && base + (q.from + q.to) / 2 > 0.01) limit(base + q.from - v.len / 2 - 0.7, 'vehicle');
        base += l.length;
        if (base > reach + 6) break;
      }
      if (v.ahead[0].over && !v.holds) limit(v.lane.length - v.s - v.len / 2 - 0.05, 'crossing');
      // whoever walks in front
      for (const t of things) {
        const p = this.at(v);
        if (Math.abs(t.x - p.x) > 7 || Math.abs(t.z - p.z) > 7) continue;
        for (let d = v.len / 2; d < v.len / 2 + 4; d += 0.35) { const q = this.at(v, d); if (Math.hypot(q.x - t.x, q.z - t.z) < v.wide / 2 + t.r + 0.1) { limit(d - v.len / 2 - 0.45, 'thing'); break; } }
      }
      want = Math.min(want, Math.sqrt(2 * BRAKE * Math.max(0, room)));
      return { v, room, speed: Math.max(v.v - HARD * dt, Math.min(v.v + GO * dt, want)) };
    });
    for (const { v, room, speed } of moves) {
      v.v = Math.max(0, speed);
      const step = Math.min(v.v * dt, Math.max(0, room));
      if (dt > 0) v.v = Math.min(v.v, step / dt + 0.02);
      v.s += step;
      while (v.s > v.lane.length) { v.s -= v.lane.length; v.from = v.lane; v.lane = v.ahead.shift()!; this.plan(v); }
      if (v.holds && v.from === v.holds && v.s > v.len / 2 + 0.1) v.holds = null;
    }
  }
}

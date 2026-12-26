// Finds a way around buildings and water: A* on a half-metre grid, then the corners are cut where the line is clear.
import * as THREE from 'three';
import { CYCLES, ZEBRAS } from './citymap';
import { onFarm } from './farmland';
import { BOUNDS, LOTS, facing } from './map';
import { LANE, LANES_BY_ID } from './roads';
import { mowMeadow, collide, obstacles } from './world';
import type { Circle } from './world';

const C = 0.5, X0 = BOUNDS.x0 - C, Z0 = BOUNDS.z0 - C;
const W = Math.round((BOUNDS.x1 - BOUNDS.x0) / C) + 3, H = Math.round((BOUNDS.z1 - BOUNDS.z0) / C) + 3;
const shut = new Uint8Array(W * H);
const p = new THREE.Vector3();
const blocked = (x: number, z: number): boolean => { p.set(x, 0, z); collide(p, 0.31); return Math.hypot(p.x - x, p.z - z) > 0.03; };

const clampTo = (v: number, most: number): number => Math.min(most - 1, Math.max(0, v));
/** Whose garden every cell belongs to: 0 is nobody's, the others count from 1 through LOTS, and the last is the player's farm. */
const gardens = new Uint8Array(W * H);
LOTS.forEach((l, n) => { const k = facing(l); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const z = Z0 + j * C; if (X0 + i * C > l.x - (l.left ?? l.half) && X0 + i * C < l.x + l.half && (l.front - z) * k > 0 && (z - (l.back ?? l.z)) * k > 0) gardens[j * W + i] = n + 1; } });
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (onFarm(X0 + i * C, Z0 + j * C)) gardens[j * W + i] = LOTS.length + 1;
const at = (x: number, z: number): number => clampTo(Math.round((z - Z0) / C), H) * W + clampTo(Math.round((x - X0) / C), W);
const gardenAt = (x: number, z: number): number => gardens[at(x, z)];
/** Where cars drive, but not the white stripes one crosses on. */
const roadway = new Uint8Array(W * H);
for (const l of LANES_BY_ID.values()) if (!(l.id in CYCLES)) for (const [x, z] of l.pts) {
  const i = Math.round((x - X0) / C), j = Math.round((z - Z0) / C);
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (Math.hypot(X0 + (i + a) * C - x, Z0 + (j + b) * C - z) < LANE.half) roadway[clampTo(j + b, H) * W + clampTo(i + a, W)] = 1;
}
for (const [x, z, down] of ZEBRAS) for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (Math.abs(down ? a : b) <= 1) roadway[clampTo(Math.round((z - Z0) / C) + b, H) * W + clampTo(Math.round((x - X0) / C) + a, W)] = 0;
let mapped = false;
/** Look again where one can walk, everywhere or only around some circles. */
export function rebuildPaths(around?: Circle[]): void {
  if (!around) mapped = true;
  for (const c of around ?? [{ x: 0, z: 0, r: 1e4 }]) {
    const r = c.r + 1.2, i1 = clampTo(Math.ceil((c.x + r - X0) / C), W), j1 = clampTo(Math.ceil((c.z + r - Z0) / C), H);
    for (let j = clampTo(Math.floor((c.z - r - Z0) / C), H); j <= j1; j++) for (let i = clampTo(Math.floor((c.x - r - X0) / C), W); i <= i1; i++) shut[j * W + i] = blocked(X0 + i * C, Z0 + j * C) ? 1 : 0;
  }
}
/** Tell the walkers about things a module has put down; an empty list takes them away again. */
export function setObstacles(owner: string, list: Circle[]): void {
  const key = (c: Circle): string => `${c.x} ${c.z} ${c.r}`, was = obstacles.get(owner) ?? [], old = new Set(was.map(key)), now = new Set(list.map(key));
  const changed = [...was.filter((c) => !now.has(key(c))), ...list.filter((c) => !old.has(key(c)))];
  if (!changed.length) return;
  obstacles.set(owner, list);
  // before the start everything is looked at once anyway
  if (mapped) rebuildPaths(changed);
  mowMeadow(changed);
}
const cell = (x: number, z: number): number => {
  const ci = Math.min(W - 1, Math.max(0, Math.round((x - X0) / C))), cj = Math.min(H - 1, Math.max(0, Math.round((z - Z0) / C)));
  let best = -1, bd = 1e9;
  for (let r = 0; r <= 6 && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const a = ci + i, b = cj + j;
    if (Math.max(Math.abs(i), Math.abs(j)) !== r || a < 0 || b < 0 || a >= W || b >= H || shut[b * W + a]) continue;
    const d = Math.hypot(X0 + a * C - x, Z0 + b * C - z);
    if (d < bd) { bd = d; best = b * W + a; }
  }
  return best;
};
const clear = (ax: number, az: number, bx: number, bz: number): boolean => {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
  // a quick look at the grid first: most lines that are blocked are blocked by something big
  for (let k = 2; k < n - 1; k += 2) {
    const i = Math.round((ax + ((bx - ax) * k) / n - X0) / C), j = Math.round((az + ((bz - az) * k) / n - Z0) / C);
    if (shut[j * W + i] && shut[j * W + i + 1] && shut[j * W + i - 1]) return false;
  }
  for (let k = 1; k < n; k++) if (blocked(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) return false;
  return true;
};

const cost = new Float32Array(W * H), came = new Int32Array(W * H), seen = new Uint8Array(W * H);
/** The way from here to there. `polite`: on the pavement and over the white stripes where that is not too far, and not through other people's gardens. */
export function findPath(from: THREE.Vector3, x: number, z: number, polite = false): THREE.Vector3[] {
  const goal = new THREE.Vector3(x, 0, z);
  if (blocked(x, z)) collide(goal, 0.31);
  // the garden they are in, and the one they are going to
  const theirs = [0, gardenAt(from.x, from.z), gardenAt(goal.x, goal.z)];
  /** Straight on, with no more than so many steps on the roadway? */
  const straight = (ax: number, az: number, bx: number, bz: number, steps: number): boolean => {
    if (polite) for (let k = 0, n = Math.ceil(Math.hypot(bx - ax, bz - az) / C) || 1; k <= n; k++) {
      const q = at(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n);
      if (!theirs.includes(gardens[q]) || (roadway[q] && --steps < 0)) return false;
    }
    return clear(ax, az, bx, bz);
  };
  if (straight(from.x, from.z, goal.x, goal.z, 0)) return [goal];
  const s = cell(from.x, from.z), e = cell(goal.x, goal.z);
  if (s < 0 || e < 0) return [goal];
  const g = cost.fill(1e9), prev = came.fill(-1), done = seen.fill(0);
  const h = (k: number): number => Math.hypot((k % W) - (e % W), ((k / W) | 0) - ((e / W) | 0));
  // a heap of [cost so far + way to go, cell], cheapest on top
  const open: [number, number][] = [];
  const push = (c: number, k: number): void => {
    let i = open.push([c, k]) - 1;
    for (let up; i && open[(up = (i - 1) >> 1)][0] > c; i = up) { open[i] = open[up]; open[up] = [c, k]; }
  };
  const pop = (): number => {
    const top = open[0][1], last = open.pop()!;
    if (open.length) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++;
        if (c >= open.length || open[c][0] >= last[0]) break;
        open[i] = open[c];
        i = c;
      }
      open[i] = last;
    }
    return top;
  };
  g[s] = 0;
  push(h(s), s);
  while (open.length) {
    const k = pop();
    if (k === e) break;
    if (done[k]) continue;
    done[k] = 1;
    const ci = k % W, cj = (k / W) | 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const a = ci + i, b = cj + j;
      if ((!i && !j) || a < 0 || b < 0 || a >= W || b >= H) continue;
      const q = b * W + a;
      if (shut[q] || done[q] || (i && j && (shut[cj * W + a] || shut[b * W + ci]))) continue;
      const c = g[k] + (i && j ? 1.414 : 1) + (polite ? (theirs.includes(gardens[q]) ? 0 : 40) + roadway[q] * 4 : 0);
      if (c < g[q]) { g[q] = c; prev[q] = k; push(c + h(q), q); }
    }
  }
  if (e !== s && prev[e] < 0) return [goal];
  const raw: THREE.Vector3[] = [goal];
  for (let k = e; k >= 0; k = prev[k]) raw.unshift(new THREE.Vector3(X0 + (k % W) * C, 0, Z0 + ((k / W) | 0) * C));
  const out: THREE.Vector3[] = [], onRoad = raw.map((q) => roadway[at(q.x, q.z)]);
  let a = from, i = 0;
  while (i < raw.length) {
    let j = raw.length - 1;
    // cutting a corner may not lead over more of the roadway than going around it
    const steps = (): number => { const n = onRoad.slice(i, j + 1).reduce((sum, v) => sum + v, 0); return n && n * 1.5 + 1; };
    while (j > i && !straight(a.x, a.z, raw[j].x, raw[j].z, steps())) j -= Math.max(1, (j - i) >> 3);
    out.push(raw[j]);
    a = raw[j];
    i = j + 1;
  }
  return out;
}

/** How long a path is from here. */
export const lengthOf = (path: THREE.Vector3[], from: THREE.Vector3): number => path.reduce((sum, q, i) => sum + q.distanceTo(path[i - 1] ?? from), 0);
/** The next direction along a path; drops the points already reached. */
export function follow(path: THREE.Vector3[], pos: THREE.Vector3, near = 0.18): [number, number] | null {
  while (path.length && Math.hypot(path[0].x - pos.x, path[0].z - pos.z) < (path.length > 1 ? 0.3 : near)) path.shift();
  return path.length ? [path[0].x - pos.x, path[0].z - pos.z] : null;
}

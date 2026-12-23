// Finds a way around buildings and water: A* on a half-metre grid, then the corners are cut where the line is clear.
import * as THREE from 'three';
import { collide, obstacles } from './world';
import type { Circle } from './world';

const X0 = -22.5, Z0 = -11, C = 0.5, W = 91, H = 53;
const shut = new Uint8Array(W * H);
const p = new THREE.Vector3();
const blocked = (x: number, z: number): boolean => { p.set(x, 0, z); collide(p, 0.31); return Math.hypot(p.x - x, p.z - z) > 0.03; };

export function rebuildPaths(): void {
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) shut[j * W + i] = blocked(X0 + i * C, Z0 + j * C) ? 1 : 0;
}
/** Tell the walkers about things a module has put down; an empty list takes them away again. */
export function setObstacles(owner: string, list: Circle[]): void {
  obstacles.set(owner, list);
  rebuildPaths();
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
  for (let k = 1; k < n; k++) if (blocked(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) return false;
  return true;
};

export function findPath(from: THREE.Vector3, x: number, z: number): THREE.Vector3[] {
  const goal = new THREE.Vector3(x, 0, z);
  if (blocked(x, z)) collide(goal, 0.31);
  if (clear(from.x, from.z, goal.x, goal.z)) return [goal];
  const s = cell(from.x, from.z), e = cell(goal.x, goal.z);
  if (s < 0 || e < 0) return [goal];
  const g = new Float32Array(W * H).fill(1e9), prev = new Int32Array(W * H).fill(-1), done = new Uint8Array(W * H);
  const h = (k: number): number => Math.hypot((k % W) - (e % W), ((k / W) | 0) - ((e / W) | 0));
  const open: number[] = [s];
  g[s] = 0;
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (g[open[i]] + h(open[i]) < g[open[bi]] + h(open[bi])) bi = i;
    const k = open[bi];
    open[bi] = open[open.length - 1];
    open.pop();
    if (k === e) break;
    if (done[k]) continue;
    done[k] = 1;
    const ci = k % W, cj = (k / W) | 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const a = ci + i, b = cj + j;
      if ((!i && !j) || a < 0 || b < 0 || a >= W || b >= H) continue;
      const q = b * W + a;
      if (shut[q] || done[q] || (i && j && (shut[cj * W + a] || shut[b * W + ci]))) continue;
      const c = g[k] + (i && j ? 1.414 : 1);
      if (c < g[q]) { g[q] = c; prev[q] = k; open.push(q); }
    }
  }
  if (e !== s && prev[e] < 0) return [goal];
  const raw: THREE.Vector3[] = [goal];
  for (let k = e; k >= 0; k = prev[k]) raw.unshift(new THREE.Vector3(X0 + (k % W) * C, 0, Z0 + ((k / W) | 0) * C));
  const out: THREE.Vector3[] = [];
  let a = from, i = 0;
  while (i < raw.length) {
    let j = raw.length - 1;
    while (j > i && !clear(a.x, a.z, raw[j].x, raw[j].z)) j--;
    out.push(raw[j]);
    a = raw[j];
    i = j + 1;
  }
  return out;
}

/** The next direction along a path; drops the points already reached. */
export function follow(path: THREE.Vector3[], pos: THREE.Vector3, near = 0.18): [number, number] | null {
  while (path.length && Math.hypot(path[0].x - pos.x, path[0].z - pos.z) < (path.length > 1 ? 0.3 : near)) path.shift();
  return path.length ? [path[0].x - pos.x, path[0].z - pos.z] : null;
}

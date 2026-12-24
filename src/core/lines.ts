// How far it is to the nearest path, street or rail. Asked for every blade of grass, so it is worked out once and looked up in a table.
import * as THREE from 'three';
import { LANES, PLAZA, RAIL, STREETS } from './citymap';
import { PATHS, TOWN_STREETS, TOY_RAIL } from './map';
import { CYCLE_LINES, ROAD_LINES } from './roads';

/** A line `w` metres wide. A single point is a disc. */
interface Line { pts: [number, number][]; w: number }
/** Further away than this is simply "far". */
export const REACH = 4;
export const TABLE = { x: -56, z: -66, w: 208, d: 160, step: 0.5 };
const W = TABLE.w / TABLE.step + 1, H = TABLE.d / TABLE.step + 1;

export interface Table { /** metres to the edge of the nearest line: below 0 on it, never more than REACH */ (x: number, z: number): number; data: Float32Array; w: number; h: number }
function table(lines: Line[]): Table {
  const data = new Float32Array(W * H).fill(REACH);
  for (const { pts, w } of lines) for (let k = 0; k < Math.max(1, pts.length - 1); k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1] ?? pts[k], l2 = (bx - ax) ** 2 + (bz - az) ** 2, r = w / 2 + REACH;
    const cell = (v: number, from: number, most: number): number => Math.min(most, Math.max(0, Math.round((v - from) / TABLE.step)));
    const i0 = cell(Math.min(ax, bx) - r, TABLE.x, W - 1), i1 = cell(Math.max(ax, bx) + r, TABLE.x, W - 1), j0 = cell(Math.min(az, bz) - r, TABLE.z, H - 1), j1 = cell(Math.max(az, bz) + r, TABLE.z, H - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = TABLE.x + i * TABLE.step - ax, z = TABLE.z + j * TABLE.step - az;
      const t = l2 ? Math.min(1, Math.max(0, (x * (bx - ax) + z * (bz - az)) / l2)) : 0;
      const d = Math.hypot(x - (bx - ax) * t, z - (bz - az) * t) - w / 2;
      if (d < data[j * W + i]) data[j * W + i] = d;
    }
  }
  const look = (x: number, z: number): number => {
    const u = (x - TABLE.x) / TABLE.step, v = (z - TABLE.z) / TABLE.step, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return REACH;
    const f = u - i, g = v - j, k = j * W + i;
    return (data[k] * (1 - f) + data[k + 1] * f) * (1 - g) + (data[k + W] * (1 - f) + data[k + W + 1] * f) * g;
  };
  return Object.assign(look, { data, w: W, h: H });
}

/** To the middle of the nearest trodden path, in the old town or the new. */
export const pathGap = table([...PATHS, ...LANES].map((pts) => ({ pts, w: 0 })));
/** To where only bicycles go round. */
export const cycleGap = table(CYCLE_LINES);
/** How wide the pavement is at least, also around the corners. */
const PAVEMENT = 0.82;
/** To the edge of the part of the streets where vehicles drive. */
export const roadGap = table(ROAD_LINES);
/** To the kerb of the nearest paved street. */
export const streetGap = table([...STREETS, ...TOWN_STREETS, ...ROAD_LINES.map(({ pts, w }) => ({ pts, w: w + PAVEMENT * 2 })), { pts: [[PLAZA.x, PLAZA.z]], w: PLAZA.r * 2 }]);

/** The nearest spot beside the road, for whatever is left standing somewhere; the spot itself when nobody drives there. */
export function kerbside(x: number, z: number, room = 0.35): [number, number] {
  for (let i = 0; i < 16 && roadGap(x, z) < room; i++) {
    const e = 0.3, gx = roadGap(x + e, z) - roadGap(x - e, z) + 1e-3, gz = roadGap(x, z + e) - roadGap(x, z - e) + 1e-3, l = Math.hypot(gx, gz);
    x += (gx / l) * 0.3; z += (gz / l) * 0.3;
  }
  return [x, z];
}

// ───────── the railways ─────────
/** A smooth way that ends where it began. `at`: where one is after `s` metres, and which way one looks there. */
export interface Round { length: number; at(s: number): { x: number; z: number; heading: number } }
export function round(pts: [number, number][]): Round {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'), p = new THREE.Vector3();
  curve.arcLengthDivisions = pts.length * 40;
  const length = curve.getLength();
  return {
    length,
    at(s) {
      const u = (((s / length) % 1) + 1) % 1;
      curve.getPointAt(u, p);
      const { x, z } = p;
      curve.getTangentAt(u, p);
      return { x, z, heading: Math.atan2(p.x, p.z) };
    },
  };
}
export interface Track extends Round {
  /** how big it is: 1 is the railway of the city */
  size: number;
  /** a point every metre */
  line: [number, number][];
  /** how far along the track the point nearest to (x, z) is, and how far away that point is */
  near(x: number, z: number): { s: number; gap: number };
}
function lay(pts: [number, number][], size: number): Track {
  const r = round(pts), line = Array.from({ length: Math.ceil(r.length) + 1 }, (_, i): [number, number] => { const q = r.at(i); return [q.x, q.z]; });
  return {
    ...r, size, line,
    near(x, z) {
      let best = 0, bd = 1e9;
      line.forEach(([a, b], i) => { const d = (a - x) ** 2 + (b - z) ** 2; if (d < bd) { bd = d; best = i; } });
      return { s: best, gap: Math.sqrt(bd) };
    },
  };
}
export const CITY_RAIL = lay(RAIL, 1);
/** The little one around the fountain on Daisy Green. */
export const GREEN_RAIL = lay(TOY_RAIL, 0.62);
export const RAILWAYS = [CITY_RAIL, GREEN_RAIL];
/** To the middle of the nearest track; a narrow one seems a little further away. */
export const railGap = table(RAILWAYS.map((t) => ({ pts: t.line, w: t.size - 1 })));

/** Where a street or a path crosses the railway of the city: the middle, how far along the track, and the direction of the way. */
export const CROSSINGS: { x: number; z: number; s: number; dir: number; w: number }[] = [...STREETS, ...LANES.map((pts) => ({ pts, w: 1.6 }))].flatMap(({ pts, w }) => pts.slice(1).flatMap(([bx, bz], i) => {
  const [ax, az] = pts[i], out = [];
  for (let s = 0; s < CITY_RAIL.line.length - 1; s++) {
    const [cx, cz] = CITY_RAIL.line[s], [dx, dz] = CITY_RAIL.line[s + 1], ux = bx - ax, uz = bz - az, vx = dx - cx, vz = dz - cz, det = ux * vz - uz * vx;
    if (Math.abs(det) < 1e-6) continue;
    const t = ((cx - ax) * vz - (cz - az) * vx) / det, q = ((cx - ax) * uz - (cz - az) * ux) / det;
    if (t >= 0 && t < 1 && q >= 0 && q < 1) out.push({ x: ax + ux * t, z: az + uz * t, s: s + q, dir: Math.atan2(ux, uz), w });
  }
  return out;
}));

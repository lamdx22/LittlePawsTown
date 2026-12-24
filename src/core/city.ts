// Builds the city across the rivers from the numbers in citymap.ts: bridges, streets, houses, trees, the harbour and the railway.
// Everything here is always there. What moves, and what the player builds, belongs to modules.
import * as THREE from 'three';
import { cropMat, houseMat, paint, treeMat } from './assets';
import type { Dye } from './assets';
import { BRIDGES, BROOK, DISTRICTS, DOOR, HOUSES, LANES, PARK_POND, PLAZA, PLOTS, QUAY, RIVER, SIZE, STATIONS, STREETS, ZEBRAS, riverDepth } from './citymap';
import { CROSSINGS, RAIL_LENGTH, RAIL_LINE, pathGap, railAt, railGap, streetGap } from './lines';
import { TOWN_STREETS } from './map';
import { LANE, MIDDLES } from './roads';
import { box, cull, deck, floor, isFree, put, scatter, scene, span, wall } from './world';
import type { Spot } from './world';

const pick = <T>(list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(span(0, list.length)))];
/** Things that come in numbers are collected first and drawn together: by model and colours. */
const many = new Map<string, { name: string; mat: THREE.Material; dye?: Dye; list: Spot[] }>();
function add(name: string, x: number, z: number, r = 0, s = 1, dye?: Dye, mat: THREE.Material = paint, tint?: THREE.Color): void {
  const key = `${name} ${dye?.roof} ${dye?.wall}`;
  (many.get(key) ?? many.set(key, { name, mat, dye, list: [] }).get(key)!).list.push({ x, z, r, s, tint });
}
/** The same, and it is in the way. */
function set(name: string, x: number, z: number, r = 0, s = 1, room = 0.4, dye?: Dye): void {
  add(name, x, z, r, s, dye);
  wall(x, z, room);
  const seat = (lx: number, lz: number, y: number, heading: number): void => { SEATS.push({ x: x + (lx * Math.cos(r) + lz * Math.sin(r)) * s, z: z + (lz * Math.cos(r) - lx * Math.sin(r)) * s, y: y * s, heading, by: name }); };
  if (name === 'bench') for (const o of [-0.34, 0.34]) seat(o, 0.02, 0.47, r);
  if (name === 'terrace') for (const a of [0.4, 2.5, 4.6]) seat(0.88 * Math.cos(a), -0.88 * Math.sin(a), 0.47, r + Math.atan2(-Math.cos(a), Math.sin(a)));
}
/** Where one can sit down in the city: `y` is the height of the seat. */
export interface Seat { x: number; z: number; y: number; heading: number; by: string }
export const SEATS: Seat[] = [];

export const PETALS = ['#ff8fb0', '#ffd24f', '#fff6f0', '#b79bf0', '#ff9a6e', '#f2637e'];
const LEAVES: Record<string, string[]> = { spring: ['#a9d95a', '#8ccb52', '#bfe06a'], blossom: ['#ffb3cc', '#ff9fc0', '#ffd0de'], autumn: ['#f39a4a', '#ec7446', '#f7bd55', '#e2593c'], gold: ['#f6cd5a', '#f2b54a'] };

// ───────────────────────── water's edge ─────────────────────────
function crossings(): void {
  for (const b of BRIDGES) {
    put(b.model, b.x, b.z, b.rot, 1, paint, 0);
    const off = b.w / 2 - 0.12;
    for (const s of [-1, 1]) box(b.x + Math.sin(b.rot) * off * s, b.z + Math.cos(b.rot) * off * s, b.len / 2, 0.14, b.rot);
  }
}
function banks(): void {
  const lay = (x: number, z: number, dx: number, dz: number): void => {
    // the rocks look along (dx, dz), out over the water; none under a bridge, none out at sea
    if (z < -17.6 || BRIDGES.some((b) => Math.hypot(b.x - x, b.z - z) < 4.8 && b.model === 'bridge') || riverDepth(x, z) > 0.6) return;
    add(`bank${span(0, 1) < 0.5 ? 0 : 1}`, x, z, Math.atan2(dx, dz) + span(-0.08, 0.08), span(0.95, 1.12));
  };
  const D = 0.42;
  for (let z = -17; z < RIVER.joins + 1; z += 2.05) { lay(RIVER.x(z) + RIVER.half - D, z, -1, 0); if (z < RIVER.joins - 5.2) lay(RIVER.x(z) - RIVER.half + D, z, 1, 0); }
  for (let x = -70; x < BROOK.joins; x += 2.05) { lay(x, BROOK.z(x) + BROOK.half - D, 0, -1); if (x < BROOK.joins - 6.2) lay(x, BROOK.z(x) - BROOK.half + D, 0, 1); }
  // the bend where they meet
  for (let a = 0.1; a < 1.6; a += 0.46) lay(BROOK.joins + Math.sin(a) * (BROOK.half - D) - 0.2, BROOK.z(BROOK.joins) + Math.cos(a) * (BROOK.half - D), -Math.sin(a), -Math.cos(a));
}
function harbour(): void {
  for (let x = QUAY.x0 - 1; x < QUAY.x1 + 2; x += 4) put('quay', x + 1, QUAY.z, 0, 1, paint, 0);
  for (let x = QUAY.x0 + 2.4; x < QUAY.x1; x += 4.6) add('bollard', x, QUAY.z + 0.25, 0, 1);
  put('crane', 113.4, -9.3, 0.2); wall(113.4, -9.3, 0.7);
  for (const [n, x, z, r] of [['crate0', 111.6, -9.4, 0.2], ['crate2', 111, -8.5, 0.7], ['barrel', 115.4, -9.6, 0], ['barrel', 116.1, -9.1, 0], ['crate1', 107.4, -4, 0.4], ['barrel', 107.2, -8.6, 0], ['crate3', 130.6, -9.4, -0.3], ['crate0', 129.6, -9.8, 0.3]] as const) set(n, x, z, r, 1, 0.42);
  set('cart', 122.4, -3.5, 0.2, 1, 0.8, { roof: '#4f9fb5' });
  for (const x of [118, 121.2]) set('terrace', x, -8.6, x, 1, 0.6, { roof: x === 118 ? '#4f9fb5' : '#e0664a' });
  for (const [x, c] of [[108, '#4f9fb5'], [120, '#e0664a'], [129, '#e8a942']] as const) set('banner', x, -3.2, 0, 1, 0.2, { roof: c });
}

// ───────────────────────── the railway ─────────────────────────
function railway(): void {
  for (let s = 0; s < RAIL_LENGTH; s += 0.78) { const q = railAt(s); add('sleeper', q.x, q.z, q.heading); }
  const steel = new THREE.MeshLambertMaterial({ color: '#a29cae' });
  const N = 24;
  for (let from = 0; from < RAIL_LINE.length - 1; from += N) {
    const P: number[] = [], Q: number[] = [], I: number[] = [];
    for (const side of [-0.56, 0.56]) for (let k = 0; k <= N; k++) {
      const { x, z, heading } = railAt(Math.min(RAIL_LENGTH, from + k)), c = Math.cos(heading), n = Math.sin(heading), at = P.length / 3;
      for (const [o, y, nx, ny] of [[-0.05, 0.02, -1, 0], [-0.05, 0.17, -0.5, 1], [0.05, 0.17, 0.5, 1], [0.05, 0.02, 1, 0]]) { P.push(x + (side + o) * c, y, z - (side + o) * n); Q.push(nx * c, ny, -nx * n); }
      if (k < N) for (let j = 0; j < 3; j++) I.push(at + j, at + j + 4, at + j + 1, at + j + 1, at + j + 4, at + j + 5);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
    g.setIndex(I);
    const m = new THREE.Mesh(g, steel), [cx, cz] = RAIL_LINE[Math.min(RAIL_LINE.length - 1, from + N / 2)];
    m.receiveShadow = true;
    scene.add(m);
    cull(m, cx, cz, 80);
  }
  for (const c of CROSSINGS) for (const s of [-1, 1]) {
    // on the right side of the way, as one comes to the track
    const u = Math.sin(c.dir) * s, v = Math.cos(c.dir) * s, off = c.w / 2 + 0.5;
    const x = c.x - u * 2 - v * off, z = c.z - v * 2 + u * off;
    if (railGap(x, z) > 1.2) set('crossing', x, z, Math.atan2(-u, -v), 1, 0.2);
  }
  for (const st of STATIONS) {
    put('station', st.x, st.z, st.rot, 1, houseMat, 0, { roof: DISTRICTS[st.district].roofs[0] });
    const turned = Math.abs(Math.sin(st.rot)) > 0.5, hx = turned ? 1.1 : 3.5, hz = turned ? 3.5 : 1.1;
    deck({ x: st.x, z: st.z, hx, hz, h: 0.16 });
    // the bench, the crates and the posts stand at the back of the platform
    const c = Math.cos(st.rot), s = Math.sin(st.rot);
    box(st.x - 1.35 * c - 0.7 * s, st.z + 1.35 * s - 0.7 * c, 0.8, 0.22, st.rot);
    box(st.x + 1.6 * c - 0.6 * s, st.z - 1.6 * s - 0.6 * c, 0.7, 0.3, st.rot);
  }
}

// ───────────────────────── on the roads ─────────────────────────
/** A dashed line in the middle, and white stripes where one crosses on foot. */
function markings(): void {
  const list: { x: number; z: number; r: number; w: number; l: number }[] = [], half = LANE.off + LANE.half;
  for (const [x, z, down] of ZEBRAS) for (let o = -half + 0.3; o < half; o += 0.56) list.push({ x: down ? x : x + o, z: down ? z + o : z, r: down ? Math.PI / 2 : 0, w: 0.32, l: 1.5 });
  for (const line of MIDDLES) for (let i = 3; i < line.length - 3; i += 6) {
    const [x, z] = line[i], [ax, az] = line[i - 1], [bx, bz] = line[i + 1];
    if (!ZEBRAS.some(([a, b]) => Math.hypot(a - x, b - z) < 1.6)) list.push({ x, z, r: Math.atan2(bx - ax, bz - az), w: 0.1, l: 0.75 });
  }
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#fff7e6', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), list.length), o = new THREE.Object3D();
  list.forEach((q, i) => { o.position.set(q.x, 0.015, q.z); o.rotation.y = q.r; o.scale.set(q.w, 1, q.l); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.receiveShadow = true;
  m.computeBoundingSphere();
  scene.add(m);
  cull(m, 80, 22, 130);
}

// ───────────────────────── houses ─────────────────────────
/** `wide`: a fence stretched along x. */
export interface Garden { name: string; x: number; z: number; r: number; s: number; wide?: number }
/** A front garden, measured from the middle of the house: a white fence with a gap for the door, flowers under the windows, hedges at the sides. */
export function garden(m: string): Garden[] {
  const [hw, hd] = SIZE[m], door = DOOR[m] ?? 0, line = hd + 1.95, out: Garden[] = [];
  for (const [a, b] of [[-hw - 0.9, door - 0.85], [door + 0.85, hw + 0.9]]) {
    const L = b - a, n = Math.max(1, Math.round(L / 2));
    if (L >= 0.8) for (let i = 0; i < n; i++) out.push({ name: 'picket', x: a + ((i + 0.5) * L) / n, z: line, r: 0, s: 1, wide: L / n / 2 });
  }
  for (const s of [-1, 1]) out.push({ name: 'hedge', x: s * (hw + 0.95), z: hd + 0.9, r: Math.PI / 2, s: 0.95 });
  out.push({ name: 'flowerbed', x: door > 0.2 ? -hw * 0.45 : hw * 0.5, z: hd + 0.85, r: 0, s: 0.8 });
  return out;
}
function yard(m: string, x: number, z: number): void {
  for (const q of garden(m)) {
    if (q.wide) { const p = put(q.name, x + q.x, z + q.z, 0); p.scale.x = q.wide; box(x + q.x, z + q.z, q.wide, 0.08); }
    else if (q.name === 'hedge') { set('hedge', x + q.x, z + q.z, q.r, q.s, 0.35); wall(x + q.x, z + q.z - 0.7, 0.35); }
    else { add(q.name, x + q.x, z + q.z, 0, q.s, { roof: pick(PETALS) }); box(x + q.x, z + q.z, 0.85, 0.35); }
  }
}
function houses(): void {
  for (const h of HOUSES) {
    const { roofs, walls } = DISTRICTS[h.d], [hw, hd, back] = SIZE[h.m], r = h.r ?? 0;
    put(h.m, h.x, h.z, r, 1, houseMat, floor(h.x, h.z), { roof: roofs[h.roof % roofs.length], wall: walls[h.wall % walls.length] });
    box(h.x - (Math.sin(r) * back) / 2, h.z - (Math.cos(r) * back) / 2, hw, hd + back / 2, r);
    if (h.d !== 'market' && h.d !== 'harbour' && h.m !== 'florist') yard(h.m, h.x, h.z);
  }
  // the way up to the town hall
  wall(76, -1.9, 0.35); wall(80, -1.9, 0.35);
}

// ───────────────────────── squares, parks and gardens ─────────────────────────
function plaza(): void {
  const { x, z, r } = PLAZA;
  put('bigfountain', x, z, 0, 1, paint, 0); wall(x, z, 3);
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * (Math.PI / 4), px = x + Math.sin(a) * (r - 1.5), pz = z + Math.cos(a) * (r - 1.5);
    if (i % 2) set('bench', px, pz, a + Math.PI, 1, 0.5);
    else { set('flowerbed', px, pz, a, 0.85, 0.75, { roof: PETALS[i / 2] }); }
  }
  for (const [px, pz, c] of [[72.4, 3.5, '#e0664a'], [82.8, 3.5, '#4f8fc0'], [71.4, 14.8, '#e8a942'], [83.8, 14.8, '#6aa862']] as const) set('banner', px, pz, 0, 1.1, 0.2, { roof: c });
  // tables outside the café and the bakery
  for (const [tx, tz, c] of [[90.6, 14.95, '#6bb0ae'], [94, 14.9, '#e0664a'], [71.4, 30.4, '#e8a942'], [68.2, 15, '#e0664a']] as const) set('terrace', tx, tz, tx, 0.88, 0.6, { roof: c });
  set('cart', 70.8, 5.4, 0.5, 1, 0.8, { roof: '#e87f9a' });
  set('cart', 84.6, 4.6, -0.5, 1, 0.8, { roof: '#7ab35c' });
  put('playground', 87.4, 37.6, 0, 1, paint); box(85.9, 37.9, 0.6, 0.6); wall(87.6, 37.6, 0.15); wall(90, 37.6, 0.15);
  // hedges along the green behind the high street
  for (let hx = 64; hx < 95; hx += 2.1) if (Math.abs(hx - 77.7) > 3.4) { set('hedge', hx, 20.6, 0, 1, 0.45); wall(hx + 1, 20.6, 0.35); }
}
function park(): void {
  const { x, z, rx, rz } = PARK_POND;
  for (let i = 0; i < 18; i++) { const a = i * 2.4, k = span(0.45, 0.86), lx = x + Math.cos(a) * rx * k; if (Math.abs(lx - x) > 1.6) put('lily', lx, z + Math.sin(a) * rz * k, span(0, 6), span(0.8, 1.4), paint, -0.17); }
  scatter('reed', cropMat, Array.from({ length: 16 }, (_, i) => { const a = i * 1.17 + 0.3; return { x: x + Math.cos(a) * rx * 1.02, z: z + Math.sin(a) * rz * 1.02, s: span(0.8, 1.2) }; }));
  for (const [lx, lz] of [[104.8, 27.4], [111, 23.6], [115.6, 23.2], [120.4, 23.2], [125, 24], [128.6, 29], [128, 34.4], [121, 38], [114.6, 38], [107.6, 37.6], [116.6, 41], [119.4, 41], [116.6, 45.4], [119.4, 45.4]]) set('stonelantern', lx, lz, 0, 1.15, 0.32);
  for (const [bx, bz, r] of [[112.6, 38, Math.PI], [123.6, 23.2, 0], [129, 31.6, -1.6]]) set('bench', bx, bz, r, 1, 0.5);
}
function gardens(): void {
  // a playground, an orchard and a picnic lawn between the lanes
  put('playground', 3.2, 74.4, 0, 1, paint); box(1.7, 74.7, 0.6, 0.6); wall(3.4, 74.4, 0.15); wall(5.8, 74.4, 0.15);
  for (const [x, z] of [[34.4, 72], [38, 71.8], [41.6, 72.2], [36, 75.2], [39.8, 75.4]]) { add('appletree', x, z, x, span(0.95, 1.1), undefined, treeMat); wall(x, z, 0.45); }
  set('picnic', -2.6, 73.4, 0.3, 1.1, 0.7); set('picnic', 9, 64.4, -0.4, 1.1, 0.7);
  for (const [x, z, r] of [[9.8, 59, 0.4], [-10, 58.2, 0], [47.8, 64, -1.4], [-33.2, 70, 1.2]]) set('bench', x, z, r, 1, 0.5);
  for (let x = -37; x < 124; x += 2.6) if (railGap(x, 85.2) > 1.4) add('bush', x + span(-0.5, 0.5), 85.6 + span(-0.3, 0.3), x, span(0.9, 1.3), undefined, treeMat);
  for (const [n, x, z] of [['beehive', 63, 69.6], ['beehive', 64.4, 70], ['haybale', 57, 60], ['haybale', 58.2, 61.2], ['scarecrow', 57.6, 71]] as const) set(n, x, z, span(-0.4, 0.4), 1, 0.55);
  put('gazebo', 66.6, 62.4, 0.4); wall(66.6, 62.4, 1.7);
}

/** Is there room for something of radius r that nobody planned? Plots stay clear, also in front. */
function room(x: number, z: number, r: number, way = 0.9): boolean {
  return isFree(x, z, r) && streetGap(x, z) > r && pathGap(x, z) > way + r && riverDepth(x, z) < -1 - r
    && !STATIONS.some((s) => Math.abs(s.x - x) < 6 && z > s.z && z < s.z + 9)
    && !PLOTS.some((p) => Math.abs(p.x - x) < 2.9 + r && z > p.z - 3 - r && z < p.z + 4.4) && !HOUSES.some((h) => Math.abs(h.x - x) < 2.4 && z > h.z && z < h.z + 5);
}
interface Wood { area: [number, number, number, number]; n: number; gap: number; kinds: [string, keyof typeof LEAVES | null][] }
const WOODS: Wood[] = [
  { area: [57.5, 95, 19, 25], n: 11, gap: 4.2, kinds: [['citytree', 'spring'], ['citytree', 'spring'], ['poplar', 'spring']] },
  { area: [60, 95, 35, 41], n: 9, gap: 4.4, kinds: [['citytree', 'spring'], ['blossom', 'blossom']] },
  { area: [56, 60, -9, 40], n: 9, gap: 4, kinds: [['poplar', 'spring'], ['citytree', 'spring']] },
  { area: [98.5, 132, -2, 11], n: 8, gap: 4.4, kinds: [['poplar', 'spring'], ['citytree', 'spring']] },
  { area: [103, 131.6, 14, 25], n: 13, gap: 3.4, kinds: [['blossom', 'blossom']] },
  { area: [103, 131.6, 34, 51], n: 16, gap: 3.6, kinds: [['blossom', 'blossom'], ['blossom', 'blossom'], ['citytree', 'spring']] },
  { area: [127, 132, 24, 36], n: 3, gap: 3.6, kinds: [['blossom', 'blossom']] },
  { area: [79, 131, 54, 81], n: 42, gap: 3.5, kinds: [['citytree', 'autumn'], ['citytree', 'autumn'], ['poplar', 'gold'], ['citytree', 'gold'], ['pine', null]] },
  { area: [-37, 46, 53, 60.5], n: 14, gap: 4.6, kinds: [['citytree', 'spring'], ['tree0', null], ['appletree', null]] },
  { area: [-37, 76, 68.6, 82], n: 22, gap: 4.4, kinds: [['citytree', 'spring'], ['tree1', null], ['blossom', 'blossom'], ['appletree', null]] },
  { area: [47, 76, 54, 67], n: 10, gap: 4.2, kinds: [['citytree', 'spring'], ['poplar', 'gold'], ['tree0', null]] },
  { area: [101.5, 132, 51, 54.6], n: 6, gap: 3.8, kinds: [['citytree', 'gold'], ['citytree', 'autumn']] },
  { area: [135, 137, 14, 84], n: 13, gap: 4, kinds: [['pine', null], ['poplar', 'spring']] },
  { area: [-42, -41, 40, 84], n: 7, gap: 4, kinds: [['pine', null], ['tree0', null]] },
];
function woods(): void {
  const stand: [number, number][] = [];
  const plant = (kind: string, leaf: keyof typeof LEAVES | null, x: number, z: number, s: number): void => {
    stand.push([x, z]);
    add(kind, x, z, span(0, 6.28), s, leaf ? { roof: pick(LEAVES[leaf]) } : undefined, treeMat);
    wall(x, z, 0.42 * s);
  };
  // two rows along the boulevard
  for (let z = 5; z < 46; z += 6.4) for (const x of [93.8, 100.2]) if (room(x, z, 0.4)) plant('citytree', 'spring', x, z, 1.05);
  for (const { area: [x0, x1, z0, z1], n, gap, kinds } of WOODS) for (let i = 0, done = 0; i < n * 14 && done < n; i++) {
    const x = span(x0, x1), z = span(z0, z1);
    if (!room(x, z, 0.8) || stand.some(([a, b]) => Math.hypot(a - x, b - z) < gap)) continue;
    const [kind, leaf] = pick(kinds);
    plant(kind, leaf, x, z, span(0.95, 1.3));
    done++;
    if (leaf === 'autumn' || leaf === 'gold') add('maplepile', x + 0.2, z + 0.3, x, 1.3, { roof: pick(LEAVES.autumn) });
  }
  // low green in between
  for (let i = 0, done = 0; i < 700 && done < 90; i++) {
    const x = span(-40, 135), z = span(-9, 84);
    if ((x < 44 && z < 39) || !room(x, z, 0.5) || stand.some(([a, b]) => Math.hypot(a - x, b - z) < 1.9)) continue;
    const s = span(0.85, 1.25);
    if (done % 5 === 4) set(done % 2 ? 'mossrock0' : 'mossrock1', x, z, span(0, 6), s * 0.9, 0.5 * s); else { add(done % 3 ? 'bush' : 'flowerbush', x, z, span(0, 6), s, undefined, treeMat); wall(x, z, 0.5 * s); }
    stand.push([x, z]);
    done++;
  }
}
/** Lamps along streets and lanes, left and right in turn. */
function lamps(): void {
  const line = (pts: [number, number][], off: number, every: number, name: string, s = 1): void => {
    let side = 1, left = every * 0.4;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      for (; left < L; left += every) {
        const x = ax + dx * left - dz * off * side, z = az + dz * left + dx * off * side;
        side = -side;
        if (streetGap(x, z) > 0.1 && pathGap(x, z) > 0.7 && isFree(x, z, 0.3) && !PLOTS.some((p) => Math.abs(p.x - x) < 2.6 && Math.abs(p.z - z) < 2.4)) set(name, x, z, 0, s, 0.2);
      }
      left -= L;
    }
  };
  for (const { pts, w } of [...STREETS, ...TOWN_STREETS]) if (w > 2) line(pts, w / 2 + 0.36, 7.5, 'streetlamp');
  for (const pts of LANES) if (pts.length > 2 && pts[0][1] > 48) line(pts, 1.25, 11, 'lantern');
}

export function buildCity(): void {
  crossings();
  banks();
  harbour();
  railway();
  markings();
  houses();
  plaza();
  park();
  gardens();
  woods();
  lamps();
  for (const { name, mat, dye, list } of many.values()) scatter(name, mat, list, !['sleeper', 'maplepile', 'bank0', 'bank1'].includes(name), dye);
  many.clear();
}

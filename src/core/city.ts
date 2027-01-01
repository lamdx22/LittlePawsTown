// Builds the city across the rivers from the numbers in citymap.ts: bridges, streets, houses, trees, the harbour and the railway.
// Everything here is always there. What moves, and what the player builds, belongs to modules.
import * as THREE from 'three';
import { cropMat, houseMat, make, paint, treeMat } from './assets';
import type { Dye } from './assets';
import { BALLOONS, BAY, BRIDGES, BROOK, CYCLES, DISTRICTS, HOUSES, LANES, PARK_POND, PLAZA, PLOTS, QUAY, RIVER, SIZE, STATIONS, STREETS, ZEBRAS, riverDepth } from './citymap';
import { FARM_POND, FARM_THINGS, MARKET, onFarm } from './farmland';
import { cycleGap, CROSSINGS, RAILWAYS, kerbside, pathGap, railGap, streetGap } from './lines';
import { SQUARE_BEDS, SQUARE_BENCHES } from './hub';
import { DUCK_POND, GREEN, HOME_LOT, LOTS, OLD_GREEN, PROMENADE, TOWN_STREETS, facing, southEnd } from './map';
import type { Water } from './map';
import { LANE, LANES_BY_ID, MIDDLES } from './roads';
import { HAZE, HOME, box, cull, deck, floor, isFree, put, scatter, scene, shoreAt, span, strewFrom, uncull, wall, windmill } from './world';
import type { Spot } from './world';
import { houseOf, roomAt, roomOf, solid, yard } from './yards';
import type { Piece } from './yards';

const pick = <T>(list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(span(0, list.length)))];
/** Things that come in numbers are collected first and drawn together: by model and colours. */
const many = new Map<string, { name: string; mat: THREE.Material; dye?: Dye; list: Spot[] }>();
function add(name: string, x: number, z: number, r = 0, s = 1, dye?: Dye, mat: THREE.Material = paint, tint?: THREE.Color, wide?: number): void {
  const key = `${name} ${dye?.roof} ${dye?.wall}`;
  (many.get(key) ?? many.set(key, { name, mat, dye, list: [] }).get(key)!).list.push({ x, z, r, s, tint, wide });
}
/** The same, and it is in the way. */
function set(name: string, x: number, z: number, r = 0, s = 1, room = 0.4, dye?: Dye): void {
  add(name, x, z, r, s, dye);
  wall(x, z, room);
  SEATS.push(...seatsOf(name, x, z, r, s));
}
function seatsOf(name: string, x: number, z: number, r: number, s = 1): Seat[] {
  const seat = (lx: number, lz: number, y: number, heading: number): Seat => ({ x: x + (lx * Math.cos(r) + lz * Math.sin(r)) * s, z: z + (lz * Math.cos(r) - lx * Math.sin(r)) * s, y: y * s, heading, by: name });
  if (name === 'bench') return [-0.34, 0.34].map((o) => seat(o, 0.02, 0.47, r));
  return name === 'terrace' ? [0.4, 2.5, 4.6].map((a) => seat(0.88 * Math.cos(a), -0.88 * Math.sin(a), 0.47, r + Math.atan2(-Math.cos(a), Math.sin(a)))) : [];
}
/** Where one can sit down in the city: `y` is the height of the seat. Whoever goes there takes it, so that nobody else does. `yard`: it stands in somebody's garden. */
export interface Seat { x: number; z: number; y: number; heading: number; by: string; taken?: boolean; yard?: true }
/** Where one stands before sitting down, and gets up again. */
export const beforeSeat = (s: Seat): [number, number] => { const step = s.by === 'bench' ? 0.72 : -0.55; return [s.x + Math.sin(s.heading) * step, s.z + Math.cos(s.heading) * step]; };
export const SEATS: Seat[] = [];
/** The benches in the player's own yard and on the farm: nobody else sits down there. */
export const MY_SEATS: Seat[] = [];

/** Too low for a shadow that anybody would miss: it costs as much as drawing them once more. */
const LOW = ['sleeper', 'maplepile', 'bank0', 'bank1', 'bed', 'border', 'flowerbed', 'pots', 'mailbox'];
export const PETALS = ['#ff8fb0', '#ffd24f', '#fff6f0', '#b79bf0', '#ff9a6e', '#f2637e'];
const LEAVES: Record<string, string[]> = { spring: ['#9fce58', '#86c052', '#b3d567'], blossom: ['#f9bfcb', '#f4adbf', '#fbd5d8'], autumn: ['#f39a4a', '#ec7446', '#f7bd55', '#e2593c'], gold: ['#f6cd5a', '#f2b54a'] };

// ───────────────────────── water's edge ─────────────────────────
function crossings(): void {
  for (const b of BRIDGES) {
    const g = put(b.model, b.x, b.z, b.rot, 1, paint, 0);
    if (b.model === 'bridge') g.scale.z = b.w / 3.4;
    const off = b.w / 2 - 0.12;
    for (const s of [-1, 1]) box(b.x + Math.sin(b.rot) * off * s, b.z + Math.cos(b.rot) * off * s, b.len / 2, 0.14, b.rot);
  }
}
function banks(): void {
  const lay = (x: number, z: number, dx: number, dz: number): void => {
    // the rocks look along (dx, dz), out over the water; none under a bridge, none out at sea
    if (z < shoreAt(x) + 2.6 || BRIDGES.some((b) => Math.hypot(b.x - x, b.z - z) < 4.8 && b.model === 'bridge') || riverDepth(x, z) > 0.6) return;
    add(`bank${span(0, 1) < 0.5 ? 0 : 1}`, x, z, Math.atan2(dx, dz) + span(-0.08, 0.08), span(0.95, 1.12));
  };
  const D = 0.42;
  for (let z = -64; z < RIVER.joins + 1; z += 2.05) { lay(RIVER.x(z) + RIVER.half - D, z, -1, 0); if (z < RIVER.joins - 5.2) lay(RIVER.x(z) - RIVER.half + D, z, 1, 0); }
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
  for (const t of RAILWAYS) for (let s = 0; s < t.length; s += 0.78 * t.size) { const q = t.at(s); add('sleeper', q.x, q.z, q.heading, t.size); }
  const steel = new THREE.MeshLambertMaterial({ color: '#a29cae' });
  const N = 24;
  for (const t of RAILWAYS) for (let from = 0; from < t.line.length - 1; from += N) {
    const P: number[] = [], Q: number[] = [], I: number[] = [];
    for (const side of [-0.56, 0.56]) for (let k = 0; k <= N; k++) {
      const { x, z, heading } = t.at(Math.min(t.length, from + k)), c = Math.cos(heading), n = Math.sin(heading), at = P.length / 3;
      for (const [o, y, nx, ny] of [[-0.05, 0.02, -1, 0], [-0.05, 0.17, -0.5, 1], [0.05, 0.17, 0.5, 1], [0.05, 0.02, 1, 0]]) { P.push(x + (side + o) * t.size * c, y * t.size, z - (side + o) * t.size * n); Q.push(nx * c, ny, -nx * n); }
      if (k < N) for (let j = 0; j < 3; j++) I.push(at + j, at + j + 4, at + j + 1, at + j + 1, at + j + 4, at + j + 5);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
    g.setIndex(I);
    const m = new THREE.Mesh(g, steel), [cx, cz] = t.line[Math.min(t.line.length - 1, from + N / 2)];
    m.receiveShadow = true;
    scene.add(m);
    cull(m, cx, cz, 80);
  }
  for (const c of CROSSINGS) for (const s of [-1, 1]) {
    // on the right side of the way, as one comes to the track
    const u = Math.sin(c.dir) * s, v = Math.cos(c.dir) * s, off = c.w / 2 + 0.5;
    const [x, z] = kerbside(c.x - u * 2 - v * off, c.z - v * 2 + u * off, 0.3);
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
  for (const [x, z, down, one] of ZEBRAS) for (let o = -(one ? LANE.half : half) + 0.3; o < (one ? LANE.half : half); o += 0.56) list.push({ x: down ? x : x + o, z: down ? z + o : z, r: down ? Math.PI / 2 : 0, w: 0.32, l: 1.5 });
  for (const line of MIDDLES) for (let i = 3; i < line.length - 3; i += 6) {
    const [x, z] = line[i], [ax, az] = line[i - 1], [bx, bz] = line[i + 1];
    if (riverDepth(x, z) < -2.4 && !ZEBRAS.some(([a, b]) => Math.hypot(a - x, b - z) < 1.6)) list.push({ x, z, r: Math.atan2(bx - ax, bz - az), w: 0.1, l: 0.75 });
  }
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#f0e3c9', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), list.length), o = new THREE.Object3D();
  list.forEach((q, i) => { o.position.set(q.x, 0.015, q.z); o.rotation.y = q.r; o.scale.set(q.w, 1, q.l); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.receiveShadow = true;
  m.computeBoundingSphere();
  scene.add(m);
  cull(m, 80, 22, 130);
}

// ───────────────────────── houses ─────────────────────────
/** What a thing in a yard is painted with: plants move in the wind. */
export const matOf = (q: Piece): THREE.Material => (q.name.startsWith('crop_') ? cropMat : ['flowerbush', 'bush', 'hydrangea', 'sunflowers', 'cypress', 'blossom', 'citytree', 'appletree', 'border'].includes(q.name) ? treeMat : paint);
/** Every yard has flowers of one colour. */
export const dyeOf = (q: Piece, petals: string): Dye | undefined => (q.dye ? { roof: q.dye } : ['flowerbed', 'border', 'pots'].includes(q.name) ? { roof: petals } : undefined);
/** One of them by itself, for modules that put up a yard while the game runs. */
export function pieceOf(q: Piece, petals: string, shadow = true): THREE.Group {
  const o = make(q.name, matOf(q), shadow, dyeOf(q, petals));
  o.position.set(q.x, 0, q.z);
  o.rotation.y = q.r;
  o.scale.setScalar(q.s);
  if (q.wide) o.scale.x = q.wide;
  return o;
}
/** Puts the things of a yard around the middle of its house. `k`: which way it looks, as `facing` says. */
function furnish(pieces: Piece[], x: number, z: number, mine = false, k = 1): void {
  const petals = pick(PETALS);
  for (const p of pieces) {
    const q = k > 0 ? p : { ...p, x: -p.x, z: -p.z, r: p.r + Math.PI };
    if (q.name === 'bench' && mine) MY_SEATS.push(...seatsOf('bench', x + q.x, z + q.z, q.r, q.s));
    else if (q.name === 'bench') { const n = SEATS.length; set('bench', x + q.x, z + q.z, q.r, q.s, 0.5); for (const s of SEATS.slice(n)) s.yard = true; continue; }
    add(q.name, x + q.x, z + q.z, q.r, q.s, dyeOf(q, petals), matOf(q), undefined, q.wide);
    if (q.wide) box(x + q.x, z + q.z, q.wide, 0.08, q.r); else for (const c of solid(q)) wall(x + c.x, z + c.z, c.r);
  }
}
/** The player's house. It can be made larger: what is given back stands there now, in the same colours. */
let own: { m: string; g: THREE.Group } | null = null;
export function homeAs(m: string): THREE.Group {
  if (own?.m === m) return own.g;
  if (own) { scene.remove(own.g); uncull(own.g); }
  own = { m, g: put(m, HOME.x, HOME.z, 0, 1, houseMat, 0, { roof: HOME_LOT.roof, wall: HOME_LOT.wall, bold: true }) };
  return own.g;
}
function houses(): void {
  for (const h of HOUSES) {
    const { roofs, walls } = DISTRICTS[h.d], [hw, hd, back] = SIZE[h.m], r = h.r ?? 0;
    put(h.m, h.x, h.z, r, 1, houseMat, floor(h.x, h.z), { roof: roofs[h.roof % roofs.length], wall: walls[h.wall % walls.length] });
    box(h.x - (Math.sin(r) * back) / 2, h.z - (Math.cos(r) * back) / 2, hw, hd + back / 2, r);
    if (h.d !== 'market' && h.d !== 'harbour' && h.m !== 'florist') furnish(yard(h.m, roomAt(h.x, h.z, h.m)), h.x, h.z);
  }
  // where the player lives, and the neighbours
  for (const l of LOTS) {
    const { x, z } = houseOf(l), [hw, hd, back] = SIZE[l.m], k = facing(l);
    if (l.mine) homeAs(l.m);
    else for (const m of k > 0 ? [l.m] : [l.m, `${l.m}_back`]) put(m, x, z, k > 0 ? 0 : Math.PI, 1, houseMat, 0, l.roof ? { roof: l.roof, wall: l.wall } : undefined);
    // nobody walks behind it, unless its own fence is there
    const reach = l.back === undefined ? back : Math.max(0, Math.min(back, (z - l.back) * k - hd));
    box(x, z - (k * reach) / 2, hw, hd + reach / 2);
    furnish(yard(l.m, roomOf(l)), x, z, l.mine, k);
  }
  // the way up to the town hall
  wall(76, -1.9, 0.35); wall(80, -1.9, 0.35);
}

// ───────────────────────── squares, parks and gardens ─────────────────────────
/** Market Square: the fountain with seats and flowers around it. The shops are in hub.ts. */
function plaza(): void {
  const { x, z } = PLAZA;
  put('bigfountain', x, z, 0, 1, paint, 0); wall(x, z, 3);
  SQUARE_BEDS.forEach(([bx, bz, r], i) => set('flowerbed', bx, bz, r, 0.85, 0.75, { roof: PETALS[i] }));
  for (const [bx, bz, r] of SQUARE_BENCHES) set('bench', bx, bz, r, 1, 0.5);
  for (const [px, pz, c] of [[72.9, 3.5, '#e0664a'], [82.3, 3.5, '#4f8fc0'], [63.9, 15, '#e8a942'], [82, 14.9, '#6aa862']] as const) set('banner', px, pz, 0, 1.1, 0.2, { roof: c });
  // tables in the sun, behind the store
  for (const [tx, tz, c] of [[65.4, 4.9, '#6bb0ae'], [68.6, 5.3, '#e0664a'], [65.8, 7.4, '#e8a942']] as const) set('terrace', tx, tz, tx, 0.88, 0.6, { roof: c });
  set('cart', 93.2, 12, -0.4, 1, 0.8, { roof: '#7ab35c' });
  for (const [px, pz] of [[70.6, 3.9], [85.6, 4]]) set('topiary', px, pz, 0, 1, 0.35);
}
/** The corner between the yards behind the player's house, where Rusty works: a seat, flowers, and a tree for the shade. */
function corner(): void {
  add('citytree', 75.4, 21.3, 1, 0.85, { roof: LEAVES.spring[0] }, treeMat); wall(75.4, 21.3, 0.35);
  set('bench', 75.55, 23.4, -Math.PI / 2, 1, 0.5);
  set('flowerbed', 72.1, 24.95, 0, 0.8, 0.65, { roof: PETALS[1] });
}
/** What makes the old village one: a field of wheat behind its houses, hay, bees, and a cart that has seen many harvests. */
function village(): void {
  for (let z = -19.9; z < -16; z += 0.95) for (let x = -34; x < -25; x += 0.95) if (Math.hypot(x + 29.7, z + 18) > 1) add('crop_wheat2', x + span(-0.12, 0.12), z + span(-0.12, 0.12), span(0, 6), span(0.95, 1.2), undefined, cropMat);
  for (let x = -33.5; x < -25; x += 1.4) for (const z of [-19.4, -18, -16.6]) wall(x, z, 0.72);
  set('scarecrow', -29.7, -18, 0.2, 1.05, 0.25);
  for (const [n, x, z, r] of [['haybale', -26, -11.9, 0.3], ['haybale', -26.1, -13.2, 1.2], ['haybale', -19, -12.4, 0.2], ['haybale', -33.4, -14.2, 0.9], ['beehive', -33.2, -11.4, 0.2], ['beehive', -32.2, -12.2, -0.2], ['cart', -23.6, -17.4, 0.5]] as const) set(n, x, z, r, 1, 0.6, n === 'cart' ? { roof: '#e8a942' } : undefined);
}
/** A fountain with seats, topiaries and flower beds: the middle of both greens. */
function fountain({ x, z }: { x: number; z: number }): void {
  put('fountain', x, z); wall(x, z, 1.1);
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) { set('topiary', x + i * 1.7, z + j * 1.7, 0, 1, 0.35); if (i < 0 || j > 0) set('flowerbed', x + i * 3.5, z + j * 1.75, 0, 0.85, 0.7, { roof: PETALS[(i + 1) + (j + 1) / 2] }); }
    set('bench', x + i * 3.3, z, -i * Math.PI / 2, 1, 0.5);
  }
}
function greens(): void {
  // Daisy Green, over the rails from the player's street: swings, and a corner to sit and drink something, with the little railway around it all
  const { x, z } = GREEN;
  fountain(GREEN);
  for (const i of [-1, 1]) set('banner', x + i * 1.75, z - 3.85, 0, 0.92, 0.2, { roof: i < 0 ? '#e0664a' : '#4f8fc0' });
  put('playground', x - 8.7, z, 0, 1, paint); box(x - 10.2, z + 0.3, 0.6, 0.6); wall(x - 8.5, z, 0.15); wall(x - 6.1, z, 0.15);
  set('terrace', x + 5.35, z - 0.95, 0.6, 0.82, 0.6, { roof: '#e8a942' }); set('terrace', x + 5.25, z + 1.2, 2.2, 0.82, 0.6, { roof: '#e87f9a' });
  // Willow Green in the old town: trees around the fountain, a place in the shade and one in the sun
  fountain(OLD_GREEN);
  put('gazebo', -24.6, 29.2, 0.4); wall(-24.6, 29.2, 1.7);
  set('picnic', -8.4, 30.4, 0.3, 1.1, 0.7);
  for (const [kind, leaf, px, pz] of [['blossom', 'blossom', -20.6, 26.9], ['citytree', 'spring', -20, 31.7], ['citytree', 'spring', -28.4, 26.6], ['blossom', 'blossom', -28.2, 32.2], ['citytree', 'spring', -9.2, 26.8], ['blossom', 'blossom', -5.4, 28.2], ['poplar', 'spring', -4.7, 26.4], ['poplar', 'spring', -4.7, 32]] as const) { add(kind, px, pz, px, 0.95, { roof: pick(LEAVES[leaf]) }, treeMat); wall(px, pz, 0.4); }
}
/** Above the bay, where the last avenue ends: a wall like the one in the harbour, seats, and lamps in the evening. */
function promenade(): void {
  const from = QUAY.z - 1.9, n = 8;
  for (let i = 0; i < n; i++) put('quay', BAY.x0, from - 2 - i * 4, -Math.PI / 2, 1, paint, 0);
  box(PROMENADE + 0.25, from - n * 2, 0.2, n * 2 + 0.6);
  for (let i = 0; i < n; i++) if (i % 2) set('bench', 100, from - 2 - i * 4, Math.PI / 2, 1, 0.5); else set('flowerbed', 100, from - 2 - i * 4, Math.PI / 2, 0.8, 0.7, { roof: PETALS[i / 2] });
}
/** Lilies on a pond, `clear` of whatever leads over its middle, and reeds around it. */
function pond({ x, z, rx, rz }: Water, lilies: number, reeds: number, clear = 0): void {
  for (let i = 0; i < lilies; i++) { const a = i * 2.4, k = span(0.45, 0.86), lx = x + Math.cos(a) * rx * k; if (Math.abs(lx - x) >= clear) put('lily', lx, z + Math.sin(a) * rz * k, span(0, 6), span(0.8, 1.4), paint, -0.17); }
  scatter('reed', cropMat, Array.from({ length: reeds }, (_, i) => { const a = i * 1.17 + 0.3; return { x: x + Math.cos(a) * rx * 1.02, z: z + Math.sin(a) * rz * 1.02, s: span(0.8, 1.2) }; }));
}
/** Buttercup Row: the green around the duck pond, and the tulips behind the road. The houses are LOTS. */
function meadow(): void {
  pond(DUCK_POND, 5, 11);
  put('gazebo', -0.6, -42.2, 0.4); wall(-0.6, -42.2, 1.7);
  put('playground', 18.4, -42.4, 0, 1, paint); box(16.9, -42.1, 0.6, 0.6); wall(18.6, -42.4, 0.15); wall(21, -42.4, 0.15);
  set('picnic', 0.4, -39.2, 0.3, 1.1, 0.7);
  for (const [x, z, r] of [[5.4, -31.9, 0.35], [19.8, -20.6, -0.3], [1.9, -39.9, Math.PI / 2], [15.5, -37.4, -Math.PI / 2], [-14.6, -23, 0], [6, -23, 0]]) set('bench', x, z, r, 1, 0.5);
  for (const [x, z] of [[6.9, -30.1], [10.5, -30.1], [6.9, -44.6], [10.5, -44.6]]) set('topiary', x, z, 0, 1, 0.35);
  for (const [x, c] of [[-9.4, '#e8a942'], [-4.6, '#4f8fc0']] as const) set('banner', x, -23.1, 0, 0.95, 0.2, { roof: c });
  for (const [x, z, c] of [[0.8, -30.4, 0], [16.4, -30.3, 1]]) set('flowerbed', x, z, 0, 0.85, 0.7, { roof: PETALS[c] });
  // the tulips: a mill, a fence towards the road, bales and somebody to scare the birds
  windmill(38.4, -38.4, -0.2, 1.1);
  for (let x = 32.6; x < 43; x += 2) { add('picket', x, -34.9, 0, 1); if (Math.abs(x - 36.6) > 0.5) box(x, -34.9, 1, 0.08); }
  set('scarecrow', 41.6, -27.4, -0.2, 1.05, 0.25);
  for (const [n, x, z, r] of [['haybale', 33.4, -39.4, 0.4], ['haybale', 34.8, -40.4, 1.3], ['haybale', 32.4, -47, 0.8], ['haybale', 39.6, -46, 0.2], ['cart', 32, -37, 0.4], ['beehive', 42.4, -41, 0], ['beehive', 41.2, -41.6, 0.3]] as const) set(n, x, z, r, 1, 0.6, n === 'cart' ? { roof: '#e87f9a' } : undefined);
}
function park(): void {
  pond(PARK_POND, 18, 16, 1.6);
  for (const [lx, lz] of [[108, 27.8], [102.6, 30], [115.6, 22.9], [120.4, 22.6], [131.4, 26.6], [127.5, 28.4], [125, 34.2], [121, 38], [114.6, 38], [107.6, 37.6], [116.6, 41], [119.4, 41], [116.6, 45.4], [119.4, 45.4]]) set('stonelantern', lx, lz, 0, 1.15, 0.32);
  for (const [bx, bz, r] of [[112.6, 38, Math.PI], [122, 22.8, 0], [131.6, 29.4, -1.6]]) set('bench', bx, bz, r, 1, 0.5);
}
/** The farm's own market, see MARKET in farmland.ts. */
function farmMarket(): void {
  const { stall, seeds } = MARKET;
  put('stall', stall.x, stall.z, stall.r); box(stall.x, stall.z, 1.55, 0.62, stall.r);
  put('seedstand', seeds.x, seeds.z, seeds.r, 1, paint, 0, { roof: '#7fb069' }); box(seeds.x, seeds.z, 1.35, 0.6, seeds.r);
}
function gardens(): void {
  // a playground and a picnic lawn between the lanes
  put('playground', 3.2, 74.4, 0, 1, paint); box(1.7, 74.7, 0.6, 0.6); wall(3.4, 74.4, 0.15); wall(5.8, 74.4, 0.15);
  set('picnic', -2.6, 73.4, 0.3, 1.1, 0.7); set('picnic', 9, 64.4, -0.4, 1.1, 0.7);
  for (const [x, z, r] of [[9.8, 59, 0.4], [-10, 58.2, 0], [47.8, 64, -1.4], [-33.2, 70, 1.2]]) set('bench', x, z, r, 1, 0.5);
  for (let x = -37; x < 124; x += 2.6) if (railGap(x, southEnd(x) - 1.3) > 1.4) add('bush', x + span(-0.5, 0.5), southEnd(x) - 0.9 + span(-0.3, 0.3), x, span(0.9, 1.3), undefined, treeMat);
  for (const [n, x, z] of [['haybale', 47.6, 58.2], ['haybale', 48.4, 59.4]] as const) set(n, x, z, span(-0.4, 0.4), 1, 0.55);
}

/** Is there room for something of radius r that nobody planned? Plots, stations and balloon stops stay clear, also in front. */
function room(x: number, z: number, r: number, way = 0.9): boolean {
  // nor does anything hide the player's farm from us
  return isFree(x, z, r) && !onFarm(x, z, 3) && streetGap(x, z) > r && pathGap(x, z) > way + r && cycleGap(x, z) > r && riverDepth(x, z) < -1 - r
    && !STATIONS.some((s) => Math.abs(s.x - x) < 6 && z > s.z && z < s.z + 9)
    && !BALLOONS.some((b) => Math.abs(b.x - x) < 2.4 + r && z > b.z - 2.2 - r && z < b.z + 5)
    && !PLOTS.some((p) => Math.abs(p.x - x) < 2.9 + r && z > p.z - 3 - r && z < p.z + 4.4) && !HOUSES.some((h) => Math.abs(h.x - x) < 2.4 && z > h.z && z < h.z + 5);
}
/** `dice`: with another number the same trees stand elsewhere in it. */
interface Wood { dice: number; area: [number, number, number, number]; n: number; gap: number; kinds: [string, keyof typeof LEAVES | null][] }
const WOODS: Wood[] = [
  // Buttercup Row: along the way there, on its green, behind its houses, and the pine wood in the east
  { dice: 105223587, area: [-40, 21, -21.6, -16.8], n: 15, gap: 4, kinds: [['citytree', 'spring'], ['blossom', 'blossom'], ['appletree', null], ['poplar', 'spring']] },
  { dice: 1184397137, area: [-4, 21.4, -45, -29], n: 11, gap: 3.6, kinds: [['citytree', 'spring'], ['blossom', 'blossom'], ['citytree', 'spring']] },
  { dice: 199047705, area: [-41, 27, -60.4, -58.6], n: 13, gap: 4, kinds: [['tree0', null], ['citytree', 'spring'], ['poplar', 'spring']] },
  { dice: 2019392686, area: [-41.8, -39.8, -58, -13], n: 9, gap: 4.2, kinds: [['tree1', null], ['poplar', 'spring'], ['appletree', null]] },
  { dice: 1709612976, area: [28, 45, -60, -41], n: 24, gap: 3.4, kinds: [['pine', null], ['pine', null], ['tree1', null]] },
  { dice: 404845171, area: [27.6, 45, -17.6, -11], n: 10, gap: 3.6, kinds: [['pine', null], ['pine', null], ['tree0', null]] },
  // the city: beside the player's street, along the river, between the streets behind the town hall, and where the last one ends
  { dice: 795168432, area: [90.4, 96, 41, 50], n: 3, gap: 3, kinds: [['blossom', 'blossom'], ['citytree', 'spring']] },
  { dice: 259428986, area: [55, 57.8, -44, 50], n: 18, gap: 4.4, kinds: [['poplar', 'spring'], ['citytree', 'spring'], ['blossom', 'blossom']] },
  { dice: 61562870, area: [63, 94.4, -28.8, -24.4], n: 12, gap: 3.8, kinds: [['citytree', 'spring'], ['blossom', 'blossom'], ['poplar', 'spring']] },
  { dice: 1574061630, area: [55, 98, -44, -41.2], n: 13, gap: 3.6, kinds: [['citytree', 'spring'], ['tree0', null], ['poplar', 'spring']] },
  { dice: 1764697551, area: [98.5, 132, -2, 11], n: 8, gap: 4.4, kinds: [['poplar', 'spring'], ['citytree', 'spring']] },
  { dice: 564138312, area: [103, 131.6, 14, 25], n: 13, gap: 3.4, kinds: [['blossom', 'blossom']] },
  { dice: 927047464, area: [103, 131.6, 34, 51], n: 16, gap: 3.6, kinds: [['blossom', 'blossom'], ['blossom', 'blossom'], ['citytree', 'spring']] },
  { dice: 1996972612, area: [127, 132, 24, 36], n: 3, gap: 3.6, kinds: [['blossom', 'blossom']] },
  { dice: 142539105, area: [86, 131, 54, 81], n: 40, gap: 3.5, kinds: [['citytree', 'autumn'], ['citytree', 'autumn'], ['poplar', 'gold'], ['citytree', 'gold'], ['pine', null]] },
  { dice: 97799180, area: [-37, 46, 53, 60.5], n: 14, gap: 4.6, kinds: [['citytree', 'spring'], ['tree0', null], ['appletree', null]] },
  { dice: 941505550, area: [-37, 26, 68.6, 82], n: 14, gap: 4.4, kinds: [['citytree', 'spring'], ['tree1', null], ['blossom', 'blossom'], ['appletree', null]] },
  // left of Daisy Green, and behind it only what does not hide it from us
  { dice: 1174580302, area: [46, 55, 54, 72], n: 6, gap: 3.8, kinds: [['citytree', 'spring'], ['poplar', 'gold'], ['tree0', null]] },
  { dice: 1807614181, area: [101.5, 132, 51, 54.6], n: 6, gap: 3.8, kinds: [['citytree', 'gold'], ['citytree', 'autumn']] },
  { dice: 303300109, area: [135, 137, 14, 84], n: 13, gap: 4, kinds: [['pine', null], ['poplar', 'spring']] },
  { dice: 1866344885, area: [-42, -41, 40, 84], n: 7, gap: 4, kinds: [['pine', null], ['tree0', null]] },
];
function woods(): void {
  const stand: [number, number][] = [];
  const plant = (kind: string, leaf: keyof typeof LEAVES | null, x: number, z: number, s: number): void => {
    stand.push([x, z]);
    add(kind, x, z, span(0, 6.28), s, leaf ? { roof: pick(LEAVES[leaf]) } : undefined, treeMat);
    wall(x, z, 0.42 * s);
  };
  strewFrom(1845276938);
  // two rows along the boulevard
  for (let z = 5; z < 40; z += 6.4) for (const x of [93.8, 100.2]) if (room(x, z, 0.4)) plant('citytree', 'spring', x, z, 1.05);
  for (const { dice: from, area: [x0, x1, z0, z1], n, gap, kinds } of WOODS) for (let i = (strewFrom(from), 0), done = 0; i < n * 14 && done < n; i++) {
    const x = span(x0, x1), z = span(z0, z1);
    if (!room(x, z, 0.8) || stand.some(([a, b]) => Math.hypot(a - x, b - z) < gap)) continue;
    const [kind, leaf] = pick(kinds);
    plant(kind, leaf, x, z, span(0.95, 1.3));
    done++;
    if (leaf === 'autumn' || leaf === 'gold') add('maplepile', x + 0.2, z + 0.3, x, 1.3, { roof: pick(LEAVES.autumn) });
  }
  strewFrom(1829195355);
  // low green in between
  for (let i = 0, done = 0; i < 1100 && done < 130; i++) {
    const x = span(-40, 135), z = span(-60, 84);
    // not in the old town, and not between the shops
    if ((x < 44 && z < 39 && z > -16) || (Math.abs(x - PLAZA.x) < 18 && Math.abs(z - PLAZA.z) < 8) || !room(x, z, 0.5) || stand.some(([a, b]) => Math.hypot(a - x, b - z) < 1.9)) continue;
    const s = span(0.85, 1.25);
    if (done % 5 === 4) set(done % 2 ? 'mossrock0' : 'mossrock1', x, z, span(0, 6), s * 0.9, 0.5 * s); else { add(done % 3 ? 'bush' : 'flowerbush', x, z, span(0, 6), s, undefined, treeMat); wall(x, z, 0.5 * s); }
    stand.push([x, z]);
    done++;
  }
}
/** Is this where the player may build? A special building can be wider than a house. */
const onPlot = (x: number, z: number): boolean => PLOTS.some((p) => { const [w, d] = p.mark ? SIZE[p.mark] : [2.3, 2.1]; return Math.abs(p.x - x) < w + 0.3 && Math.abs(p.z - z) < d + 0.3; });
/** Lamps along streets and lanes, left and right in turn. */
function lamps(): void {
  const cycled = Object.keys(CYCLES).flatMap((id) => LANES_BY_ID.get(id)!.pts);
  const line = (pts: [number, number][], off: number, every: number, name: string, s = 1): void => {
    let side = 1, left = every * 0.4;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
      for (; left < L; left += every) {
        const x = ax + dx * left - dz * off * side, z = az + dz * left + dx * off * side;
        side = -side;
        if (streetGap(x, z) > 0.1 && pathGap(x, z) > 0.7 && isFree(x, z, 0.3) && !onFarm(x, z, 1.6) && !cycled.some(([a, b]) => Math.hypot(a - x, b - z) < 1) && !onPlot(x, z)) set(name, x, z, 0, s, 0.2);
      }
      left -= L;
    }
  };
  // in the old village they are the small wooden ones
  for (const { pts, w } of [...STREETS, ...TOWN_STREETS]) if (w > 2) line(pts, w / 2 + 0.36, 7.5, w < 3.3 && pts[0][0] < 42 && pts[0][1] > -20 ? 'lantern' : 'streetlamp');
  for (const pts of LANES) if (pts.length > 2 && (pts[0][1] > 48 || pts[0][1] < -20)) line(pts, 1.25, 11, 'lantern');
}

export function buildCity(): void {
  crossings();
  banks();
  harbour();
  railway();
  markings();
  houses();
  greens();
  village();
  meadow();
  plaza();
  corner();
  promenade();
  park();
  gardens();
  woods();
  lamps();
  // the player's farm: what is always there
  strewFrom(733100929);
  furnish(FARM_THINGS, 0, 0, true);
  farmMarket();
  pond(FARM_POND, 6, 13);
  // what lies low is lost in the grass long before a house is lost in the haze
  for (const { name, mat, dye, list } of many.values()) { const low = LOW.includes(name) || name.startsWith('crop_'); scatter(name, mat, list, !low, dye, low ? 48 : HAZE); }
  many.clear();
}

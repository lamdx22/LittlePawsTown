// The valley as a plan, painted once from the numbers in core/map.ts and core/citymap.ts: what the little map in the corner shows.
// Drawn, not photographed: a photograph has to put the whole valley on screen at once, and that is too much for a phone.
import * as THREE from 'three';
import { BRIDGES, BROOK, DISTRICTS, HILL, HOUSES, LANES, PLAZA, RIVER, SIZE, STATIONS, STREETS } from '../../core/citymap';
import { HUB } from '../../core/hub';
import { RAILWAYS } from '../../core/lines';
import { BOUNDS, ISLE, LAKE, LOTS, PATHS, ROWS_OF_FLOWERS, TOWN_HOUSES, TOWN_STREETS, WATERS } from '../../core/map';
import { hush } from '../../core/palette';
import { ROAD_LINES } from '../../core/roads';
import { scene, shoreAt } from '../../core/world';
import { EARTH, houseOf } from '../../core/yards';
import { mapHouses } from '../../town/slots';

/** Pixels to a metre, and how much of the country around the valley is on it. */
export const SHARP = 4;
const AROUND = 40;
const X0 = BOUNDS.x0 - AROUND, Z0 = BOUNDS.z0 - AROUND;
const W = BOUNDS.x1 + AROUND - X0, D = BOUNDS.z1 + AROUND - Z0;
/** Where (x, z) lies on the plan, in pixels. */
export const onPlan = (x: number, z: number): [number, number] => [(x - X0) * SHARP, (z - Z0) * SHARP];

const C = { grass: '#a9d572', wood: '#94c765', autumn: '#ecb968', sand: '#f3e4b4', water: '#6fc3d6', path: '#ecdcb0', kerb: '#fbf2dc', road: '#9d98a8', rail: '#a9825f', earth: '#b78b5c', roof: '#d98b5a' };
/** The colours of the flowers, as in DRIFTS. */
const FLOWERS = ['#ffffff', '#ffd84f', '#ff9ebb', '#b79bf0', '#ff9a6e', '#8fb8ff'];
/** Trees by the name of their model: the colour, and how wide they are in metres. */
const TREES: Record<string, [string, number]> = { tree0: ['#6fae4c', 1.7], tree1: ['#79b84f', 1.7], citytree: ['#7fbf52', 1.6], appletree: ['#78b64c', 1.6], blossom: ['#ffa9c6', 1.7], poplar: ['#6ea94e', 1], cypress: ['#5d9a58', 0.9], pine: ['#3f8a63', 1.3] };
/** The buildings that are in no list, the clock tower, the store and the kitchen: x, z, half the width and the depth, colour. */
const OTHERS: [number, number, number, number, string][] = [[0.4, -12.2, 2.7, 2.4, '#7e5bb0'], [HUB.store.x, HUB.store.z, 2.5, 2.1, '#c65246'], [HUB.kitchen.x, HUB.kitchen.z, 2.1, 1.9, '#d9743e']];

/** Paint it (again) on `canvas`. */
export function paintPlan(canvas: HTMLCanvasElement): void {
  canvas.width = W * SHARP; canvas.height = D * SHARP;
  const c = canvas.getContext('2d')!;
  c.setTransform(SHARP, 0, 0, SHARP, -X0 * SHARP, -Z0 * SHARP);
  c.lineCap = c.lineJoin = 'round';
  const line = (pts: readonly (readonly [number, number])[], w: number, colour: string): void => {
    c.strokeStyle = colour; c.lineWidth = w;
    c.beginPath(); pts.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
    if (pts.length === 1) c.lineTo(pts[0][0] + 0.01, pts[0][1]);
    c.stroke();
  };
  const oval = (x: number, z: number, rx: number, rz: number, colour: string): void => { c.fillStyle = colour; c.beginPath(); c.ellipse(x, z, rx, rz, 0, 0, 7); c.fill(); };

  c.fillStyle = C.grass; c.fillRect(X0, Z0, W, D);
  // the hills all around, and autumn on Maple Hill
  for (const [colour, w] of [['#9fce6c', 1.86], [C.wood, 1.68]] as const) { c.strokeStyle = colour; c.lineWidth = AROUND * w; c.strokeRect(X0, Z0, W, D); }
  oval(HILL.x, HILL.z, HILL.rx + 2, HILL.rz + 1, C.autumn);

  // the water, with sand around it
  const coast: [number, number][] = [], river: [number, number][] = [], brook: [number, number][] = [];
  for (let x = X0; x <= X0 + W; x += 2) coast.push([x, Math.max(Z0 - 9, shoreAt(x))]);
  for (let z = Z0 - 5; z <= RIVER.joins; z += 2) river.push([RIVER.x(z), z]);
  for (let x = X0 - 5; x <= BROOK.joins; x += 2) brook.push([x, BROOK.z(x)]);
  line(coast, 3, C.sand);
  for (const p of [river, brook]) line(p, RIVER.half * 2 + 2.4, C.sand);
  for (const w of WATERS) oval(w.x, w.z, w.rx + 1.1, w.rz + 1.1, C.sand);
  c.fillStyle = C.water; c.beginPath(); c.moveTo(X0, Z0 - 10); for (const [x, z] of coast) c.lineTo(x, z); c.lineTo(X0 + W, Z0 - 10); c.fill();
  for (const p of [river, brook]) line(p, RIVER.half * 2, C.water);
  for (const w of WATERS) oval(w.x, w.z, w.rx, w.rz, C.water);
  oval(LAKE.x, LAKE.z, LAKE.rx * ISLE, LAKE.rz * ISLE, C.grass);

  // gardens and fields, then the ways through them
  for (const p of EARTH) { c.fillStyle = C.earth; c.fillRect(p.x - p.hx, p.z - p.hz, p.hx * 2, p.hz * 2); }
  for (const [x0, x1, z, colour] of ROWS_OF_FLOWERS) line([[x0, z], [x1, z]], 1, FLOWERS[colour]);
  for (const p of [...PATHS, ...LANES]) line(p, 1.7, C.path);
  for (const { pts, w } of [...STREETS, ...TOWN_STREETS]) line(pts, w, C.kerb);
  for (const { pts, w } of ROAD_LINES) line(pts, w + 1.8, C.kerb);
  for (const { pts, w } of ROAD_LINES) line(pts, w, C.road);
  oval(PLAZA.x, PLAZA.z, PLAZA.r, PLAZA.r, C.kerb); oval(PLAZA.x, PLAZA.z, 2.6, 2.6, C.water);
  for (const b of BRIDGES) { const s = Math.sin(b.rot) * b.len * 0.42, k = Math.cos(b.rot) * b.len * 0.42; c.lineCap = 'butt'; line([[b.x - k, b.z + s], [b.x + k, b.z - s]], b.w, b.model === 'bridge' ? C.path : '#e2604c'); c.lineCap = 'round'; }
  for (const t of RAILWAYS) { line(t.line, 1.5 * t.size, C.sand); c.setLineDash([0.5, 1.1]); c.lineCap = 'butt'; line(t.line, 1.9 * t.size, C.rail); c.setLineDash([]); c.lineCap = 'round'; }

  // every tree that stands out there
  const at = new THREE.Matrix4();
  scene.traverse((o) => {
    if (!(o instanceof THREE.InstancedMesh) || !TREES[o.name]) return;
    const [colour, r] = TREES[o.name];
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, at);
      const x = at.elements[12], z = at.elements[14];
      oval(x + 0.35, z + 0.45, r, r, '#3d6b3a40');
      oval(x, z, r, r, Math.hypot((x - HILL.x) / (HILL.rx + 2), (z - HILL.z) / (HILL.rz + 1)) < 1 && o.name !== 'pine' ? '#e27a42' : colour);
    }
  });

  // roofs: lit above the ridge, darker below it
  const house = (x: number, z: number, hw: number, hd: number, colour: string): void => {
    c.fillStyle = '#3b2a2438'; c.fillRect(x - hw + 0.5, z - hd + 0.7, hw * 2, hd * 2);
    c.fillStyle = hush(colour); c.fillRect(x - hw, z - hd, hw * 2, hd * 2);
    c.fillStyle = '#ffffff30'; c.fillRect(x - hw, z - hd, hw * 2, hd * 0.9);
  };
  const model = (m: string, x: number, z: number, colour: string): void => house(x, z, SIZE[m][0], SIZE[m][1], colour);
  for (const s of STATIONS) { const turned = Math.abs(Math.sin(s.rot)) > 0.5; house(s.x, s.z, turned ? 1.1 : 3.4, turned ? 3.4 : 1.1, DISTRICTS[s.district].roofs[0]); }
  for (const h of HOUSES) { const { roofs } = DISTRICTS[h.d]; model(h.m, h.x, h.z, roofs[h.roof % roofs.length]); }
  for (const h of TOWN_HOUSES) model(h.m, h.x, h.z, h.roof);
  for (const l of LOTS) { const h = houseOf(l); model(l.m, h.x, h.z, l.roof || '#2f8f97'); }
  for (const h of OTHERS) house(...h);
  for (const h of mapHouses.all().flatMap((f) => f())) if (h.size) house(h.x, h.z, ...h.size, h.roof); else model(h.m, h.x, h.z, h.roof);
}

// The land and the old town: ground, water, where everything stands, what blocks the way, and the light of the day.
// How the land lies is in map.ts and citymap.ts; the city across the rivers is built by city.ts.
import * as THREE from 'three';
import { cropMat, glowMat, grassMat, houseMat, make, model, paint, paintOf, paneMat, treeMat } from './assets';
import type { Dye } from './assets';
import { BALLOONS, BAY, BRIDGES, BROOK, CITY_DRIFTS, COAST, HILL, LANES, PLAZA, RIVER, SIZE, riverDepth } from './citymap';
import type { Bridge } from './citymap';
import { HUB, POT, STORE_STEP, STOVE_STEP, by } from './hub';
import type { Stand } from './hub';
import { RAILWAYS, REACH, TABLE, pathGap, railGap, roadGap, streetGap } from './lines';
import { BOUNDS, BUSHES, DRIFTS, GREEN, GROUND, HOME_LOT, ISLE, LAKE, OLD_GREEN, OLD_TOWN, PATHS, PLACES, PROMENADE, ROCKS, ROSES, ROWS_OF_FLOWERS, SQUARE, TOWN_HOUSES, TREES, WATERS, northEnd, southEnd } from './map';
import type { Water } from './map';
import { onTongue, tr } from './words';
import { SITES } from './farmland';
import { LAMPLIGHT, WARM, bulb, dark, halos, lampUniforms, lit } from './lamplight';
import { EARTH, PATCHES, houseOf, mailboxOf } from './yards';

/** The player's house, between Market Square and a street of its kind; its garden lies between the door and the gate. */
export const HOME = houseOf(HOME_LOT);
/** In front of its door, and the mailbox beside the gate. */
export const DOORSTEP = new THREE.Vector3(HOME_LOT.x, 0, HOME.z + 2.85);
export const MAILBOX = new THREE.Vector3(mailboxOf(HOME_LOT).x, 0, mailboxOf(HOME_LOT).z);
export const STALL = HUB.stall;
export const SHOP_SPOT = new THREE.Vector3(STORE_STEP[0], 0, STORE_STEP[1]);
export const STOVE = new THREE.Vector3(STOVE_STEP[0], 0, STOVE_STEP[1]);
export const DOCK = { x: 13.6, z0: 2.9, z1: 6.75, w: 0.72 };
export const FISH_SPOT = new THREE.Vector3(13.6, 0, 6.3);
/** The game begins in the yard, beside the first garden bed: the house behind, the gate and the street in front. */
export const SPAWN = new THREE.Vector3(HOME_LOT.x - 2.8, 0, HOME_LOT.front - 1.75);

type Block = { x: number; z: number; r: number } | { x: number; z: number; hx: number; hz: number; a: number };
/** What never moves, by squares of 4 m, so that a walker looks only at what is near. */
const TILE = 4;
const blocks = new Map<number, Block[]>();
const square = (x: number, z: number): number => Math.floor(x / TILE) * 1000 + Math.floor(z / TILE);
function block(b: Block): void {
  const r = ('r' in b ? b.r : Math.hypot(b.hx, b.hz)) + 1.6;
  for (let i = Math.floor((b.x - r) / TILE); i <= Math.floor((b.x + r) / TILE); i++) for (let j = Math.floor((b.z - r) / TILE); j <= Math.floor((b.z + r) / TILE); j++) {
    const k = i * 1000 + j;
    (blocks.get(k) ?? blocks.set(k, []).get(k)!).push(b);
  }
}
/** What modules put in the way, by module. Change it with `setObstacles` in path.ts, which also finds the ways again. */
export interface Circle { x: number; z: number; r: number }
export const obstacles = new Map<string, Circle[]>();

export const scene = new THREE.Scene();
export const hemi = new THREE.HemisphereLight('#d2e8ff', '#d9cba0', 2.0);
export const sun = new THREE.DirectionalLight('#fff0cf', 3.0);

let seed = 11;
/** From here on the dice fall as they always do after this number. Whatever is strewn over the town throws its own, or a new thing in one garden would move the trees of all the others. */
export const strewFrom = (n: number): void => { seed = n; };
const rand = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** How sunny the meadow is here, 0 (cool, deep green) to 1 (warm, yellow green); ground and grass share it. */
const warmth = (x: number, z: number): number => {
  const v = Math.sin(x * 0.21 + 1.3 * Math.sin(z * 0.17)) + Math.sin(z * 0.27 - x * 0.09 + 2) + 0.6 * Math.sin(x * 0.52 + z * 0.41);
  return Math.min(1, Math.max(0, 0.55 + v * 0.26));
};
export const span = (a: number, b: number): number => a + rand() * (b - a);
/** Autumn never ends on Maple Hill: 1 on the hill, 0 away from it. */
const autumn = (x: number, z: number): number => 1 - smooth(0.62, 1.12, Math.hypot((x - HILL.x) / (HILL.rx + 6), (z - HILL.z) / (HILL.rz + 3)));
const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far out from the middle of a pond, 1 being its edge. */
const reach = (w: Water, x: number, z: number): number => {
  const a = Math.atan2((z - w.z) / w.rz, (x - w.x) / w.rx);
  return Math.hypot((x - w.x) / w.rx, (z - w.z) / w.rz) / (1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5));
};
/** The same for whichever water is nearest. */
const pondDist = (x: number, z: number): number => Math.min(...WATERS.map((w) => reach(w, x, z)));

/** The z at which the open sea begins; and how many metres a point lies in the harbour bay, whose walls are straight. */
const openShore = (x: number): number => COAST.west + (COAST.east - COAST.west) * smooth(COAST.x0, COAST.x1, x) - 1.6 * Math.sin(x * 0.17);
const inBay = (x: number, z: number): number => Math.min(x - BAY.x0, BAY.x1 - x, BAY.z - z);
/** The z at which one comes to the sea, walking north. */
export const shoreAt = (x: number): number => (x > BAY.x0 && x < BAY.x1 ? BAY.z : openShore(x));
/** Maple Hill, the one hill that one can walk on. */
const hill = (x: number, z: number): number => HILL.h * (1 - smooth(0.3, 1, Math.hypot((x - HILL.x) / HILL.rx, (z - HILL.z) / HILL.rz)));

export function height(x: number, z: number): number {
  // the country around rises into hills; in the north they hide the sea from whoever lives there
  const river = riverDepth(x, z), beyond = northEnd(x) - z;
  const out = Math.max(smooth(45, 68, -x), smooth(140, 163, x), smooth(3.5, 21.5, z - southEnd(x)), x < PROMENADE ? smooth(3, 17, beyond) : x > BAY.x1 ? 0.8 * smooth(5, 24, beyond) : 0);
  let h = hill(x, z) + out * (1 - smooth(-16, -1, river)) * (4.5 + 2.2 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) + 1.4 * Math.sin(x * 0.27 + z * 0.2));
  // a beach towards the open sea, a wall towards the bay
  const shore = Math.max(smooth(-3.2, 4.8, openShore(x) - z), smooth(-0.3, 1.6, inBay(x, z)));
  h = h * (1 - shore) - 2.6 * shore;
  h -= 1.9 * smooth(-0.45, 1.15, river) * (1 - shore);
  h -= 1.3 * (1 - smooth(0.8, 1.12, pondDist(x, z)));
  h += 1.75 * (1 - smooth(ISLE * 0.45, ISLE * 1.3, reach(LAKE, x, z)));
  return h;
}

/** Floors one can step onto, round ones and straight ones. */
type Deck = { x: number; z: number; h: number } & ({ r: number } | { hx: number; hz: number });
const decks: Deck[] = [];
export function deck(d: Deck): void { decks.push(d); }
const onDeck = (d: Deck, x: number, z: number): boolean => ('r' in d ? (d.x - x) ** 2 + (d.z - z) ** 2 < d.r * d.r : Math.abs(d.x - x) < d.hx && Math.abs(d.z - z) < d.hz);
/** The bridge under (x, z), and how far from its middle along it. */
function bridgeAt(x: number, z: number): { b: Bridge; along: number } | null {
  for (const b of BRIDGES) {
    const dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx) > 7 || Math.abs(dz) > 7) continue;
    const c = Math.cos(b.rot), s = Math.sin(b.rot), along = dx * c - dz * s;
    if (Math.abs(along) < b.len / 2 && Math.abs(dx * s + dz * c) < b.w / 2) return { b, along };
  }
  return null;
}
/** Ground under someone's feet: the dock, the bridges and the summer houses are higher. */
export function floor(x: number, z: number): number {
  for (const d of decks) if (onDeck(d, x, z)) return d.h;
  const on = bridgeAt(x, z);
  if (on) return 0.04 + on.b.rise * (1 - ((2 * on.along) / on.b.len) ** 2);
  return Math.abs(x - DOCK.x) < DOCK.w + 0.15 && z > DOCK.z0 && z < DOCK.z1 + 0.4 ? 0.34 : hill(x, z);
}

export function onLand(x: number, z: number): boolean {
  if (x < BOUNDS.x0 || x > BOUNDS.x1 || z < northEnd(x) || z > southEnd(x)) return false;
  return pondDist(x, z) > 1.06 && riverDepth(x, z) < -0.4;
}

/** Push a walker of radius `r` out of whatever it stands in. */
export function collide(p: THREE.Vector3, r: number): void {
  for (let pass = 0; pass < 2; pass++) {
    for (const list of [blocks.get(square(p.x, p.z)) ?? [], ...obstacles.values()]) {
      for (const b of list) {
        const dx = p.x - b.x, dz = p.z - b.z;
        if (dx > 5 || dx < -5 || dz > 5 || dz < -5) continue;
        if ('r' in b) {
          const d = Math.hypot(dx, dz), m = b.r + r;
          if (d < m) { const k = d > 1e-4 ? m / d : 1; p.x = b.x + (d > 1e-4 ? dx * k : m); p.z = b.z + dz * k; }
        } else {
          const c = Math.cos(b.a), s = Math.sin(b.a);
          const lx = dx * c - dz * s, lz = dx * s + dz * c;
          const ox = b.hx + r - Math.abs(lx), oz = b.hz + r - Math.abs(lz);
          if (ox > 0 && oz > 0) {
            let nx = lx, nz = lz;
            if (ox < oz) nx = Math.sign(lx || 1) * (b.hx + r); else nz = Math.sign(lz || 1) * (b.hz + r);
            p.x = b.x + nx * c + nz * s;
            p.z = b.z - nx * s + nz * c;
          }
        }
      }
    }
    // the water, except along the dock and on the bridges
    const onDock = Math.abs(p.x - DOCK.x) < DOCK.w + 0.12 && p.z > DOCK.z0 - 0.4;
    if (onDock && pondDist(p.x, p.z) < 1.1) {
      p.x = Math.min(DOCK.x + DOCK.w - 0.2, Math.max(DOCK.x - DOCK.w + 0.2, p.x));
      p.z = Math.min(DOCK.z1 - 0.2, p.z);
    } else if (!bridgeAt(p.x, p.z)) {
      const wet = riverDepth(p.x, p.z) + r + 0.1;
      if (wet > 0) {
        const e = 0.05, gx = (riverDepth(p.x + e, p.z) - riverDepth(p.x - e, p.z)) / (2 * e), gz = (riverDepth(p.x, p.z + e) - riverDepth(p.x, p.z - e)) / (2 * e), l = Math.hypot(gx, gz) || 1;
        p.x -= (gx / l) * wet; p.z -= (gz / l) * wet;
      }
      for (const w of WATERS) {
        const d = reach(w, p.x, p.z);
        if (d < 1.08) { const k = 1.08 / Math.max(d, 0.05); p.x = w.x + (p.x - w.x) * k; p.z = w.z + (p.z - w.z) * k; }
      }
    }
    p.x = Math.min(BOUNDS.x1, Math.max(BOUNDS.x0, p.x));
    // on the promenade the land ends to the right, everywhere else ahead
    if (p.z < northEnd(p.x) && p.x < PROMENADE + 0.6 && p.z > northEnd(PROMENADE - 1)) p.x = PROMENADE - 0.01;
    p.z = Math.min(southEnd(p.x), Math.max(northEnd(p.x), p.z));
  }
}

/** What drives about, by module: it pushes the player aside, but the way-finding does not know it. */
export const moving = new Map<string, Circle[]>();
export function dodge(p: THREE.Vector3, r: number): void {
  let hit = false;
  for (const list of moving.values()) for (const b of list) {
    const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), m = b.r + r;
    if (d < m && d > 1e-4) { p.x = b.x + (dx * m) / d; p.z = b.z + (dz * m) / d; hit = true; }
  }
  if (hit) collide(p, r);
}

/** Where something will be built one day. */
const sites = Object.values(SITES);
/** Is a circle free of buildings, water, garden beds, bridges, rails and what modules put there, or will? */
export function isFree(x: number, z: number, r: number): boolean {
  if (!onLand(x, z) || (Math.abs(x - DOCK.x) < 1.4 && z > 1.4)) return false;
  if (PATCHES.some((p) => Math.abs(x - p.x) < p.hx + r && Math.abs(z - p.z) < p.hz + r)) return false;
  if (sites.some((s) => Math.abs(x - s.x) < s.hw + r && Math.abs(z - s.z) < s.hd + r)) return false;
  if (railGap(x, z) < 1.1 + r || bridgeAt(x, z)) return false;
  const p = new THREE.Vector3(x, 0, z);
  collide(p, r * 0.9);
  return Math.hypot(p.x - x, p.z - z) < 0.02;
}

// ───────────────────────── ground ─────────────────────────
const { w: GW, d: GD, x: GX, z: GZ } = GROUND;

function groundTexture(): THREE.Texture {
  const W = 3328, H = Math.round((W * GD) / GW);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!;
  const X = (x: number): number => ((x - GX) / GW + 0.5) * W;
  const Y = (z: number): number => ((z - GZ) / GD + 0.5) * H;
  const U = W / GW;
  const blob = (x: number, z: number, r: number, col: string, a: number): void => {
    c.globalAlpha = a; c.fillStyle = col;
    c.beginPath(); c.ellipse(X(x), Y(z), r * U, r * U * span(0.55, 0.9), rand() * 3, 0, 7); c.fill();
  };
  // the meadow: wide warm and cool patches, then brush strokes over them
  const small = document.createElement('canvas');
  small.width = GW; small.height = GD;
  const sc = small.getContext('2d')!, img = sc.createImageData(GW, GD);
  const cool = [124, 162, 78], warm = [176, 189, 80], fall = [224, 188, 98];
  for (let i = 0; i < GW * GD; i++) {
    const x = (i % GW) - GW / 2 + GX, z = Math.floor(i / GW) - GD / 2 + GZ, t = warmth(x, z), a = 0.55 * autumn(x, z);
    for (let k = 0; k < 3; k++) img.data[i * 4 + k] = (cool[k] + (warm[k] - cool[k]) * t) * (1 - a) + fall[k] * a;
    img.data[i * 4 + 3] = 255;
  }
  sc.putImageData(img, 0, 0);
  c.imageSmoothingQuality = 'high';
  c.drawImage(small, 0, 0, W, H);
  const greens = ['#b9cb62', '#88ac54', '#cbd673', '#7ca359', '#a0bb58', '#b2c75c'];
  const golds = ['#e8b04a', '#d9903f', '#e6c45c', '#c9763a'];
  for (let i = 0; i < 14400; i++) {
    const x = span(GX - GW / 2, GX + GW / 2), z = span(GZ - GD / 2, GZ + GD / 2);
    blob(x, z, span(0.25, 1.5), rand() < 0.7 * autumn(x, z) ? golds[(rand() * 4) | 0] : greens[(rand() * 6) | 0], 0.14);
  }
  // far wheat fields, as strips
  for (const [x, z, w, d, a] of [[-58, 6, 14, 11, -0.2], [-55, 28, 13, 9, 0.25], [-58, 66, 14, 10, 0.1], [153, 8, 14, 11, 0.2], [156, 34, 13, 10, -0.2], [154, 64, 15, 10, 0.12], [-58, -34, 14, 11, 0.15], [-22, -75, 15, 8, -0.1], [14, -77, 14, 8, 0.12], [76, -60, 14, 8, -0.15]]) {
    c.save(); c.translate(X(x), Y(z)); c.rotate(a);
    for (let i = 0; i < 12; i++) {
      c.globalAlpha = 0.85; c.fillStyle = i % 2 ? '#f2cb62' : '#e3b44e';
      c.fillRect((-w / 2 + (i * w) / 12) * U, (-d / 2) * U, (w / 12) * U + 1, d * U);
    }
    c.restore();
  }
  const stroke = (pts: [number, number][], w: number, cols: string[], a: number, j: number): void => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.16);
      for (let k = 0; k < n; k++) {
        const t = k / n;
        blob(x0 + (x1 - x0) * t + span(-j, j), z0 + (z1 - z0) * t + span(-j, j), w * span(0.75, 1.05), cols[(rand() * cols.length) | 0], a);
      }
    }
  };
  // paths: a grassy rim, then trodden earth; the stones on it are models
  const earth = ['#dcc28c', '#d2b57e', '#e6d09f'];
  for (const p of [...PATHS, ...LANES]) stroke(p, 1.02, ['#7db24a', '#8bbb4e'], 0.22, 0.2);
  for (const p of [...PATHS, ...LANES]) stroke(p, 0.7, earth, 0.5, 0.12);
  // gravel under the rails
  for (const { line, size } of RAILWAYS) for (const [x, z] of line) for (let k = 0; k < 17; k++) blob(x + span(-size, size), z + span(-size, size), span(0.18, 0.5) * size, ['#c9b48e', '#b9a27c', '#d8c6a2', '#a8987c'][(rand() * 4) | 0], 0.6);
  // tilled earth of the gardens
  for (const p of EARTH) for (let i = 0; i < 27 * p.hx * p.hz; i++) blob(p.x + span(-p.hx, p.hx), p.z + span(-p.hz, p.hz), span(0.3, 0.62), ['#bd8d5b', '#b08253', '#c99a67'][(rand() * 3) | 0], 0.5);
  // flowers in a field stand in rows of dark earth
  for (const [x0, x1, z] of ROWS_OF_FLOWERS) for (let x = x0 - 0.3; x < x1 + 0.3; x += 0.2) blob(x, z + span(-0.08, 0.08), span(0.28, 0.42), ['#b98f5e', '#a98052', '#c39c69'][(rand() * 3) | 0], 0.5);
  // shores
  for (const w of WATERS) for (let i = 0; i < 80 * (w.rx + w.rz); i++) {
    const a = rand() * 6.3, k = span(0.8, 1.09);
    blob(w.x + Math.cos(a) * w.rx * k, w.z + Math.sin(a) * w.rz * k, span(0.25, 0.6), ['#f0dba8', '#e6ce98', '#d6c98a'][(rand() * 3) | 0], 0.5);
  }
  const sand = (x: number, z: number, r: number): void => blob(x, z, r, ['#f6e4b2', '#eed8a0'][(rand() * 2) | 0], 0.6);
  for (let i = 0; i < 2600; i++) { const x = span(GX - GW / 2, GX + GW / 2); sand(x, span(GZ - GD / 2, shoreAt(x) + 1.8), span(0.5, 1.6)); }
  // the beds of the rivers
  for (let i = 0; i < 2200; i++) {
    const z = span(COAST.west, RIVER.joins), x = span(GX - GW / 2, BROOK.joins);
    sand(RIVER.x(z) + span(-RIVER.half, RIVER.half), z, span(0.3, 0.8));
    sand(x, BROOK.z(x) + span(-BROOK.half, BROOK.half), span(0.3, 0.8));
  }
  // petals that fell in Blossom Park, leaves that fell on Maple Hill
  for (let i = 0; i < 1500; i++) blob(span(101, 133), span(14, 48), span(0.07, 0.16), ['#ffd3e0', '#ffb8cc', '#fff0f4'][(rand() * 3) | 0], 0.85);
  for (let i = 0; i < 1500; i++) { const x = span(76, 134), z = span(50, 86); if (rand() < autumn(x, z)) blob(x, z, span(0.07, 0.17), ['#d9573a', '#f0a03c', '#c8452f'][(rand() * 3) | 0], 0.85); }
  c.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Painted blades of grass as a tile: middle grey leaves the ground as it is, lighter and darker strokes play around it. */
function grassStrokes(): THREE.Texture {
  const N = 512, cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const c = cv.getContext('2d')!;
  c.fillStyle = 'rgb(128,128,128)'; c.fillRect(0, 0, N, N);
  c.lineCap = 'round';
  const tones = ['146,140,112', '110,118,132', '156,148,108', '100,112,130', '138,136,124'];
  for (let i = 0; i < 4200; i++) {
    const x = rand() * N, y = rand() * N, h = span(14, 38), lean = span(-9, 9);
    c.strokeStyle = `rgba(${tones[(rand() * 5) | 0]},${span(0.3, 0.75)})`;
    c.lineWidth = span(1.4, 3.6);
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
      if (x + ox < -20 || x + ox > N + 20 || y + oy < -5 || y + oy > N + 45) continue;
      c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + lean * 0.2, y + oy - h * 0.6, x + ox + lean, y + oy - h); c.stroke();
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Rounded paving stones as a tile, 2.6 m wide. */
function cobbles(): THREE.Texture {
  const N = 512, rows = 8, cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const c = cv.getContext('2d')!, h = N / rows;
  // all of them nearly alike: a floor one looks over, not at
  c.fillStyle = '#cdb793'; c.fillRect(0, 0, N, N);
  const tones = ['#e8d8b8', '#e3d1af', '#dfcca9', '#ebdec3', '#e5d0b2', '#dfd1b6', '#e7d5b5'];
  for (let r = 0; r < rows; r++) {
    // widths that add up to one tile, so the row runs on without a seam
    const cut = Array.from({ length: 6 }, () => span(0.8, 1.25)), all = cut.reduce((a, b) => a + b);
    let x = (r % 2) * 40 + span(0, 14);
    for (const w0 of cut) {
      const w = (w0 / all) * N, tone = tones[(rand() * 7) | 0], y = r * h;
      for (const ox of [0, -N]) {
        c.fillStyle = '#00000012'; c.beginPath(); c.roundRect(x + ox + 3, y + 6, w - 6, h - 6, 15); c.fill();
        c.fillStyle = tone; c.beginPath(); c.roundRect(x + ox + 3, y + 3, w - 6, h - 7, 15); c.fill();
        c.fillStyle = '#ffffff1e'; c.beginPath(); c.roundRect(x + ox + 10, y + 8, w * 0.55, h * 0.24, 8); c.fill();
      }
      x += w;
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** Metres to the kerb, and to the edge of the part where vehicles drive, as a picture: the streets of the whole city join in it by themselves. */
function streetMap(): THREE.Texture {
  const px = new Uint8Array(streetGap.data.length * 2), tone = (d: number): number => Math.round(255 * Math.min(1, Math.max(0, 0.5 - d / REACH)));
  for (let i = 0; i < streetGap.data.length; i++) { px[i * 2] = tone(streetGap.data[i]); px[i * 2 + 1] = tone(roadGap.data[i]); }
  const t = new THREE.DataTexture(px, streetGap.w, streetGap.h, THREE.RGFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

/** Round squares, where the stones lie in rings: as shader code. */
const ROUNDS = [PLAZA, SQUARE, GREEN, OLD_GREEN].map(({ x, z, r }) => ({ at: `vec2(${x.toFixed(2)}, ${z.toFixed(2)})`, r: (r - 0.24).toFixed(2) }));

function ground(): void {
  const g = new THREE.PlaneGeometry(GW, GD, GW, GD);
  g.rotateX(-Math.PI / 2);
  g.translate(GX, 0, GZ);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ map: groundTexture() });
  const more = { strokes: { value: grassStrokes() }, cobbles: { value: cobbles() }, streets: { value: streetMap() } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, more, lampUniforms);
    s.fragmentShader = `uniform sampler2D strokes, cobbles, streets;\nfloat warm;\n${LAMPLIGHT}\n` + s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * warm * ${WARM};\n#include <opaque_fragment>`).replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 at = vMapUv * vec2(${GW}., ${GD}.);
        vec2 w = vec2(${(GX - GW / 2).toFixed(1)} + at.x, ${(GZ + GD / 2).toFixed(1)} - at.y);
        warm = lamplight(w, 0., -vViewPosition);
        vec2 dx = dFdx(w), dy = dFdy(w);
        // painted blades only where the ground is green: sand and earth stay plain
        float green = smoothstep(.02, .12, diffuseColor.g - diffuseColor.r);
        vec3 brush = texture2D(strokes, at / 3.7).rgb * texture2D(strokes, at / 5.9 + .37).rgb * 4.;
        diffuseColor.rgb *= mix(vec3(1.), brush, green);
        // the paved streets: metres inside the kerb
        vec2 deep = (texture2D(streets, ((w - vec2(${TABLE.x}., ${TABLE.z}.)) / ${TABLE.step} + .5) / vec2(${streetGap.w}., ${streetGap.h}.)).rg - .5) * ${REACH}.;
        float inside = deep.x, drive = deep.y;
        if (inside > -.2) {
          vec2 o = w - ${ROUNDS[0].at};
          float whole = ${ROUNDS[0].r};
          ${ROUNDS.slice(1).map((q) => `if (distance(w, ${q.at}) < ${q.r}) { o = w - ${q.at}; whole = ${q.r}; }`).join('\n          ')}
          float r = length(o), ring = floor(r / 1.3);
          // rings of stones on the square, straight rows everywhere else
          vec3 stone = r < whole
            ? textureGrad(cobbles, vec2(atan(o.y, o.x) / 6.28319 * max(3., floor((ring + .5) * 3.1416)), r / 2.6), dx / 2.6, dy / 2.6).rgb * (mod(ring, 2.) < 1. ? vec3(1.) : vec3(1.02, .965, .92))
            : textureGrad(cobbles, w / 2.6, dx / 2.6, dy / 2.6).rgb;
          float edge = fwidth(inside);
          float kerb = 1. - smoothstep(.24 - edge, .24 + edge, inside);
          stone = mix(stone, vec3(.93, .87, .75) * (.9 + .12 * brush.g), kerb);
          stone *= 1. - .34 * smoothstep(.07, .0, abs(inside - .27));
          // where vehicles drive: smooth and a warm grey, a step lower than the pavement
          if (drive > -.3) {
            float rim = fwidth(drive);
            stone = mix(stone, vec3(.97, .91, .8), .75 * smoothstep(.09 + rim, .05, abs(drive + .1)));
            stone = mix(stone, mix(vec3(.52, .465, .42), stone * .66, .16) * (.9 + .1 * brush.g), smoothstep(-rim, rim, drive));
            stone *= 1. - .3 * smoothstep(.16, .0, drive) * step(0., drive);
          }
          diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .3 * smoothstep(-.2, 0., inside)), stone, smoothstep(-edge, edge, inside));
        } }`);
  };
  // in tiles, so what is off screen is not drawn
  const at = g.getIndex()!.array, w = GROUND.tile, d = w, TX = GW / w, TZ = GD / d;
  for (let j = 0; j < TZ; j++) for (let i = 0; i < TX; i++) {
    const index: number[] = [];
    for (let b = j * d; b < (j + 1) * d; b++) for (let a = i * w; a < (i + 1) * w; a++) { const k = (b * GW + a) * 6; for (let q = 0; q < 6; q++) index.push(at[k + q]); }
    const tile = new THREE.BufferGeometry();
    for (const n of ['position', 'normal', 'uv']) tile.setAttribute(n, g.getAttribute(n));
    tile.setIndex(index);
    const c = new THREE.Vector3(GX - GW / 2 + (i + 0.5) * w, 0, GZ - GD / 2 + (j + 0.5) * d);
    tile.boundingSphere = new THREE.Sphere(c, Math.hypot(w, d) / 2 + 6);
    const m = new THREE.Mesh(tile, mat);
    m.receiveShadow = true;
    scene.add(m);
    cull(m, c.x, c.z, 100 + w / 2);
  }
}

// ───────────────────────── water ─────────────────────────
const waterTime = { value: 0 };
export const waterTint = { value: new THREE.Color(1, 1, 1) };
/** `shore`: how deep it is at `w`, as shader code; `tools` are functions it needs. */
function water(geo: THREE.BufferGeometry, shallow: string, middle: string, deep: string, shore: string, tools = ''): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { t: waterTime, tint: waterTint, haze: { value: (scene.fog as THREE.Fog).color }, a: { value: new THREE.Color(shallow) }, b: { value: new THREE.Color(middle) }, c: { value: new THREE.Color(deep) } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `
      uniform float t; uniform vec3 a; uniform vec3 b; uniform vec3 c; uniform vec3 tint; uniform vec3 haze; varying vec3 w;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      ${tools}
      void main(){
        float depth = ${shore};
        vec2 p = w.xz;
        float far = smoothstep(26., 95., distance(cameraPosition, w));
        // three washes of colour that run into each other
        float d = depth + (n(p*.55 + t*.05) - .5) * .16;
        vec3 col = mix(mix(a, b, smoothstep(.06, .42, d)), c, smoothstep(.36, 1.05, d + (n(p*.3 - t*.03) - .5) * .4));
        // long flat brush strokes, some lighter, some darker, drifting slowly
        vec2 q = p + .5 * vec2(n(p*.8 + t*.12), n(p*.8 - t*.1 + 7.));
        float lightS = smoothstep(.62, .8, n(q * vec2(1.05, 4.6) + vec2(t*.1, 0.)));
        float darkS = smoothstep(.6, .82, n(q * vec2(.85, 3.8) + vec2(-t*.07, 31.)));
        col = mix(col, mix(a, b, .35), lightS * .42 * (1. - far));
        col = mix(col, c * vec3(.72, .84, .92), darkS * .28 * (1. - far) * smoothstep(.15, .5, d));
        // a few bright curls
        float curl = smoothstep(.03, .0, abs(n(q * vec2(1.1, 2.6) + vec2(t*.14, 60.)) - .74)) * smoothstep(.62, .75, n(p*.5 + t*.06 + 90.));
        // a thick white rim of foam at the shore, and a thin line that follows it and breaks up
        float wob = (n(p*1.5 + t*.16) - .5) * .06 + .014 * sin(t*.8);
        float rim = smoothstep(.012, .0, depth - .105 - wob);
        float l2 = depth - .25 - 1.3 * wob - .025 * sin(t*.5 + n(p*.4)*6.);
        float line = smoothstep(.026, .012, abs(l2)) * smoothstep(.28, .45, n(p*.7 + t*.05 + 20.));
        col = mix(col, vec3(1.02, 1.05, .98), clamp(max(rim, max(line * .7, curl * .55 * (1. - far))), 0., 1.));
        gl_FragColor = vec4(mix(col*tint, haze, max(far*.8, smoothstep(84., 116., distance(cameraPosition, w)))), mix(.9, .98, smoothstep(0., .4, depth)) * smoothstep(-.008, .004, depth + wob * .35));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  scene.add(m);
  return m;
}

// ───────────────────────── placing things ─────────────────────────
export function put(name: string, x: number, z: number, rot = 0, s = 1, mat: THREE.Material = paint, y = floor(x, z), dye?: Dye): THREE.Group {
  const g = make(name, mat, true, dye);
  g.position.set(x, y, z);
  g.rotation.y = rot;
  g.scale.setScalar(s);
  g.traverse((o) => { o.updateMatrix(); });
  const { glow } = model(name);
  if (glow) lit(name, glow, x, y, z, rot, s); else bulb(name, x, y, z, rot);
  scene.add(g);
  cull(g, x, z, HAZE);
  return g;
}
export const wall = (x: number, z: number, r: number): void => { block({ x, z, r }); };
export const box = (x: number, z: number, hx: number, hz: number, a = 0): void => { block({ x, z, hx, hz, a }); };

/** Things too far away to be seen in the haze are not drawn. The haze closes 15 m further from the camera, which looks from behind the player. */
export const HAZE = 65;
/** How far from the camera it begins. */
const HAZE_FROM = 19;
const near: { o: THREE.Object3D; x: number; z: number; far: number }[] = [];
export function cull(o: THREE.Object3D, x: number, z: number, far: number): void { near.push({ o, x, z, far }); }
export function uncull(o: THREE.Object3D): void { const i = near.findIndex((n) => n.o === o); if (i >= 0) near.splice(i, 1); }
let seenX = 1e9, seenZ = 0;
/** Called as the view moves to (x, z); `all` shows everything, for a picture of the whole city. */
export function cullAround(x: number, z: number, all = false): void {
  if (!all && Math.abs(x - seenX) + Math.abs(z - seenZ) < 2) return;
  seenX = all ? 1e9 : x; seenZ = z;
  // the camera looks north, so what lies behind it is out of sight much sooner
  for (const n of near) n.o.visible = all || (Math.hypot(n.x - x, n.z - z) < n.far && n.z - z < 36);
  // half the blades will do where they are only a few pixels high
  for (const { m, spots } of meadow) { const c = m.boundingSphere!.center; m.count = Math.ceil(spots.length * dense * (all || Math.hypot(c.x - x, c.z - z) < 23 ? 1 : 0.5)); }
}

const meadow: { m: THREE.InstancedMesh; spots: Spot[]; full: Float32Array }[] = [];
/** For a phone that cannot keep up: only this share of the grass and flowers is drawn. */
let dense = 1;
export function thinMeadow(share: number): void { dense = share; seenX = 1e9; }
/** Nothing grows through what modules put down; it comes back when that is taken away. Only around what `changed`. */
export function mowMeadow(changed: Circle[]): void {
  const all = [...obstacles.values()].flat(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const { m, spots, full } of meadow) {
    const { center, radius } = m.boundingSphere!;
    if (!changed.some((c) => Math.hypot(c.x - center.x, c.z - center.z) < radius + c.r * 1.2)) continue;
    m.instanceMatrix.array.set(full);
    spots.forEach((s, i) => { if (all.some((b) => (b.x - s.x) ** 2 + (b.z - s.z) ** 2 < (b.r * 1.15) ** 2)) m.setMatrixAt(i, none); });
    m.instanceMatrix.needsUpdate = true;
  }
}

/** `wide`: stretched along itself, like a fence. */
export interface Spot { x: number; z: number; s: number; r?: number; y?: number; wide?: number; tint?: THREE.Color }
/** Many of the same, drawn together. `far`: from how far away they can still be told from the grass. */
export function scatter(name: string, mat: THREE.Material, spots: Spot[], shadow = false, dye?: Dye, far = mat === grassMat ? 58 : HAZE): void {
  const g = paintOf(name, dye)!, { glow } = model(name);
  if (glow) for (const s of spots) lit(name, glow, s.x, height(s.x, s.z) + (s.y ?? 0), s.z, s.r ?? 0, s.s);
  // grass and flowers take the light of the ground they grow on
  if (mat === grassMat) { const n = g.getAttribute('normal'); for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); }
  // one draw per region, so what is off screen is skipped
  const cells = new Map<string, typeof spots>();
  for (const s of spots) { const k = `${Math.floor(s.x / 16)},${Math.floor(s.z / 16)}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(s); }
  const o = new THREE.Object3D();
  for (const list of cells.values()) for (const part of glow ? [g, glow] : [g]) {
    const m = new THREE.InstancedMesh(part, part === glow ? (mat === houseMat || mat === treeMat ? paneMat : glowMat) : mat, list.length);
    list.forEach((s, i) => {
      o.position.set(s.x, height(s.x, s.z) + (s.y ?? 0), s.z);
      o.rotation.y = s.r ?? rand() * 6.3;
      o.scale.set(s.s * (s.wide ?? 1), s.s, s.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (s.tint) m.setColorAt(i, s.tint);
    });
    m.name = name;
    m.castShadow = shadow && part === g;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    cull(m, m.boundingSphere!.center.x, m.boundingSphere!.center.z, far);
    if (mat === grassMat) meadow.push({ m, spots: list, full: new Float32Array(m.instanceMatrix.array) });
    scene.add(m);
  }
}

/** Big flat stones, two abreast along the paths. */
function layStones(): void {
  const stones: Spot[][] = [[], [], []], all: Spot[] = [];
  const lay = (x: number, z: number, s: number, r: number): void => {
    if (pondDist(x, z) < 1.1 || riverDepth(x, z) > -1.6 || streetGap(x, z) < 0.3 || railGap(x, z) < 1 || all.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (0.27 * (q.s + s)) ** 2)) return;
    const spot = { x, z, s, r, y: -0.025, tint: new THREE.Color().setHSL(0.05 + rand() * 0.06, 0.4, span(0.74, 0.88)) };
    all.push(spot); stones[(rand() * 3) | 0].push(spot);
  };
  for (const p of [...PATHS, ...LANES]) for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], L = Math.hypot(p[i + 1][0] - ax, p[i + 1][1] - az), dx = (p[i + 1][0] - ax) / L, dz = (p[i + 1][1] - az) / L;
    for (let t = 0.1; t < L; t += 0.6) for (const side of [-1, 1]) {
      const o = side * span(0.29, 0.37), u = t + side * 0.13 + span(-0.06, 0.06);
      lay(ax + dx * u - dz * o, az + dz * u + dx * o, span(0.86, 1.12), -Math.atan2(dz, dx) + span(-0.5, 0.5));
    }
  }
  stones.forEach((list, i) => scatter(`flag${i}`, paint, list));
}

/** A hanging board with the name of a place on it. */
function sign(text: string, x: number, z: number, rot: number): void {
  const g = put('board', x, z, rot, 1.05);
  box(x, z, 1, 0.12, rot);
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 192;
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const write = (): void => {
    const words = tr(text), c = cv.getContext('2d')!;
    c.clearRect(0, 0, 512, 192);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2f6d74';
    let size = 124;
    do c.font = `800 ${size -= 4}px Baloo, sans-serif`; while (c.measureText(words).width > 500);
    c.fillText(words, 256, 78);
    // a little garland under the name
    c.strokeStyle = '#7bb23c'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(136, 158); c.quadraticCurveTo(256, 172, 376, 158); c.stroke();
    [['#ff8fb0', 256, 165, 9], ['#a98af0', 200, 163, 7], ['#ffc53d', 312, 163, 7]].forEach(([col, px, py, r]) => {
      for (let i = 0; i < 5; i++) { c.fillStyle = col as string; c.beginPath(); c.arc(+px + Math.cos(i * 1.257) * +r, +py + Math.sin(i * 1.257) * +r, +r * 0.72, 0, 7); c.fill(); }
      c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(+px, +py, +r * 0.5, 0, 7); c.fill();
    });
    t.needsUpdate = true;
  };
  const again = (): void => { void document.fonts.load('800 60px Baloo', tr(text)).then(write); };
  write();
  again();
  onTongue.add(again);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.48), new THREE.MeshLambertMaterial({ map: t, transparent: true }));
  face.position.set(0, 0.85, 0.052);
  g.add(face);
}

/** A kite on a string, tied to something at (x, z). */
const kites: { g: THREE.Group; line: THREE.Line; a: THREE.Vector3; p: number }[] = [];
function flyKite(i: number, x: number, y: number, z: number): void {
  const g = put(`kite${i % 2}`, x, z);
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(13 * 3), 3));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }));
  line.frustumCulled = false;
  scene.add(line);
  kites.push({ g, line, a: new THREE.Vector3(x, y, z), p: i * 2.4 });
}

let petals: THREE.InstancedMesh;
const PETALS = 44;
const petal = new THREE.Object3D();

const blades: THREE.Object3D[] = [];
/** A mill whose sails turn. */
export function windmill(x: number, z: number, rot: number, s = 1): void {
  const g = put('windmill_body', x, z, rot, s), b = make('windmill_blades');
  wall(x, z, 1.75 * s);
  b.position.copy(model('windmill_blades').pivot);
  b.rotation.z = x;
  g.add(b);
  blades.push(b);
}
let boat: THREE.Group;
const smokes: { m: THREE.Mesh; o: THREE.Vector3; t: number }[] = [];
const flies: { g: THREE.Group; c: THREE.Vector3; p: number }[] = [];

/** What stands outside the town, on every side but the sea. */
function outskirts(): void {
  const set = (name: string, x: number, z: number, r = 0, s = 1, room = 0.4): void => { put(name, x, z, r, s); wall(x, z, room); };
  // the orchard
  set('ladder', -31, 4.35, Math.PI, 1, 0.3);
  for (const [x, z, r] of [[-37.4, 3.6, 0.3], [-36, 4, -0.2], [-38.8, 3.9, 0.6]]) set('beehive', x, z, r, 1, 0.4);
  for (const [n, x, z, r] of [['crate0', -29.4, 3.6, 0.3], ['crate0', -33.8, -2.9, -0.5], ['crate2', -29.7, 2.9, -0.2], ['barrel', -34.6, -2.6, 0]] as const) set(n, x, z, r);
  set('bench', -23, 3.4, Math.PI, 1, 0.5);
  // the lavender field, where the street ends
  for (const [x, z, r, s] of [[-39.6, 23.4, 0.4, 1], [-34.6, 34.4, 1.2, 0.95]]) set('haybale', x, z, r, s, 0.65);
  set('scarecrow', -34.4, 29.4, 0.1, 1.05, 0.25);
  // kite hill
  for (const [x, z, s] of [[6.2, 33, 1], [13, 27.8, 0.95], [11.6, 32.6, 0.9]]) set('stump', x, z, rand() * 6, s, 0.36 * s);
  set('picnic', 6.4, 29, 0.3, 1.1, 0.7);
  set('bench', 11, 30.2, -2.9, 1, 0.5);
  for (const [x, z] of [[7, 31.5], [7.5, 31.9], [8, 31.5]]) set('pinwheel', x, z, 0, 0.95, 0.15);
  flyKite(2, 6.2, 0.5, 33);
  flyKite(3, 13, 0.5, 27.8);
  flyKite(4, 11.6, 0.5, 32.6);
  put('flowerarch', 9.6, 26, 0.1, 1.25); for (const k of [-0.94, 0.94]) wall(9.6 + k, 26, 0.16);
  // the lake: lilies, an island, a boat at the shore
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, k = 0.45 + 0.42 * rand();
    put('lily', LAKE.x + Math.cos(a) * LAKE.rx * k, LAKE.z + Math.sin(a) * LAKE.rz * k, rand() * 6, span(0.8, 1.5), paint, -0.17);
  }
  put('tree1', LAKE.x + 0.2, LAKE.z - 0.3, 1, 0.9, treeMat, 0.3);
  put('mossrock1', LAKE.x - 1.2, LAKE.z + 0.5, 1, 0.9, paint, 0.1);
  put('boat', 21.4, 28.4, 0.9, 1.1, paint, -0.32);
  scatter('reed', cropMat, Array.from({ length: 22 }, (_, i) => { const a = i * 0.93 + 0.4; return { x: LAKE.x + Math.cos(a) * LAKE.rx * 1.02, z: LAKE.z + Math.sin(a) * LAKE.rz * 1.02, s: span(0.9, 1.35) }; }));
  gazebo(14.6, 30.6, 0.5);
  set('bench', 16.4, 26.4, 1.3, 1, 0.5);
  set('birdhouse', 13.2, 22.8, 0.2, 1, 0.15);
  // the camp in the pine wood
  set('tent', 33.6, -1.9, -0.45, 1.25, 1.35);
  set('tent', 29.2, -3.4, 0.35, 1.1, 1.2);
  set('campfire', 31.7, 1.9, 0, 1, 0.6);
  for (const [x, z] of [[30.3, 2.7], [33.1, 2.6], [31.7, 3.6]]) set('stump', x, z, rand() * 6, 0.9, 0.33);
  set('barrel', 35.8, -1.4); set('crate1', 27.4, -3, 0.4);
  set('lantern', 31.2, -1.6, 0, 1, 0.2);
  set('milestone', 19.2, -1.4, -0.1, 1, 0.25);
}
/** One can walk in from the front; the railings on the other five sides are in the way. */
function gazebo(x: number, z: number, rot: number): void {
  put('gazebo', x, z, rot);
  decks.push({ x, z, r: 1.6, h: 0.18 });
  const c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4 && i !== 4; k++) {
    const a = (i * Math.PI) / 3, b = a + Math.PI / 3, t = k / 4;
    const lx = 1.6 * (Math.cos(a) + (Math.cos(b) - Math.cos(a)) * t), lz = -1.6 * (Math.sin(a) + (Math.sin(b) - Math.sin(a)) * t);
    wall(x + lx * c + lz * s, z - lx * s + lz * c, 0.16);
  }
}

/** `more` is built after the old town and before anything grows, so that grass and flowers keep off it. */
export function buildWorld(more: () => void): void {
  scene.background = new THREE.Color('#c2e9fb');
  // from just behind the player on, every row of houses is a little paler than the one before it
  scene.fog = new THREE.Fog('#cfe9ee', HAZE_FROM, HAZE + 15);
  scene.add(hemi, sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 3;
  sun.shadow.intensity = 0.95;
  const sc = sun.shadow.camera;
  sc.left = -19; sc.right = 19; sc.top = 19; sc.bottom = -19; sc.near = 1; sc.far = 70;

  ground();
  layStones();
  for (const w of WATERS) {
    const f = (v: number): string => v.toFixed(2);
    const top = new THREE.CircleGeometry(1, 48);
    top.rotateX(-Math.PI / 2); top.scale(w.rx * 1.12, 1, w.rz * 1.12); top.translate(w.x, -0.2, w.z);
    const at = `((w.xz-vec2(${f(w.x)},${f(w.z)}))/vec2(${f(w.rx)},${f(w.rz)}))`, ang = `atan(${at}.y,${at}.x)`;
    const out = `length(${at})/(1.+.05*sin(${ang}*3.+1.)+.035*sin(${ang}*5.))`, k = f(0.26 * (w.rx + w.rz) * 0.565);
    water(top, '#cfeaae', '#86d0ab', '#4fb09d', w === LAKE ? `min(.965-${out}, ${out}-${(ISLE * 0.97).toFixed(3)})*${k}` : `(.965-${out})*${k}`);
  }
  // the sea and the rivers are one water: the same colours, and foam that follows the shore of whichever is nearer
  const f = (v: number): string => v.toFixed(3), flat = (x0: number, x1: number, z0: number, z1: number): THREE.BufferGeometry => new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, -0.75, (z0 + z1) / 2);
  const deep = `
    float sm(float a, float b, float v){ float t = clamp((v-a)/(b-a), 0., 1.); return t*t*(3.-2.*t); }
    float sea(vec2 p){
      float open = mix(${f(COAST.west)}, ${f(COAST.east)}, sm(${f(COAST.x0)}, ${f(COAST.x1)}, p.x)) - 1.6*sin(p.x*.17);
      return max(open - p.y, min(min(p.x - ${f(BAY.x0)}, ${f(BAY.x1)} - p.x), ${f(BAY.z)} - p.y)); }
    float river(vec2 p){
      float a = ${f(RIVER.half)} - (p.y < ${f(RIVER.joins)} ? abs(p.x - 50. - 2.*sin(p.y*.09)) : distance(p, vec2(${f(RIVER.x(RIVER.joins))}, ${f(RIVER.joins)})));
      float b = ${f(BROOK.half)} - (p.x < ${f(BROOK.joins)} ? abs(p.y - 44. - 1.3*sin(p.x*.07)) : distance(p, vec2(${f(BROOK.joins)}, ${f(BROOK.z(BROOK.joins))})));
      return max(a, b); }`;
  for (const g of [flat(-160, 260, -190, -9.5), flat(42, 58, -9.5, 37), flat(-99, 57, 37, 51)]) water(g, '#d4f0c8', '#8ad6c8', '#5ab6c2', 'max(sea(w.xz)*.07, (river(w.xz) + .05)*.125)', deep);

  // buildings; each block reaches back, so nobody walks where the camera cannot see them
  put('hall', 0.4, -12.2, 0, 1, houseMat); box(0.4, -12.4, 2.7, 2.6);
  // on Market Square: Bruno's store with its sacks, Truffle's kitchen with the stove outside, and the player's stall
  const { store, kitchen } = HUB, there = (s: Stand, right: number, front: number, r: number): void => wall(...by(s, right, front), r);
  put('shop', store.x, store.z, store.r, 1, houseMat); box(...by(store, 0, -0.5), 2.6, 2.4, store.r); there(store, 2.78, 1.17, 0.8);
  put('kitchen', kitchen.x, kitchen.z, kitchen.r, 1, houseMat); box(...by(kitchen, 0, -0.5), 2.1, 2.2, kitchen.r); wall(...POT, 0.62);
  put('stall', STALL.x, STALL.z, STALL.r); box(STALL.x, STALL.z, 1.55, 0.62, STALL.r);
  for (const { m, x, z, roof, wall } of TOWN_HOUSES) { const [hw, hd, back] = SIZE[m]; put(m, x, z, 0, 1, houseMat, 0, { roof, wall }); box(x, z - back / 2, hw, hd + back / 2); }
  windmill(18.6, -11.5, -0.25);

  // the square of the old town
  put('cart', -3.1, -2.9, 0.28, 1, paint, 0, { roof: '#e87f9a' }); wall(-3.1, -2.9, 0.8);
  put('stall2', 3.7, -4.0, -0.42); box(3.7, -4.0, 1.3, 0.62, -0.42);
  put('stall3', 5.6, 0.9 - 2.2, -1.0); box(5.6, -1.3, 1.3, 0.62, -1.0);
  put('well', -0.2, -6.2, 0.1, 0.92); wall(-0.2, -6.2, 0.85);
  const goods = (x: number, z: number, r: number, list: [string, number][]): void => {
    const g = new THREE.Group();
    list.forEach(([n, ox]) => { const c = make(n); c.position.set(ox, 0.9, 0.1); c.scale.setScalar(0.95); c.rotation.x = 0.12; g.add(c); });
    g.position.set(x, 0, z); g.rotation.y = r; scene.add(g);
  };
  goods(3.7, -4.0, -0.42, [['crate0', -0.75], ['crate2', 0.02], ['crate1', 0.78]]);
  goods(5.6, -1.3, -1.0, [['crate3', -0.75], ['crate1', 0.02], ['crate2', 0.78]]);
  for (const [n, x, z, r] of [['barrel', -5.2, -3.3, 0], ['crate1', -5.5, -2.35, 0.7], ['barrel', 2.1, -5.1, 0], ['crate0', 5.7, -3.4, -0.9], ['crate2', 7, -0.75, -0.4]] as const) { put(n, x, z, r); wall(x, z, 0.4); }
  for (const [x, z] of [[-6.6, 3], [4.9, 2.8], [-2.8, -8.3], [3.9, -8.2], [11.3, 2.7]]) { put('lantern', x, z, x < 0 ? 0 : Math.PI); wall(x, z, 0.2); }
  for (const [x, z, r] of [[-4.6, 2.9, 2.7], [2.6, 3.5, -2.8]]) { put('bench', x, z, r); wall(x, z, 0.5); }
  // bunting between poles
  for (const [ax, az, bx, bz] of [[-6.9, -0.6, -0.3, 1.9], [-0.3, 1.9, 6.6, 1.5]]) {
    const L = Math.hypot(bx - ax, bz - az);
    const b = put('bunting', (ax + bx) / 2, (az + bz) / 2, -Math.atan2(bz - az, bx - ax), 1, paint, 3.25);
    b.scale.x = L / 7;
  }
  for (const [x, z] of [[-6.9, -0.6], [-0.3, 1.9], [6.6, 1.5]]) { put('pole', x, z); wall(x, z, 0.2); }
  put('signpost', 0.95, 4.2, 0.2); wall(0.95, 4.2, 0.2);

  // the names of the places
  for (const { name, board } of PLACES) if (board) sign(name, ...board);

  // a day out: things to sit on, look at and walk under
  put('flowerarch', 0.08, 6.7, -0.3, 1.25); for (const k of [-0.94, 0.94]) wall(0.08 + k * Math.cos(-0.3), 6.7 - k * Math.sin(-0.3), 0.16);
  put('picnic', 5.0, 9.3, 0.35, 1.1); wall(5.0, 9.3, 0.7);
  for (const [x, z, s] of [[3.4, 8.3, 1], [6.7, 8.7, 0.9], [17.4, -5.2, 1]]) { put('stump', x, z, rand() * 6, s); wall(x, z, 0.36 * s); }
  for (const [x, z, r] of [[7.6, 2.45, 0.2], [-1.75, 8.6, 0.3], [-18.6, 3.2, -0.2]]) { put('milestone', x, z, r); wall(x, z, 0.25); }
  put('birdhouse', 11.6, -2.3, -0.3); wall(11.6, -2.3, 0.15);
  for (const [x, z, r] of [[-10.9, -2.1, 0.3], [-10.45, -2.35, -0.1], [-10.7, -1.75, 0]]) put('pinwheel', x, z, r, 0.85);
  wall(-10.7, -2.1, 0.35);
  flyKite(0, 3.4, 0.5, 8.3);
  flyKite(1, 17.4, 0.5, -5.2);
  outskirts();

  // the pond
  put('dock', DOCK.x, DOCK.z0);
  boat = put('boat', 17.4, 8.6, 0.7, 1.1, paint, -0.32);
  for (const [x, z, s] of [[11.2, 10.3, 1.1], [11.8, 10.8, 0.8], [18.2, 5.9, 1], [10.1, 8.9, 0.7], [16.2, 11.1, 0.9]]) put('lily', x, z, rand() * 6, s, paint, -0.17);
  scatter('reed', cropMat, [[8.1, 6.9], [8.0, 9.6], [9.4, 11.6], [19.9, 10], [20.3, 7.2], [18.6, 4.1], [10.6, 4.3], [16.6, 12.4]].map(([x, z]) => ({ x, z, s: span(0.9, 1.3) })));

  more();

  strewFrom(695309154);
  // trees: a few in town, a ring around it
  const kinds = new Map<string, Spot[]>();
  for (const [n, x, z, s] of TREES) {
    (kinds.get(n) ?? kinds.set(n, []).get(n)!).push({ x, z, s });
    wall(x, z, (n === 'cypress' || n === 'pine' ? 0.45 : 0.42) * s);
  }
  for (const [n, list] of kinds) scatter(n, treeMat, list, true);
  const far: Record<string, Spot[]> = { tree0: [], tree1: [], cypress: [], pine: [] };
  for (let i = 0, n = 0; i < 1600 && n < 250; i++) {
    const x = span(-78, 172), z = span(COAST.west, 96);
    if ((x > -45.5 && x < 140.5 && z > northEnd(x) - 3.5) || riverDepth(x, z) > -4 || z < shoreAt(x) + 5 || inBay(x, z) > -4) continue;
    far[rand() < 0.35 ? 'pine' : rand() < 0.2 ? 'cypress' : rand() < 0.5 ? 'tree0' : 'tree1'].push({ x, z, s: span(1, 1.6) });
    n++;
  }
  for (const n of Object.keys(far)) if (far[n].length) scatter(n, treeMat, far[n], false);

  strewFrom(1625696063);
  // low green, kept off paths, beds and buildings
  const open = (x: number, z: number, r: number): boolean => pathGap(x, z) > 0.95 + r && pondDist(x, z) > 1.07
    && !PATCHES.some((p) => Math.abs(x - p.x) < p.hx + 0.1 && Math.abs(z - p.z) < p.hz + 0.1) && z > shoreAt(x) + 3.2 && riverDepth(x, z) < -0.5 && streetGap(x, z) > 0.25 && railGap(x, z) > 1.25 && !bridgeAt(x, z);
  /** Under a building, a stall or a platform: nothing grows there. */
  const indoors = (x: number, z: number): boolean => decks.some((d) => onDeck(d, x, z)) || BALLOONS.some((b) => (b.x - x) ** 2 + (b.z - z) ** 2 < 2) || (blocks.get(square(x, z)) ?? []).some((b) => {
    if ('r' in b) return Math.hypot(x - b.x, z - b.z) < b.r * 0.9;
    const c = Math.cos(b.a), s = Math.sin(b.a), dx = x - b.x, dz = z - b.z;
    return Math.abs(dx * c - dz * s) < b.hx + 0.1 && Math.abs(dx * s + dz * c) < b.hz + 0.1;
  });
  // the middle of the city, then the old town, and what lies around both of them
  const AREAS: [number, number, number, number][] = [[54, 98, 18, 53], [-52, 44, -15, 40], [44, 54, -15, 40], [54, 98, -49, 18], [98, 147, -15, 53], [-52, 54, 40, 92], [54, 147, 53, 92], [4, 100, 92, 106], [-52, 46, BOUNDS.z0 - 5, -15]];
  /** `many`: how many tries on a square metre, around the player's house and everywhere else. */
  const pick = (many: [number, number], r: number, s0: number, s1: number): Spot[] => AREAS.flatMap(([x0, x1, z0, z1], k) => {
    const out: Spot[] = [], n = Math.round((x1 - x0) * (z1 - z0) * many[Math.min(1, k)]);
    for (let i = 0; i < n; i++) {
      const x = span(x0, x1), z = span(z0, z1);
      if (open(x, z, r) && !indoors(x, z)) out.push({ x, z, s: span(s0, s1) });
    }
    return out;
  });
  // thick grass, warm where the ground is warm and cool where it is cool
  const cool = new THREE.Color(0.95, 0.92, 0.95), warm = new THREE.Color(1.24, 0.97, 0.9), fall = new THREE.Color(1.75, 0.92, 0.72);
  const grow = (list: Spot[]): Spot[] => list.map((s) => ({ ...s, tint: new THREE.Color().lerpColors(cool, warm, Math.min(1, Math.max(0, warmth(s.x, s.z) + span(-0.16, 0.16)))).lerp(fall, 0.75 * autumn(s.x, s.z)) }));
  scatter('grass', grassMat, grow(pick([6.2, 4.2], -0.12, 0.75, 1.35)));
  scatter('straw', grassMat, pick([0.07, 0.05], 0.3, 1, 1).flatMap((c) => Array.from({ length: 4 }, () => ({ x: c.x + span(-0.8, 0.8), z: c.z + span(-0.6, 0.6), s: span(0.8, 1.2) }))).filter((s) => open(s.x, s.z, 0)));
  // flowers grow in wide drifts, each of two or three colours: white, yellow, pink, lavender, coral, blue
  const flowers: Spot[][] = [[], [], [], [], [], []];
  for (const [x, z, rx, rz, n, kinds] of [...DRIFTS, ...CITY_DRIFTS]) for (let i = 0; i < n; i++) {
    const a = rand() * 6.283, k = Math.sqrt(rand()) * span(0.75, 1.1);
    const s = { x: x + Math.cos(a) * rx * k, z: z + Math.sin(a) * rz * k, s: span(0.85, 1.25) };
    // the colours of a drift lie in wide bands side by side: each is a patch of its own, not confetti
    const band = Math.floor((0.5 + 0.5 * Math.sin(s.x * 0.5 + s.z * 0.34) + span(-0.08, 0.08)) * kinds.length);
    if (open(s.x, s.z, 0) && !indoors(s.x, s.z)) flowers[kinds[Math.min(kinds.length - 1, Math.max(0, band))]].push(s);
  }
  for (const [x0, x1, z, colour] of ROWS_OF_FLOWERS) for (let x = x0; x < x1; x += 0.23) for (const o of [-0.13, 0.13]) flowers[colour].push({ x: x + span(-0.06, 0.06), z: z + o + span(-0.05, 0.05), s: span(1.25, 1.6) });
  // single ones in the grass: white, here and there a yellow one
  for (const c of pick([0.03, 0.03], 0.1, 0.9, 1.1)) flowers[rand() < 0.8 ? 0 : 1].push(c);
  flowers.forEach((list, i) => scatter(`flower${i}`, grassMat, list));
  // bushes hug the edges and the walls
  scatter('bush', treeMat, BUSHES.map(([x, z]) => ({ x, z, s: span(0.95, 1.4) })), true);
  scatter('flowerbush', treeMat, ROSES.map(([x, z]) => ({ x, z, s: span(0.9, 1.2) })), true);
  for (const [x, z] of [...BUSHES, ...ROSES]) wall(x, z, 0.55);
  scatter('mossrock0', paint, ROCKS.filter((_, i) => i % 2 === 0).map(([x, z, s]) => ({ x, z, s })), true);
  scatter('mossrock1', paint, ROCKS.filter((_, i) => i % 2 === 1).map(([x, z, s]) => ({ x, z, s })), true);
  for (const [x, z, s] of ROCKS) wall(x, z, 0.55 * s);

  // far hills over the sea, soft in the haze
  const hill = new THREE.MeshLambertMaterial({ color: '#a6d8a0' });
  for (const [x, z, r, h] of [[-62, -122, 24, 15], [-34, -138, 20, 10], [68, -112, 26, 18], [30, -144, 18, 9], [-104, -92, 30, 20], [122, -106, 28, 16]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), hill);
    m.position.set(x, -3, z); m.scale.set(r, h, r * 0.6); scene.add(m);
  }

  // chimney smoke and butterflies
  const puff = new THREE.IcosahedronGeometry(0.2, 2), at = (s: Stand, right: number, y: number, front: number): number[] => { const [x, z] = by(s, right, front); return [x, y, z]; };
  for (const [x, y, z] of [[HOME.x + 1.7, 4.1, HOME.z - 0.6], at(kitchen, -1, 5.2, 0.52), [POT[0], 1.2, POT[1]], [31.7, 0.7, 1.9]]) for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(puff, new THREE.MeshLambertMaterial({ color: '#fff6ea', emissive: '#6b6470', transparent: true }));
    smokes.push({ m, o: new THREE.Vector3(x, y, z), t: i / 4 }); scene.add(m);
  }
  const wing = new THREE.CircleGeometry(0.09, 8); wing.scale(1, 1.3, 1); wing.translate(0.08, 0, 0); wing.rotateX(-Math.PI / 2);
  for (const [x, z, col] of [[GREEN.x - 2, GREEN.z + 3, '#fff3c4'], [HOME_LOT.x + 1.4, HOME_LOT.front - 1.4, '#f5a9c0'], [HOME_LOT.x - 7, HOME_LOT.front - 4, '#ffffff'], [GREEN.x + 4, GREEN.z - 0.6, '#d9c8ff'], [82.4, 6.6, '#ffe28a'], [3.4, 6, '#f5a9c0'], [-5, 7.4, '#fff3c4'], [9.6, 2.4, '#b9d4ff'], [5.4, 8, '#ffffff'], [4.2, 10.4, '#ffe28a'], [-4.4, 11.4, '#ffffff'], [17, -2.6, '#d9c8ff'], [8.4, 12.4, '#ffffff'], [-33, 2, '#fff3c4'], [-20, 27, '#d9c8ff'], [1.6, 30, '#f5a9c0'], [-4, 27.6, '#ffe28a'], [16.6, 24.6, '#b9d4ff'], [33, 4.4, '#ffffff']] as const) {
    const mat = new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide });
    const g = new THREE.Group();
    const a = new THREE.Mesh(wing, mat), b = new THREE.Mesh(wing, mat); b.scale.x = -1;
    g.add(a, b); scene.add(g);
    flies.push({ g, c: new THREE.Vector3(x, 1, z), p: rand() * 9 });
  }
  // petals on the wind
  const leaf = new THREE.CircleGeometry(0.055, 5); leaf.scale(1, 0.62, 1);
  petals = new THREE.InstancedMesh(leaf, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), PETALS);
  for (let i = 0; i < PETALS; i++) petals.setColorAt(i, tmp.set(['#ffffff', '#ffd3e0', '#fff3c9'][i % 3]));
  petals.frustumCulled = false;
  scene.add(petals, halos);
}

// ───────────────────────── time of day ─────────────────────────
/** The light of an hour: the sun (at night the moon), the sky, what the sky throws into the shadows, how strong the two are, how bright windows and lamps shine, and how dark it is. */
interface Mood { at: number; sun: THREE.Color; sky: THREE.Color; amb: THREE.Color; i: number; h: number; glow: number; dark: number }
const mood = (at: number, s: string, k: string, a: string, i: number, h: number, glow: number, night = 0): Mood => ({ at, sun: new THREE.Color(s), sky: new THREE.Color(k), amb: new THREE.Color(a), i, h, glow, dark: night });
/** By day always fine weather. The night is blue and never black: whatever there is to do can still be seen. */
const DAY: Mood[] = [
  mood(4.6, '#9db4ff', '#37477c', '#7c92e6', 1.25, 1.25, 1.6, 1),
  mood(5.8, '#ffc4b0', '#e8b9c4', '#a9a8f0', 2.3, 1.7, 1.35, 0.32),
  mood(6.8, '#ffdcae', '#f6dcc8', '#9fc0ff', 3.3, 1.95, 1.1),
  // a warm sun against a blue sky light: what the sun does not reach turns cool, not brown
  mood(8.5, '#ffe8b8', '#bfe5f7', '#94c6ff', 3.5, 2.0, 1),
  mood(12, '#ffeec8', '#b4e0f8', '#9acbff', 3.6, 2.05, 1),
  mood(14.5, '#ffeabd', '#bfe1f2', '#9cc8ff', 3.55, 2.0, 1.05),
  mood(16.5, '#ffd79a', '#fbe3c4', '#a4c2ff', 3.5, 1.95, 1.15),
  mood(18.2, '#ffc6a4', '#f6d2dd', '#b6bfff', 3.1, 1.95, 1.3),
  mood(19.4, '#ffa98c', '#c99ac4', '#9a9cf0', 2.1, 1.65, 1.45, 0.42),
  mood(20.6, '#a9b6ff', '#4a5691', '#8496ea', 1.35, 1.35, 1.6, 0.94),
  mood(21.6, '#9db4ff', '#37477c', '#7c92e6', 1.25, 1.25, 1.6, 1),
];
const WHITE = new THREE.Color(1, 1, 1), FIREFLY = new THREE.Color('#dcff6e').multiplyScalar(2.2);
const tmp = new THREE.Color(), MOONLIT = new THREE.Color('#5b70ad');
let shown = 10;
/** The light at `h` o'clock. */
export function setTime(h: number): void {
  shown = h;
  const last = DAY.length - 1, k = DAY.findIndex((m) => m.at > h), b = DAY[k < 0 ? 0 : k], a = DAY[k > 0 ? k - 1 : last];
  const gap = (b.at - a.at + 24) % 24, t = smooth(0, 1, ((h - a.at + 24) % 24) / gap);
  const n = (p: number, q: number): number => p + (q - p) * t;
  sun.color.lerpColors(a.sun, b.sun, t);
  hemi.color.lerpColors(a.amb, b.amb, t);
  sun.intensity = n(a.i, b.i);
  hemi.intensity = n(a.h, b.h);
  dark.value = n(a.dark, b.dark);
  halos.visible = dark.value > 0.02;
  (scene.background as THREE.Color).lerpColors(a.sky, b.sky, t);
  // what is far away turns pale and a little green, like woods on a warm day
  (scene.fog as THREE.Fog).color.lerpColors(a.sky, b.sky, t).lerp(tmp.set('#eef5dd'), 0.3 * (1 - dark.value));
  glowMat.color.setScalar(n(a.glow, b.glow));
  waterTint.value.copy(sun.color).lerp(tmp.set('#ffffff'), 0.5).multiplyScalar(0.94).lerp(MOONLIT, dark.value);
}
/** Draws something as it looks by day, whatever the hour: a room, a map, a picture for a page. */
export function byDaylight<T>(draw: () => T): T {
  const was = shown;
  setTime(10);
  try { return draw(); } finally { setTime(was); }
}

export function tickWorld(dt: number, now: number): void {
  waterTime.value = now;
  for (const b of blades) b.rotation.z -= dt * 0.45;
  boat.position.y = -0.32 + Math.sin(now * 1.1) * 0.035;
  boat.rotation.z = Math.sin(now * 0.8) * 0.04;
  const day = dark.value < 0.4;
  for (const k of kites) {
    if (!(k.g.visible = k.line.visible = day)) continue;
    const t = now * 0.5 + k.p;
    k.g.position.set(k.a.x + 2.3 + Math.sin(t) * 0.7, 5 + Math.sin(t * 1.7) * 0.35, k.a.z - 1.6 + Math.cos(t * 0.8) * 0.5);
    k.g.rotation.set(-0.45, 0.15 * Math.sin(t * 0.9), -0.3 + 0.16 * Math.sin(t * 1.3));
    const p = k.line.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const f = i / (p.count - 1);
      p.setXYZ(i, k.a.x + (k.g.position.x - k.a.x) * f, k.a.y + (k.g.position.y - k.a.y) * f - Math.sin(f * Math.PI) * 0.45, k.a.z + (k.g.position.z - k.a.z) * f);
    }
    p.needsUpdate = true;
  }
  // the petals fill a box that follows the view: what blows out on one side comes in on the other. After dark every other one is a firefly
  const wrap = (v: number, c: number, w: number): number => c + ((((v - c) / w + 0.5) % 1) + 1) % 1 * w - w / 2;
  for (let i = 0; i < PETALS; i++) {
    const q = i * 7.31, late = dark.value * (PETALS + 1) > i + 1;
    if (late) {
      const t = now * 0.45 + q;
      petal.position.set(wrap(q * 5.3 + Math.sin(t) * 1.1, sun.target.position.x, 30), 0.55 + 1.5 * ((q * 0.37) % 1) + 0.3 * Math.sin(t * 1.7), wrap(q * 3.7 + Math.cos(t * 0.8) * 0.9, sun.target.position.z + 3, 24));
      petal.rotation.set(-0.6, 0, 0);
      petal.scale.setScalar(i % 2 ? 0 : 0.95 * Math.max(0, Math.sin(now * 1.3 + q * 3)) ** 2);
    } else petal.scale.setScalar(1);
    if (!late) petal.position.set(wrap(q * 5.3 + now * (0.5 + (i % 5) * 0.09), sun.target.position.x, 30), 0.25 + 3.4 * ((((q - now * 0.045) % 1) + 1) % 1) + 0.2 * Math.sin(now + q), wrap(q * 3.7 + now * 0.16 + Math.sin(now * 0.6 + q) * 0.4, sun.target.position.z + 3, 24));
    if (!late) petal.rotation.set(now * 0.9 + q, q, now * 0.7 + q);
    petal.updateMatrix();
    petals.setMatrixAt(i, petal.matrix);
  }
  petals.instanceMatrix.needsUpdate = true;
  (petals.material as THREE.MeshBasicMaterial).color.copy(WHITE).lerp(FIREFLY, dark.value);
  for (const s of smokes) {
    s.t = (s.t + dt * 0.16) % 1;
    s.m.position.set(s.o.x + Math.sin(now * 0.5 + s.t * 4) * 0.2 * s.t + s.t * 0.7, s.o.y + s.t * 2.3, s.o.z);
    s.m.scale.setScalar(0.5 + s.t * 1.7);
    (s.m.material as THREE.MeshLambertMaterial).opacity = 0.75 * Math.sin(Math.PI * Math.min(1, s.t * 1.02));
  }
  for (const f of flies) {
    if (!(f.g.visible = day)) continue;
    const t = now * 0.35 + f.p;
    f.g.position.set(f.c.x + Math.sin(t) * 1.8, 0.9 + Math.sin(t * 2.7) * 0.35, f.c.z + Math.sin(t * 1.6) * 1.2);
    f.g.rotation.y = Math.atan2(Math.cos(t) * 1.8, Math.cos(t * 1.6) * 1.9);
    const w = Math.sin(now * 14 + f.p) * 0.9;
    f.g.children[0].rotation.z = w;
    f.g.children[1].rotation.z = -w;
  }
}

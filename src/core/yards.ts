// One way of laying out a home, the same in every street: a white fence, a gate with roses, a path to the door, the garden on
// both sides of it, and the house at the back. Plain numbers: city.ts and the city module put the things there.
import { CYCLES, DOOR, HOUSES, LANES, PLOTS, SIZE, ahead } from './citymap';
import { HOME_LOT, LOTS, facing } from './map';
import type { Lot } from './map';

/** Something in a yard, measured from the middle of the house. `wide`: a fence stretched along itself; `dye`: the colour of its leaves or petals. */
export interface Piece { name: string; x: number; z: number; r: number; s: number; wide?: number; dye?: string }
/** How far a yard reaches from the middle of the house: to the left, to the right, to the fence at the street and to the one behind (when there is one). */
export interface Room {
  left: number; right: number; front: number; back?: number;
  /** no gate at the back; and beds beside the house, on the left */
  closed?: true; beds?: true;
  /** we see it from behind: something grows there, too, and the trees stand back from the street */
  rear?: true;
  /** which of the side fences are its own, and not the neighbour's */
  own?: [boolean, boolean];
  /** what grows left and right of the path; left out where somebody else plants the beds */
  grows?: [string, string];
  /** the trees left and right of the house */
  trees?: [string, string];
  /** what stands beside the house, on the side without a way to the back, and what in the corner at the street */
  beside?: string;
  corner?: string;
}

/** Half the way through the gate, and how big the arch over it is. */
export const GATE = { half: 0.86, arch: 1.02 };
/** Garden beds: the middle of each column, from the path; of each row, from the fence; and from one to the next. */
export const COLS = [-3.1, -1.5, 1.5, 3.1], ROWS = [-6.55, -4.95, -3.35, -1.75], PITCH = 1.6;
/** A yard as deep as this has beds. */
const DEEP = 6.9;
/** A row of flowers: how long it is as built, and how far its middle stays off the fence. */
const BORDER = { long: 2, off: 0.5 };
/** How far apart the posts of a string of lamps are, as built. */
const LAMPS = 3;
/** What trees wear; the others have colours of their own. */
const LEAVES: Record<string, string[]> = { blossom: ['#ffb3cc', '#ffd0de', '#ff9fc0'], citytree: ['#a9d95a', '#8ccb52', '#bfe06a'], poplar: ['#a9d95a', '#8ccb52'] };

/** Colours for the flowers and the cloth in the player's yard. */
export const PETAL = { pink: '#f59ac0', blue: '#8fb4f2', violet: '#c39cf0', cream: '#fff0d8', yellow: '#ffd566', red: '#ee7f6d', teal: '#6bb8b4' };

/** Beside which wall there is room to walk to the back. */
const passage = (m: string, { left, right }: Room): number => { const [hw] = SIZE[m]; return left - hw > right - hw ? (-left - hw) / 2 : (right + hw) / 2; };

export function yard(m: string, room: Room): Piece[] {
  const [hw, hd] = SIZE[m], door = DOOR[m] ?? 0, { left, right, front, back, closed, beds, rear, own = [true, true], grows, trees = ['citytree', 'blossom'], beside, corner = 'flowerbush' } = room, out: Piece[] = [];
  const add = (name: string, x: number, z: number, r = 0, s = 1, dye = LEAVES[name]?.[out.length % LEAVES[name].length]): void => { out.push({ name, x, z, r, s, dye }); };
  const fence = (ax: number, az: number, bx: number, bz: number): void => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2));
    if (L >= 0.6) for (let i = 0; i < n; i++) out.push({ name: 'picket', x: ax + ((bx - ax) * (i + 0.5)) / n, z: az + ((bz - az) * (i + 0.5)) / n, r: ax === bx ? Math.PI / 2 : 0, s: 1, wide: L / n / 2 });
  };
  /** flowers from one place to another, as many rows as fit */
  const flowers = (ax: number, az: number, bx: number, bz: number, r: number): void => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / BORDER.long)), s = Math.min(1.12, L / n / BORDER.long);
    if (L > 1.1) for (let i = 0; i < n; i++) add('border', ax + ((bx - ax) * (i + 0.5)) / n, az + ((bz - az) * (i + 0.5)) / n, r, s);
  };
  const way = back === undefined || closed ? 0 : passage(m, room), deep = front - hd, wing = door > 0.2 ? -1 : 1;

  // the fence and the gate; the mailbox stands inside, next to it
  fence(-left, front, door - GATE.half, front); fence(door + GATE.half, front, right, front);
  add('flowerarch', door, front, 0, GATE.arch);
  if (own[0]) fence(-left, back ?? -hd, -left, front);
  if (own[1]) fence(right, back ?? -hd, right, front);
  if (closed) fence(-left, back!, right, back!);
  else if (back !== undefined) { fence(-left, back, way - 0.7, back); fence(way + 0.7, back, right, back); }
  add('mailbox', door + wing * (GATE.half + 0.42), front - 0.42, 0.3 * wing, deep > DEEP ? 1 : 0.9);

  // at the wall: flowers under the window, pots on the other side of the door
  const bed = door > 0.2 ? -hw * 0.45 : hw * 0.5;
  add('flowerbed', bed, hd + 0.4, 0, 0.8);
  if (rear) add('flowerbed', -hw * 0.56, -hd - 0.45, Math.PI, 0.72);
  if (deep > 2.6) { const k = bed > door ? -1 : 1, x = door + k * 1.32; if (Math.abs(x) < hw + 0.3) add('pots', x, hd + 0.42, k * 0.2, 0.9); }

  for (const k of [-1, 1] as const) {
    const edge = k < 0 ? -left : right, reach = Math.abs(edge - door), margin = Math.abs(edge) - hw, free = !way || Math.sign(way) !== k, big = deep > DEEP && reach > 5;
    // along the fences: first beside the gate, then up to the house, with something in the corner between them
    const terrace = beds && k > 0, keep = big || terrace ? 1.35 : 0.25;
    if (deep > 1.4) flowers(door + k * (GATE.half + (k === wing ? 0.86 : 0.2)), front - BORDER.off, edge - k * keep, front - BORDER.off, 0);
    if (big) {
      flowers(edge - k * BORDER.off, hd + 1.7, edge - k * BORDER.off, front - 1.4, (-k * Math.PI) / 2);
      add(k === wing ? 'flowerbush' : corner, edge - k * 0.77, front - 0.77, 0.4 * k, 0.97);
    }
    // the player's own garden: flowers along the fence, and a home for the birds in the corner
    if (beds && k < 0) {
      flowers(edge + BORDER.off, back! + 1.1, edge + BORDER.off, front - 1.1, Math.PI / 2); add('birdhouse', edge + 0.5, back! + 0.45, 0.3, 1);
      // lamps on a string, all along the back
      const from = edge + 0.95, long = (-hw - 0.2 - from) / 2;
      for (const i of [0.5, 1.5]) add('lights', from + long * i, back! + 0.3, 0, long / LAMPS);
      continue;
    }
    // and on the other side of the path a table in the shade, among flowers
    if (terrace) {
      flowers(edge - BORDER.off, hd + 0.3, edge - BORDER.off, front - 1.3, -Math.PI / 2);
      add('hydrangea', edge - 0.8, front - 0.8, 0.4, 0.95, PETAL.blue); add('hydrangea', hw + 0.4, hd + 0.35, -0.3, 0.85, PETAL.pink);
      add('terrace', hw + 0.85, hd + 1.55, 0.6, 0.8, PETAL.red);
    }
    // beside the house: a tree when there is room for one, else a slender one
    if (margin > (free ? 1.9 : 2.7)) add(trees[k < 0 ? 0 : 1], edge - k * (free ? Math.min(1.2, margin / 2) : 0.75), back === undefined ? -hd + 0.5 : rear ? -0.3 : -1.2, k + left, 0.86);
    else if (free && margin > 1.1) add('cypress', edge - k * 0.6, -0.4, 0, 0.92);
    if (free && beside && margin > 2.2) add(beside, k * (hw + margin / 2), hd - 0.55, 0, beside === 'clothesline' ? Math.min(1, (margin - 0.3) / 2.75) : 1);
    if (!free && margin > 3.4) add('birdhouse', edge - k * 0.7, hd - 0.4, 0.3, 1);
  }
  if (deep > DEEP && grows) for (const z of ROWS) for (const c of COLS) { add('bed', door + c, front + z); add(`crop_${grows[c < 0 ? 0 : 1]}2`, door + c, front + z); }
  return out;
}

const ROUND: Record<string, number> = { mailbox: 0.22, birdhouse: 0.2, pots: 0.4, lilypond: 0.8, terrace: 0.62, blossom: 0.32, citytree: 0.32, appletree: 0.32 };
/** Long things: how far from the middle their ends are, and how thick they are. */
const LONG: Record<string, [number, number]> = { swing: [0.5, 0.42], trellis: [0.52, 0.24], sunflowers: [0.42, 0.26], barrow: [0.36, 0.3], lights: [1.5, 0.1] };
/** What of it is in the way, as circles. */
export function solid(q: Piece): { x: number; z: number; r: number }[] {
  if (q.wide) return [-0.66, 0, 0.66].map((o) => ({ x: q.x + Math.cos(q.r) * o * q.wide!, z: q.z - Math.sin(q.r) * o * q.wide!, r: 0.3 }));
  if (q.name === 'flowerarch') return [-1, 1].map((k) => ({ x: q.x + k * 0.76 * q.s, z: q.z, r: 0.1 }));
  if (LONG[q.name]) { const [l, r] = LONG[q.name]; return [-l, l].map((o) => ({ x: q.x + Math.cos(q.r) * o * q.s, z: q.z - Math.sin(q.r) * o * q.s, r: r * q.s })); }
  if (q.name === 'flowerbed') return [-0.35, 0.35].map((o) => ({ x: q.x + o, z: q.z, r: 0.34 }));
  if (q.name === 'border' || q.name === 'clothesline') { const l = q.name === 'border' ? 0.64 : 1.3; return (q.name === 'border' ? [-l, 0, l] : [-l, l]).map((o) => ({ x: q.x + Math.cos(q.r) * o * q.s, z: q.z - Math.sin(q.r) * o * q.s, r: q.name === 'border' ? 0.36 : 0.14 })); }
  return q.name === 'bed' || q.name === 'picnic' || q.name.startsWith('crop_') ? [] : [{ x: q.x, z: q.z, r: ROUND[q.name] ?? 0.42 }];
}

// ───────────────────────── the street where the player lives ─────────────────────────
/** The middle of its house, and the room around it. */
export const houseOf = (l: Lot): { x: number; z: number } => ({ x: l.x - facing(l) * (DOOR[l.m] ?? 0), z: l.z });
export function roomOf(l: Lot): Room {
  const door = DOOR[l.m] ?? 0, k = facing(l), west = l.left ?? l.half, east = l.half;
  // the one in the west draws the fence between two yards; a house that looks away from us has the west on its right
  const fence = !LOTS.some((o) => o.front === l.front && o.back === l.back && Math.abs(o.x + o.half - (l.x - west)) < 0.1), [left, right] = k > 0 ? [west, east] : [east, west];
  return { left: left - door, right: right + door, front: (l.front - l.z) * k, back: l.back === undefined ? undefined : (l.back - l.z) * k, closed: l.closed, beds: l.mine, rear: k < 0 ? true : undefined, own: k > 0 ? [fence, true] : [true, fence], grows: l.grows, trees: l.trees, beside: l.beside, corner: l.corner };
}
export const mailboxOf = (l: Lot): { x: number; z: number } => { const b = yard(l.m, roomOf(l)).find((p) => p.name === 'mailbox')!, h = houseOf(l), k = facing(l); return { x: h.x + k * b.x, z: h.z + k * b.z }; };
/** The player's beds lie beside the house: the middle of each column, from the gate. The rows are those of every garden. */
const MY_COLS = [-4, -5.6, -7.2, -8.8];
/** Where there are beds: middle, and half its width and depth. Nothing else grows there. */
export const PATCHES: { x: number; z: number; hx: number; hz: number; mine?: true }[] = LOTS.flatMap((l) => {
  const z = l.front + (ROWS[0] + ROWS[3]) / 2;
  if (l.mine) return [{ x: l.x + (MY_COLS[0] + MY_COLS[3]) / 2, z, hx: 3.2, hz: 3.2, mine: l.mine }];
  return l.front - l.z - SIZE[l.m][1] > DEEP ? [-1, 1].map((k) => ({ x: l.x + (k * (COLS[2] + COLS[3])) / 2, z, hx: 1.6, hz: 3.2 })) : [];
});
/** Tilled earth: all of a neighbour's garden, but only the first beds of the player's. The rest is meadow until it is dug. */
export const EARTH = PATCHES.map((p) => (p.mine ? { x: HOME_LOT.x + (MY_COLS[0] + MY_COLS[1]) / 2, z: p.z + PITCH / 2, hx: 1.35, hz: 2.3 } : p));
/** A place in the player's yard, measured from its gate. */
export const inYard = (x: number, z: number): { x: number; z: number } => ({ x: HOME_LOT.x + x, z: HOME_LOT.front + z });
/** A bed in the player's garden. */
export const bedAt = (col: number, row: number): { x: number; z: number } => inYard(MY_COLS[col], ROWS[row]);

// ───────────────────────── the streets of the city ─────────────────────────
const NEXT = [...HOUSES, ...PLOTS];
const ROUNDS = Object.values(CYCLES).map((pts) => [...pts, pts[0]]);
/** What there is for a house at (x, z): half the way to whoever lives next to it, and nearly to the lane in front. */
export function roomAt(x: number, z: number, m: string): Room {
  const [hw, hd] = SIZE[m], ways = LANES.filter((l) => l.length > 2 || Math.abs(l[0][0] - l[1][0]) > 1);
  const found = [ahead(ways, x + (DOOR[m] ?? 0), z + hd), ...[-hw - 1, 0, hw + 1].map((o) => ahead(ROUNDS, x + o, z + hd))].filter((v) => v !== null), way = found.length ? Math.min(...found) : null;
  const side = (k: 1 | -1): number => { const d = Math.min(...NEXT.map((o) => (o.x - x) * k).filter((v, i) => v > 0.5 && Math.abs(NEXT[i].z - z) < 5)); return Math.max(hw + 0.35, Math.min(hw + 1.5, d / 2 - 0.05)); };
  return { left: side(-1), right: side(1), front: Math.max(hd + 1.75, Math.min(hd + 4, way === null ? 9 : way - z - 1.3)) };
}

// The player's farm, south of Daisy Green, as plain numbers: its fence, its ways, the beds, and where what can be built there will stand.
// city.ts draws what is always there; beds belong to the farm module, buildings and animals to the barnyard module. x runs right, z runs towards the camera.
import type { Piece } from './yards';

/** Inside its fence, and where the gate is in the fence at the back. */
export const FARM = { x0: 29, x1: 77, z0: 69, z1: 95, gate: 71 };
/** Half the way through the gate, posts and all. */
const GATE = 1.32;
/** On the farm, or up to `more` metres outside of it? */
export const onFarm = (x: number, z: number, more = 0): boolean => x > FARM.x0 - more && x < FARM.x1 + more && z > FARM.z0 - more && z < FARM.z1 + more;
/** The way across, with everything north of it that is near the gate: tall things stand at the back, so that they hide nothing. */
const MIDDLE = 81.7;
export const FARM_PATHS: [number, number][][] = [
  // from the green through the gate and down to the fence, behind the beds to the hens, and across to the west
  [[FARM.gate, 66.3], [FARM.gate, 93.2]], [[FARM.gate, 72.1], [53.4, 72.1]], [[FARM.gate, MIDDLE], [32, MIDDLE]],
  // to the barn, to the apple trees, to the bees, and around to the pond
  [[40, MIDDLE], [40, 74.3]], [[62.4, MIDDLE], [62.4, 86.4]], [[50.4, MIDDLE], [50.6, 87.4], [47.6, 90.4], [44.6, 90]], [[32, MIDDLE], [31.4, 85.4]],
];

/** From the way in, and from the back: the field grows over to the hens. */
const COLS = [69, 67.4, 65.8, 64.2, 62.6, 61, 59.4, 57.8], ROWS = [73.7, 75.3, 76.9, 78.5];
/** The middle of a bed. */
export const bedAt = (col: number, row: number): { x: number; z: number } => ({ x: COLS[col], z: ROWS[row] });
/** All the ground that beds may take, and the part of it that is dug from the first day on. */
export const FIELD = { x: 63.4, z: 76.1, hx: 6.4, hz: 3.2 }, DUG = { x: 68.2, z: 75.3, hx: 1.35, hz: 2.3 };
/** A board with the name of the farm, painted on the first morning. */
export const SIGN = { x: 69.85, z: 72.75 };
/** Where the farm sells and buys, between the tower and the hens, with its back to the fence: the player's second stall, and a stand with seeds. One stands on the way in front of them. */
export const MARKET = { stall: { x: 64.2, z: 70.35, r: 0 }, seeds: { x: 60.3, z: 70.3, r: 0 } };
/** Water in the far corner; it is one of the WATERS in map.ts. */
export const FARM_POND = { x: 38, z: 89.2, rx: 5, rz: 2.9 };

/** Where something can be built. */
export interface Site {
  x: number; z: number;
  /** half its width and half its depth */
  hw: number; hd: number;
  /** its front, before which one stands to use it */
  at: [number, number];
  /** how high above the ground there is room for a sign */
  top: number;
}
export const SITES = {
  coop: { x: 54.2, z: 70.5, hw: 1.3, hd: 0.8, at: [54.8, 71.8], top: 2.9 },
  hives: { x: 50.6, z: 85.7, hw: 1.9, hd: 0.7, at: [50.6, 86.7], top: 1.9 },
  orchard: { x: 62.4, z: 88, hw: 1.6, hd: 1, at: [62.4, 86.4], top: 3.2 },
  tower: { x: 68.2, z: 70.4, hw: 1.05, hd: 1, at: [68.2, 71.9], top: 5 },
  barn: { x: 40, z: 71.6, hw: 2.15, hd: 1.9, at: [40.3, 74], top: 4.8 },
  greenhouse: { x: 74.4, z: 84.6, hw: 2.25, hd: 1.65, at: [73.2, 87], top: 4 },
  windmill: { x: 74.9, z: 70.9, hw: 1.7, hd: 1.7, at: [73.3, 72.3], top: 6.6 },
} satisfies Record<string, Site>;
export type SiteId = keyof typeof SITES;
/** Kept open for what will be done on the farm one day: no building stands there and nothing important grows there. Middle, and half its width and depth. */
export const OPEN_GROUND: { x: number; z: number; hw: number; hd: number }[] = [
  { x: 33, z: 72.4, hw: 3.2, hd: 2.2 }, { x: 74.3, z: 91.6, hw: 2, hd: 2.4 }, { x: 46.8, z: 71.6, hw: 2.6, hd: 1.8 },
];

/** What one plays on the farm: the meadow with two goals between the way and the pond (its middle, and half its length and width), the fire on the grass, and the rockets at the end of the way to the pond. */
export const PITCH = { x: 39.9, z: 84, hw: 5.7, hd: 1.7 }, FIRE = { x: 53.2, z: 91.5 }, ROCKETS = { x: 45.9, z: 88.3 };

/** The trees of the orchard; the first one is old and was always there. */
export const ORCHARD: [number, number, number][] = [[66.6, 85.2, 1.12], [58.4, 85.4, 0.9], [57, 89.8, 0.92], [61, 91.6, 0.88], [65, 91, 0.94], [68.6, 89, 0.86], [54.6, 86.6, 0.84]];
/** Where the hives stand: the last one comes later. */
export const HIVES: [number, number, number][] = [[49.4, 85.7, 0.2], [51, 85.3, -0.15], [52.2, 86.1, 0.35]];
/** The meadow of the cows, in front of the barn, and where the hens scratch: from x to x, from z to z. */
export const PADDOCK = { x0: 31, x1: 48.4, z0: 75.2, z1: 79.8 }, YARD = { x0: 51.8, x1: 56.2, z0: 73.2, z1: 80.2 };

/** A fence from one place to another, in pieces about two metres long. */
export function fence(name: string, ax: number, az: number, bx: number, bz: number): Piece[] {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2));
  return L < 0.6 ? [] : Array.from({ length: n }, (_, i) => ({ name, x: ax + ((bx - ax) * (i + 0.5)) / n, z: az + ((bz - az) * (i + 0.5)) / n, r: ax === bx ? Math.PI / 2 : 0, s: 1, wide: L / n / 2 }));
}
/** The fence around the cows' meadow, open where the way to the barn goes in. It comes with the barn. */
export const PADDOCK_FENCE: Piece[] = [...fence('fence', 30, 80.6, 38.8, 80.6), ...fence('fence', 41.2, 80.6, 49.4, 80.6), ...fence('fence', 49.4, 73.6, 49.4, 80.6)];

const { x0, x1, z0, z1, gate } = FARM;
const thing = (name: string, x: number, z: number, r = 0, s = 1, dye?: string): Piece => ({ name, x, z, r, s, dye });
/** What is there from the first day on. */
export const FARM_THINGS: Piece[] = [
  ...fence('picket', x0, z0, gate - GATE, z0), ...fence('picket', gate + GATE, z0, x1, z0), ...fence('picket', x0, z1, x1, z1), ...fence('picket', x0, z0, x0, z1), ...fence('picket', x1, z0, x1, z1),
  thing('farmgate', gate, z0), thing('toolshed', 75, 74.4), thing('barrel', 73.3, 75, 0, 0.8), thing('border', 73.4, 69.45, 0, 0.9, '#ff8fb0'),
  // between the shed and the glasshouse: somewhere to sit and look at the beds
  thing('bench', 76.1, 78.4, -Math.PI / 2), thing('hydrangea', 76, 76.8, 0.4, 0.85, '#8fb4f2'), thing('hydrangea', 76, 80, 1.4, 0.85, '#f59ac0'),
  // trees along the back, where they hide nothing
  thing('citytree', 31.2, 70.5, 1, 0.95, '#a9d95a'), thing('blossom', 35.2, 70.3, 2, 0.95, '#ffb3cc'), thing('poplar', 44.4, 70.2, 0, 0.95, '#a9d95a'), thing('citytree', 50.6, 70.3, 3, 0.9, '#8ccb52'),
  thing('poplar', 57.6, 70, 0, 0.9, '#8ccb52'), 
  // around the market: flowers between the two stands, and what came on the cart this morning
  thing('pots', 62.3, 69.8, 0, 0.9, '#ffd24f'), thing('crate1', 66.35, 70.1, 0.25), thing('barrel', 66.55, 69.6, 0, 0.75),
  // by the pond
  thing('bench', 43.9, 91.6, 0.9), thing('blossom', 32.2, 92.6, 1, 0.9, '#ff9fc0'), thing('hydrangea', 44.8, 93.6, 0, 0.9, '#c39cf0'), thing('hydrangea', 31, 90, 1, 0.9, '#8fb4f2'),
  // hay that nobody fetched
  thing('haybale', 47.4, 84, 0.4), thing('haystack', 59.3, 93.4, 0.3), thing('haybale', 57.6, 93.5, 1.2, 0.95), thing('sunflowers', 74.2, 93.9), thing('sunflowers', 75.8, 93.9), thing('sunflowers', 72.8, 93.9),
  thing('hydrangea', 69.6, 94, 0.4, 0.85, '#8fb4f2'),
];
/** What stands on a site as long as nothing can be built there. */
export const STANDINS: Record<SiteId, Piece[]> = {
  coop: [thing('haystack', 54, 70.7), thing('crate2', 55.6, 71.2, 0.4)],
  hives: [thing('hydrangea', 49.6, 85.7, 0.3, 1, '#c39cf0'), thing('flowerbush', 51.6, 85.9, 1)],
  orchard: [thing('picnic', 62.4, 88.2, 0.2)],
  tower: [thing('well', 68.2, 70.4, 0, 0.95)],
  barn: [thing('haybale', 38.8, 71.2, 0.3), thing('haybale', 40.4, 70.7, 1.2), thing('cart', 41.2, 72.9, 0.3, 1, '#e87f9a')],
  greenhouse: [thing('trellis', 73.4, 83.9, 0, 1, '#f59ac0'), thing('trellis', 75.4, 83.9, 0, 1, '#fff0d8'), thing('flowerbush', 74.4, 85.4, 0.6)],
  windmill: [thing('sunflowers', 74, 70.2), thing('sunflowers', 75.8, 70.2), thing('sunflowers', 74.9, 71.3)],
};

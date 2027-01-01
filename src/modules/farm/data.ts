import { PETAL, type Piece } from '../../core/yards';
import type { ItemId } from '../../town/items';

/** `grow`: seconds from watering to ripe. `from`: the first chapter (0-based) in which the seeds are sold. */
export interface Crop { seed: number; grow: number; yield: [number, number]; from: number }
/** A new crop is a line here, an item in town/items.ts, and the models `crop_<id>1` (growing) and `crop_<id>2` (ripe). */
const TABLE = {
  carrot: { seed: 4, grow: 14, yield: [1, 2], from: 0 },
  strawberry: { seed: 8, grow: 22, yield: [2, 3], from: 1 },
  wheat: { seed: 5, grow: 18, yield: [2, 3], from: 2 },
  pumpkin: { seed: 16, grow: 40, yield: [1, 2], from: 6 },
} satisfies Partial<Record<ItemId, Crop>>;
export type CropId = keyof typeof TABLE;
export const CROPS: Record<CropId, Crop> = TABLE;
export const CROP_IDS = Object.keys(CROPS) as CropId[];

/** Beds by the level of the `beds` upgrade, and what each step costs. */
export const BEDS = [6, 9, 12, 16, 20, 24, 28, 32];
export const BED_COSTS = [60, 160, 320, 480, 700, 900, 1200];
/** Column and row of every bed (core/farmland.ts): the first six lie together by the way, then the field grows down to the way across and over to the hens. */
export const LAYOUT = [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2], [2, 0], [2, 1], [2, 2], [0, 3], [1, 3], [2, 3], ...[3, 4, 5, 6, 7].flatMap((c) => [0, 1, 2, 3].map((r) => [c, r]))];
/**
 * What stands where nobody has dug yet. `until`: the level of the `beds` upgrade that needs its place: 1 takes the third column,
 * 2 the row in front, 3 to 7 the other columns. The scarecrow moves house each time.
 */
export const NOOK: (Piece & { from?: number; until: number; wall?: string })[] = [
  ...[[65.9, 75.2], [64.3, 75.2], [64.3, 75.2], [62.7, 75.2], [61.1, 75.2], [59.5, 75.2], [57.9, 75.2]].map(([x, z], i) => ({ name: 'scarecrow', x, z, r: 0.25, s: 1, from: i, until: i + 1 })),
  { name: 'barrow', x: 65.8, z: 77.1, r: 0.4, s: 1, dye: PETAL.red, wall: PETAL.teal, until: 1 },
  { name: 'sunflowers', x: 68.9, z: 78.6, r: 0, s: 1, until: 2 },
  { name: 'sunflowers', x: 67.4, z: 78.6, r: 0, s: 1, until: 2 },
  { name: 'hydrangea', x: 65.9, z: 78.6, r: 0.4, s: 1, dye: PETAL.blue, until: 2 },
  { name: 'haybale', x: 63.9, z: 77.6, r: 0.4, s: 1, until: 3 },
  // nothing tall at the back: the market is behind it
  { name: 'flowerbush', x: 64.2, z: 73.7, r: 0.4, s: 0.85, until: 3 },
  { name: 'flowerbush', x: 62.6, z: 73.7, r: 2, s: 0.85, until: 4 },
  { name: 'hydrangea', x: 62.5, z: 78.5, r: 1.2, s: 0.95, dye: PETAL.pink, until: 4 },
  { name: 'sunflowers', x: 61, z: 78.6, r: 0, s: 1, until: 5 },
  { name: 'hydrangea', x: 61, z: 73.7, r: 2, s: 0.95, dye: PETAL.violet, until: 5 },
  { name: 'haybale', x: 59.6, z: 77.8, r: 1.1, s: 0.95, until: 6 },
  { name: 'flowerbush', x: 59.4, z: 73.7, r: 1.2, s: 0.85, until: 6 },
  { name: 'hydrangea', x: 57.8, z: 78.4, r: 0.6, s: 1, dye: PETAL.yellow, until: 7 },
  { name: 'hydrangea', x: 57.8, z: 73.8, r: 1.6, s: 0.95, dye: PETAL.cream, until: 7 },
];

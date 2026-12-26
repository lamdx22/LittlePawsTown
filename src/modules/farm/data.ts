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

/** Garden beds by the level of the `beds` upgrade. */
export const BEDS = [6, 9, 12, 16];
/** Column and row of every bed (core/yards.ts): the first six lie together near the path, then the garden grows away from the house and at last to the back. */
export const LAYOUT = [[0, 3], [0, 2], [0, 1], [1, 1], [1, 2], [1, 3], [2, 3], [2, 2], [2, 1], [3, 1], [3, 2], [3, 3], [3, 0], [2, 0], [1, 0], [0, 0]];
/**
 * What stands where nobody has dug yet: a corner to rest in, with tall flowers behind it. Measured from the gate, like the beds.
 * `until`: the level of the `beds` upgrade that needs its place: 1 takes the third column, 2 the fourth, 3 the row at the back.
 */
export const NOOK: (Piece & { until: number; wall?: string })[] = [
  { name: 'picnic', x: -7.2, z: -1.75, r: 0.15, s: 0.95, until: 1 },
  { name: 'lilypond', x: -7.2, z: -3.55, r: 0, s: 0.8, until: 1 },
  { name: 'hydrangea', x: -7.05, z: -5.3, r: 0.3, s: 0.95, dye: PETAL.violet, until: 1 },
  { name: 'swing', x: -8.75, z: -4.7, r: 0.22, s: 1, dye: PETAL.teal, until: 2 },
  { name: 'hydrangea', x: -9, z: -3.1, r: 1.2, s: 0.9, dye: PETAL.pink, until: 2 },
  { name: 'hydrangea', x: -8.85, z: -1.6, r: 2, s: 1, dye: PETAL.blue, until: 2 },
  { name: 'trellis', x: -8.7, z: -7.3, r: 0, s: 1, dye: PETAL.pink, until: 3 },
  { name: 'sunflowers', x: -7, z: -7.2, r: 0, s: 1, until: 3 },
  { name: 'trellis', x: -5.35, z: -7.3, r: 0, s: 1, dye: PETAL.cream, until: 3 },
  { name: 'barrow', x: -3.95, z: -6.4, r: 0.15, s: 1, dye: PETAL.red, wall: PETAL.teal, until: 3 },
];

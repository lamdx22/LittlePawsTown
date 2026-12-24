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

import type { ItemId } from '../../town/items';
import { isOn } from '../../town/week';

/** The first chapter (0-based) with fishing. */
export const OPENS = 3;
/** `chance`: out of 1, given the chapter; the last fish takes what is left. `hard`: how it fights, 0 to 1. */
export interface Fish { id: ItemId; hard: number; chance(chapter: number): number }
export const FISH: Fish[] = [
  { id: 'koi', hard: 1, chance: (c) => (c >= 5 ? 0.14 : 0.05) + (isOn('koi') ? 0.2 : 0) },
  { id: 'trout', hard: 0.6, chance: (c) => (c >= 5 ? 0.31 : 0.4) },
  { id: 'minnow', hard: 0.3, chance: () => 1 },
];
/** Seconds to pull once it bites. */
export const BITE = 1.35;

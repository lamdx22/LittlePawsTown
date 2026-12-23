import type { ItemId } from '../../town/items';

/** The first chapter (0-based) in which Truffle lends the stove. */
export const OPENS = 2;
/** `broth`: what the pot looks like. `from`: the first chapter that has it. */
export interface Recipe { out: ItemId; need: Partial<Record<ItemId, number>>; from: number; broth: string }
export const RECIPES: Recipe[] = [
  { out: 'jam', need: { strawberry: 2, sugar: 1 }, from: 2, broth: '#c2294a' },
  { out: 'cake', need: { carrot: 2, wheat: 1, sugar: 1 }, from: 2, broth: '#edc98a' },
  { out: 'stew', need: { trout: 1, carrot: 1 }, from: 3, broth: '#e59a45' },
  { out: 'pie', need: { pumpkin: 1, wheat: 2, sugar: 1 }, from: 6, broth: '#e07b2c' },
];

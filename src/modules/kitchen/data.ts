import type { ItemId } from '../../town/items';

/** The first chapter (0-based) in which Truffle lends the stove, and who may use it from the first day on (town/role.ts). */
export const OPENS = 2, HELPER = 'baker';
/** `broth`: what the pot looks like. `from`: the first chapter that has it. `known`: Truffle's helper can do it from the first day on. */
export interface Recipe { out: ItemId; need: Partial<Record<ItemId, number>>; from: number; known?: true; broth: string }
export const RECIPES: Recipe[] = [
  { out: 'jam', need: { strawberry: 2, sugar: 1 }, from: 2, broth: '#c2294a' },
  { out: 'cake', need: { carrot: 2, wheat: 1, sugar: 1 }, from: 2, known: true, broth: '#edc98a' },
  { out: 'stew', need: { trout: 1, carrot: 1 }, from: 3, broth: '#e59a45' },
  // what the farm gives (kind `yard`) is only in the book once it can be had
  { out: 'tart', need: { apple: 3, wheat: 1, sugar: 1 }, from: 4, broth: '#e8b45c' },
  { out: 'pancakes', need: { egg: 2, milk: 1, wheat: 1 }, from: 6, broth: '#f3dc9a' },
  { out: 'pie', need: { pumpkin: 1, wheat: 2, sugar: 1 }, from: 6, broth: '#e07b2c' },
];

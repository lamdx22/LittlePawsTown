// Everything that can lie in the basket. A new item is one line here and a model called `item_<id>`.
import { phrase } from '../core/words';

export interface Item {
  name: string;
  price: number;
  /** `yard`: what animals and trees on the farm give */
  kind: 'crop' | 'fish' | 'yard' | 'dish' | 'ware';
  /** the first chapter (0-based) in which the town asks for it */
  from: number;
  /** bought for cooking only */
  noSale?: true;
  /** nobody orders it: too rare to promise */
  rare?: true;
}
const TABLE = {
  carrot: { name: 'Carrot', price: 8, kind: 'crop', from: 0 },
  strawberry: { name: 'Strawberry', price: 14, kind: 'crop', from: 1 },
  wheat: { name: 'Wheat', price: 11, kind: 'crop', from: 2 },
  pumpkin: { name: 'Pumpkin', price: 38, kind: 'crop', from: 6 },
  minnow: { name: 'Bluefin minnow', price: 12, kind: 'fish', from: 3 },
  trout: { name: 'Speckled trout', price: 24, kind: 'fish', from: 3 },
  koi: { name: 'Golden koi', price: 65, kind: 'fish', from: 5, rare: true },
  egg: { name: 'Egg', price: 9, kind: 'yard', from: 2 },
  honey: { name: 'Honey', price: 24, kind: 'yard', from: 3 },
  apple: { name: 'Apple', price: 8, kind: 'yard', from: 4 },
  milk: { name: 'Milk', price: 18, kind: 'yard', from: 6 },
  sugar: { name: 'Sugar', price: 5, kind: 'ware', from: 2, noSale: true },
  jam: { name: 'Strawberry jam', price: 40, kind: 'dish', from: 2 },
  cake: { name: 'Carrot cake', price: 46, kind: 'dish', from: 3 },
  pie: { name: 'Pumpkin pie', price: 78, kind: 'dish', from: 6 },
  stew: { name: 'Fish stew', price: 44, kind: 'dish', from: 4 },
  tart: { name: 'Apple tart', price: 56, kind: 'dish', from: 4 },
  pancakes: { name: 'Pancakes', price: 64, kind: 'dish', from: 6 },
} satisfies Record<string, Item>;
export type ItemId = keyof typeof TABLE;
export const ITEMS: Record<ItemId, Item> = TABLE;
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

/** Seeds lie in the basket too, as `seed_<crop>`. */
export const seedOf = (crop: ItemId): string => `seed_${crop}`;
export const label = (id: string): string => (id.startsWith('seed_') ? phrase`${ITEMS[id.slice(5) as ItemId].name} seeds` : ITEMS[id as ItemId].name);

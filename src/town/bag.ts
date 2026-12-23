// Coins and the basket, shared by every module that gives, takes, buys or sells.
import { bonus } from '../core/bonus';
import { slice, touch } from '../core/save';
import { ITEMS, ITEM_IDS } from './items';
import type { ItemId } from './items';
import { count } from './stats';

/** `items`: goods by item id, seeds as `seed_<crop>`. */
export const bag = slice('bag', () => ({ coins: 12, items: {} as Record<string, number> }));

export const has = (id: string): number => bag.items[id] ?? 0;
export function give(id: string, n = 1): void { bag.items[id] = has(id) + n; touch(); }
export function take(id: string, n = 1): boolean {
  if (has(id) < n) return false;
  bag.items[id] -= n;
  if (!bag.items[id]) delete bag.items[id];
  touch();
  return true;
}
/** Coins that count towards "earn coins" goals. */
export function earn(n: number): void { addCoins(n); count('earned', n); }
/** Coins that do not: prizes and money back. */
export function addCoins(n: number): void { bag.coins += n; touch(); }
export function pay(n: number): boolean {
  if (bag.coins < n) return false;
  addCoins(-n);
  return true;
}
/** What a thing is worth to this player. */
export const worth = (id: ItemId): number => Math.round(bonus('price', ITEMS[id].price, id));
/** What the player has that the town would buy or like as a present. */
export const goods = (): ItemId[] => ITEM_IDS.filter((id) => !ITEMS[id].noSale && has(id) > 0);

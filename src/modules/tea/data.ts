// The menu of Clover's tea stand, and how everybody in town likes theirs.
import type { NpcId } from '../../town/people';

export interface Drink {
  name: string;
  /** the tea level (1: one more in the menu) */
  from: number;
  /** how full, out of 1: tea, and milk on top of it */
  tea: number;
  milk?: number;
  berry?: number;
  honey?: number;
  mint?: number;
  pearls?: true;
  shake?: true;
  straw: 'none' | 'thin' | 'wide';
  pay: number;
  /** how it is asked for */
  ask: string;
}
const TABLE = {
  plain: { name: 'Plain tea', from: 1, tea: 0.8, straw: 'none', pay: 12, ask: 'a plain tea' },
  berry: { name: 'Strawberry tea', from: 1, tea: 0.76, berry: 2, shake: true, straw: 'thin', pay: 18, ask: 'a strawberry tea' },
  milk: { name: 'Milk tea with pearls', from: 1, tea: 0.5, milk: 0.3, pearls: true, shake: true, straw: 'wide', pay: 22, ask: 'a milk tea with pearls' },
  honey: { name: 'Honey tea', from: 3, tea: 0.76, honey: 1, shake: true, straw: 'thin', pay: 20, ask: 'a honey tea' },
  mint: { name: 'Mint tea', from: 5, tea: 0.78, mint: 2, straw: 'thin', pay: 21, ask: 'a mint tea' },
  berrymilk: { name: 'Strawberry milk', from: 8, tea: 0.28, milk: 0.46, berry: 2, shake: true, straw: 'thin', pay: 26, ask: 'a strawberry milk tea' },
  sunset: { name: 'Sunset tea', from: 12, tea: 0.72, berry: 1, honey: 1, mint: 1, shake: true, straw: 'thin', pay: 32, ask: 'a sunset tea' },
  cloud: { name: 'Honey cloud', from: 16, tea: 0.34, milk: 0.42, honey: 2, pearls: true, shake: true, straw: 'wide', pay: 36, ask: 'a honey cloud' },
} satisfies Record<string, Drink>;
export type DrinkId = keyof typeof TABLE;
export const DRINKS: Record<DrinkId, Drink> = TABLE;
export const DRINK_IDS = Object.keys(TABLE) as DrinkId[];
/** Everything that can go into a cup by number, and the level that brings it. */
export const EXTRAS = { honey: 3, mint: 5 };

export interface Order { drink: DrinkId; /** cubes: none, one or three */ ice: 0 | 1 | 3 }
/** How somebody likes it best: the first of these that is on the menu. */
export const TASTE: Partial<Record<NpcId, Order[]>> = {
  bear: [{ drink: 'plain', ice: 0 }],
  bunny: [{ drink: 'berry', ice: 1 }],
  mouse: [{ drink: 'milk', ice: 3 }],
  pig: [{ drink: 'honey', ice: 0 }, { drink: 'milk', ice: 0 }],
  fox: [{ drink: 'plain', ice: 3 }],
  dog: [{ drink: 'berry', ice: 3 }],
  frog: [{ drink: 'mint', ice: 3 }, { drink: 'plain', ice: 1 }],
  raccoon: [{ drink: 'milk', ice: 1 }],
  duck: [{ drink: 'berrymilk', ice: 1 }, { drink: 'berry', ice: 0 }],
};
export const iceSays = (o: Order): string => (o.ice === 0 ? 'no ice' : o.ice === 1 ? 'just one ice cube' : 'lots of ice');

/** What they say when it is just right; `usual` when it was remembered without a look in the book. */
export const HAPPY: Partial<Record<NpcId, { good: string; usual: string }>> = {
  bear: { good: 'Hm. Strong, plain, honest. Like a good shelf.', usual: 'You did not even have to ask. That is what makes a regular a regular.' },
  bunny: { good: 'Exactly pink enough! Now back to my bouquets.', usual: 'You remembered that I like to chew on exactly one ice cube? Here, a sticker for your book.' },
  mouse: { good: 'Fourteen pearls. I counted. Fourteen is a very good number.', usual: 'The same number of pearls as last time. You are more reliable than my clock!' },
  pig: { good: 'Mmm. Somebody here knows how to stir.', usual: 'My usual, without a word. I would hire you on the spot.' },
  fox: { good: 'Cold as a hammer in January. Perfect.', usual: 'You know my drink by heart. I will fix that wobbly stool of yours, no charge.' },
  dog: { good: 'Ahoy, that is fruity! The crew will be jealous.', usual: 'My usual! You would make a fine first mate.' },
  frog: { good: 'It tastes like a pond in the shade. That is praise.', usual: 'You remembered. I will hum about it tonight.' },
  raccoon: { good: 'Warm heart, cool cup. Now I can manage the hill.', usual: 'No address needed, and still it arrived. We should both be postmen.' },
  duck: { good: 'Look at that colour! May I dip a brush in it?', usual: 'The same pink as last time! You have a painter\'s eye.' },
};
export const PLEASED = ['Oh, that is lovely!', 'Just how I wanted it. Thank you!', 'I will tell everybody about this place.', 'My paws are happy, and so is the rest of me.'];

/** A shift is this many cups. */
export const CUPS = 3;
/** Out of 1: how far from the line still counts, and what counts as exactly on it. */
export const NEAR = 0.065;
export const EXACT = 0.03;

// Numbers one module owns and others may change. The garden asks for its growing speed; the trade, an upgrade or a
// future festival each change it, and none of them has to know the garden.
export type BonusKey =
  | 'growth'      // how fast crops grow
  | 'sprinkle'    // more than 0: the beds are watered by themselves
  | 'price'       // what an item sells for; `about` is the item
  | 'portions'    // portions out of one pot
  | 'biteWait'    // how long a fish takes to bite
  | 'reelEase'    // size of the net while reeling
  | 'customers'   // how often someone comes to the stall
  | 'tips'        // what guests leave on the counter besides the price; `about` is the shift
  | 'walk';       // the player's walking speed

type Change = (value: number, about: string) => number;
const changes = new Map<BonusKey, Change[]>();

export function addBonus(key: BonusKey, change: Change): void { changes.set(key, [...(changes.get(key) ?? []), change]); }
/** `base` after everybody's changes. */
export const bonus = (key: BonusKey, base: number, about = ''): number => (changes.get(key) ?? []).reduce((v, f) => f(v, about), base);

// The people of the city. Whoever has a house to live in can bring some: the old houses do, and so does everything the player builds.
import type { DistrictId } from '../core/citymap';
import { slot } from '../core/slot';
import { names } from '../core/words';

export interface Resident {
  id: string;
  name: string;
  /** whose parts they are made of, and how far the colours of their clothes are turned */
  kind: string;
  turn: number;
  child: boolean;
  /** a district of the city, the street where the player lives, or the old town */
  district: DistrictId | 'green' | 'old';
  /** the front door */
  door: [number, number];
  /** something only they would say */
  line?: string;
}
export const residents = slot<() => Resident[]>();
export const everyone = (): Resident[] => residents.all().flatMap((f) => f());

const KINDS = ['bunny', 'fox', 'mouse', 'dog', 'sheep', 'frog', 'raccoon', 'duck', 'pig', 'bear'];
/** None of them is also the name of a thing, or it would be translated. */
const NAMES = ['Hazel', 'Oliver', 'Nutmeg', 'Poppy', 'Barley', 'Juniper', 'Toffee', 'Willow', 'Basil', 'Maple', 'Pepper', 'Olive', 'Cocoa', 'Fennel', 'Waffle', 'Ivy', 'Peanut', 'Dahlia', 'Fudge', 'Rosie', 'Acorn', 'Clementine', 'Sprout', 'Luna', 'Crumpet', 'Bonnie', 'Marlo', 'Tansy', 'Button', 'Pearl', 'Rufus', 'Linden', 'Muffin', 'Saffron', 'Teddy', 'Viola', 'Chestnut', 'Nora', 'Pickle', 'Skipper', 'Tilly', 'Bramble', 'Coral', 'Otis', 'Sorrel', 'Penny', 'Figaro', 'Minty', 'Dune', 'Gus', 'Wren', 'Apricot', 'Finn', 'Mabel', 'Thistle', 'Cleo', 'Jules', 'Plum', 'Rowan', 'Birdie'];
names(NAMES);
/** The same number is always the same person. */
export function person(n: number, district: Resident['district'], door: [number, number], line?: string): Resident {
  const kind = KINDS[(n * 7 + 3) % KINDS.length];
  return { id: `r${n}`, name: NAMES[n % NAMES.length], kind, turn: 0.14 + ((n * 0.618034) % 1) * 0.72, child: n % 4 === 3, district, door, line };
}

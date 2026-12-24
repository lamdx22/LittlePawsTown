// Every day of the week has something of its own. It comes back seven days later, so nobody has to be there.
import { place } from '../core/module';
import type { ItemId } from './items';
import { chapter } from './progress';
import { today } from './today';

export interface DayPlan {
  id: string;
  name: string;
  /** what is different today */
  text: string;
  img: string;
  /** the first chapter (0-based) that knows it */
  from: number;
  /** the job that is worth twice the tips */
  shift?: string;
  /** or something to do in town: what it says on the card, and where it leads (a key of some module's `places`) */
  go?: { name: string; at: string };
}
/** From Sunday on. */
export const WEEK: DayPlan[] = [
  { id: 'picnic', name: 'Picnic Sunday', text: 'Presents and chats make friends twice as fast', img: 'giftbox', from: 1, go: { name: 'See the neighbours', at: 'town' } },
  { id: 'tea', name: 'Milk tea Monday', text: 'Double tips at the tea stand', img: 'cup_milk', from: 1, shift: 'tea' },
  { id: 'flowers', name: 'Bouquet Tuesday', text: 'Double tips at the flower cart', img: 'bouquet', from: 1, shift: 'flowers' },
  { id: 'koi', name: 'Golden Wednesday', text: 'The golden koi are out, and they are hungry', img: 'koi', from: 3, go: { name: 'Go fishing', at: 'pond' } },
  { id: 'cake', name: 'Birthday Thursday', text: 'Double tips at the cake table', img: 'cake_party', from: 2, shift: 'cake' },
  { id: 'market', name: 'Market Friday', text: 'Half as many customers again at your stall', img: 'up_stall', from: 1, go: { name: 'Mind your stall', at: 'stall' } },
  { id: 'party', name: 'Street party Saturday', text: 'Everybody is out, and a hello is worth more', img: 'balloon', from: 2, go: { name: 'Stroll through the city', at: 'citizens' } },
];
const CALM: DayPlan = { id: 'calm', name: 'A quiet day', text: 'Nobody is in a hurry', img: 'carrot', from: 0 };

/** 0: Sunday. */
export const weekday = (): number => (today.day + 4) % 7;
export function plan(): DayPlan {
  const p = WEEK[weekday()];
  return p.from <= chapter() && (!p.go || place(p.go.at)) ? p : CALM;
}
/** What a new day makes of a number, for modules that own one. */
export const isOn = (id: string): boolean => plan().id === id;

/** Something else to do that is not a shift, for every day. `item`: the picture is a thing from the basket. */
export const PASTIMES: { name: string; text: string; img: ItemId | 'rod' | 'up_stall'; at: string; from: number }[] = [
  { name: 'Tend the garden', text: 'Plant, water, harvest', img: 'carrot', at: 'farm', from: 0 },
  { name: 'Mind your stall', text: 'Sell what you grew and cooked', img: 'up_stall', at: 'stall', from: 0 },
];

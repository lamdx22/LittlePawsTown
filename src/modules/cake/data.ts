// Who has something to celebrate, and what has to be on the cake.
import type { IcingId, ToppingId } from '../../town/made';

export interface CakeOrder {
  id: string;
  /** the cake level (1: the first day) */
  from: number;
  ask: string;
  icing?: IcingId;
  /** at least so many; of candles exactly so many */
  wants: { t: ToppingId; n: number }[];
  /** it is a clock: four marks, and two hands to turn */
  clock?: true;
  thanks: string;
  pay: number;
}
export const FIRST: CakeOrder = {
  id: 'ferry', from: 1, icing: 'cream', wants: [{ t: 'strawberry', n: 3 }], pay: 26,
  ask: 'Ahoy! My ferry has its birthday today. Vanilla cream and three strawberries, please.', thanks: 'The crew will salute it. The crew is me.',
};
/** For the day the train comes: what Pip drew on the napkin. */
export const CLOCK: CakeOrder = {
  id: 'clock', from: 1, wants: [], clock: true, pay: 36,
  ask: 'Can a cake be a clock? Mum always looks at the time first, and then at me. Truffle says: with chocolate hands, everybody will want to eat the time.',
  thanks: '',
};
export const CLOCK_THANKS = { town: 'Four minutes to four. That is our clock, all right!', train: 'Four on the dot, like on the ticket. This year I will look at the cake.' };
export const ORDERS: CakeOrder[] = [
  FIRST,
  { id: 'one', from: 1, icing: 'berry', wants: [{ t: 'candle', n: 1 }, { t: 'cookie', n: 3 }], pay: 30, ask: 'My little nephew turns one! Something pink, one candle, and three star cookies. He eats stars.', thanks: 'One candle! He will need all day to blow it out.' },
  { id: 'garden', from: 1, icing: 'cream', wants: [{ t: 'carrot', n: 5 }], pay: 28, ask: 'For the garden club: vanilla, with five slices of carrot. We vote on everything, and carrots won.', thanks: 'The club will vote on who gets the first slice. It will be me.' },
  { id: 'four', from: 1, icing: 'berry', wants: [{ t: 'candle', n: 4 }, { t: 'strawberry', n: 3 }], pay: 34, ask: 'Four candles for four years, on strawberry cream, with strawberries. She is very sure about strawberries.', thanks: 'Strawberries on strawberries. She will be sure that you are the best baker in town.' },
  { id: 'surprise', from: 1, wants: [{ t: 'cookie', n: 4 }, { t: 'carrot', n: 2 }], pay: 30, ask: 'It is a surprise party, and the surprise is that I forgot to bake. Four cookies, two carrots, any cream you like!', thanks: 'You just saved a party. Shh, nobody knows!' },
  { id: 'pond', from: 3, icing: 'mint', wants: [{ t: 'strawberry', n: 4 }], pay: 36, ask: 'As green as the pond, please, with four strawberries. They are the boats.', thanks: 'A pond one can eat. I am going to hum about this for a week.' },
  { id: 'choc', from: 3, icing: 'cream', wants: [{ t: 'choc', n: 6 }], pay: 36, ask: 'Vanilla with six drops of chocolate. Not five. I will count them on the way home.', thanks: 'Four, five, six. A person of your word!' },
  { id: 'moving', from: 5, icing: 'choc', wants: [{ t: 'cookie', n: 3 }, { t: 'choc', n: 3 }], pay: 44, ask: 'We have moved in, and nobody can find the plates. Chocolate all over, please, with cookies and drops. We eat standing.', thanks: 'Our first cake in the new house. Come by, there may be plates soon.' },
  { id: 'spring', from: 5, icing: 'mint', wants: [{ t: 'flower', n: 5 }], pay: 44, ask: 'I want to bring the spring inside. Mint cream and five sugar flowers!', thanks: 'It looks like the meadow behind the school. Nobody will dare to cut it.' },
  { id: 'eight', from: 7, icing: 'choc', wants: [{ t: 'candle', n: 8 }, { t: 'flower', n: 2 }], pay: 52, ask: 'Eight years married! Eight candles on chocolate, and two flowers in the middle, close together.', thanks: 'Two flowers, close together. That is us, on a good day.' },
];
/** A shift is this many cakes. */
export const CAKES = 2;
/** So many can lie on one cake. */
export const MOST = 14;
/** Taps while stirring; how wide the green is, in radians; how fast the whisk goes around. */
export const STIR = { taps: 3, green: 0.95, speed: 2.7 };
export const BAKE = 3.4;

// The first days: a handful of small jobs with a prize each, another list for every trade. They teach the game while it is played.
import type { Step } from './data';
import { did } from './data';

/** `of`: a counter (town/stats.ts), and how often. `prize`: 'coins' or something for the basket, and how much of it. */
export interface Mission extends Step { name: string; of: [string, number]; prize: [string, number] }

/** What everybody learns, whatever they do. */
const walk: Mission = { id: 'walk', in: 0, who: 'bunny', img: 'face_bunny', name: 'Take a few steps', of: ['strolled', 1], prize: ['coins', 2], text: 'Drag anywhere to walk, or tap the spot you want to go to. Try it!', done: did('strolled') };
const hello: Mission = { id: 'hello', in: 0, who: 'bunny', img: 'face_bunny', at: 'town', name: 'Say hello to a neighbour', of: ['talked', 1], prize: ['coins', 5], text: 'The garden can do without you for a moment. Follow the paw prints, and press Talk. Everybody here has a story.', done: did('talked') };
const gift: Mission = { id: 'gift', in: 0, who: 'raccoon', img: 'giftbox', name: 'Open today\'s gift', of: ['gifts', 1], prize: ['coins', 5], text: 'Psst! Press the present at the top: it is the page of your day. There is a gift on it, and whatever the town is up to.', done: did('gifts') };

/** By trade. Whoever has none gets the first list. */
export const MISSIONS: Record<string, Mission[]> = {
  farmer: [
    walk,
    { id: 'plant', in: 0, who: 'bunny', img: 'seed_carrot', at: 'farm', name: 'Plant three beds', of: ['planted', 3], prize: ['seed_carrot', 2], text: 'Stand at an empty bed and press Plant. Keep holding, and you do one after the other.', done: did('planted:3', 'harvest:4') },
    { id: 'water', in: 0, who: 'bunny', img: 'can', at: 'farm', name: 'Water them', of: ['watered', 3], prize: ['coins', 5], text: 'Dry seeds only sleep. Press Water at every bed you planted, and look at them wake up.', done: did('watered:3', 'harvest:4') },
    hello,
    { id: 'harvest', in: 0, who: 'bunny', img: 'carrot', at: 'farm', name: 'Pick four carrots', of: ['harvest', 4], prize: ['coins', 5], text: 'Now the garden works for you. When the carrots are big and wobble, press Harvest. Then plant again!', done: did('harvest:4') },
    { id: 'stock', in: 0, who: 'bear', img: 'up_stall', at: 'stall', name: 'Lay out your stall', of: ['stocked', 1], prize: ['coins', 5], text: 'Bring the carrots to your stall on Market Square, right behind your house. Press Your stall, then tap the carrots to lay them on a tray.', done: did('stocked', 'sold') },
    { id: 'sell', in: 0, who: 'bear', img: 'coins', at: 'stall', name: 'Sell three carrots', of: ['sold', 3], prize: ['coins', 10], text: 'Now let them look. Neighbours come by on their own. A fair price sells well, a high price only now and then.', done: did('sold:3') },
    { id: 'seeds', in: 0, who: 'bear', img: 'seed_carrot', at: 'shop', name: 'Buy seeds from Bruno', of: ['bought', 1], prize: ['seed_carrot', 2], text: 'Running out of seeds? I sell them, right in front of the red roof. Stand next to me and press Store.', done: did('bought') },
    gift,
  ],
};
/** For whoever has done all of them. */
export const SETTLED: { text: string; coins: number; gifts: [string, number][] } = { text: 'All settled in! 30 coins and 3 strawberry seeds, from the whole street', coins: 30, gifts: [['seed_strawberry', 3]] };

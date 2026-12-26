// The first days: a handful of small jobs with a prize each, another list for every trade. They teach the game while it is played.
import type { Step } from './data';
import { did } from './data';

/** `of`: a counter (town/stats.ts), and how often. `prize`: 'coins' or something for the basket, and how much of it. */
export interface Mission extends Step { name: string; of: [string, number]; prize: [string, number]; /** another place it depends on, like `at` */ needs?: string }

/** What everybody learns, whatever they do. */
const walk: Mission = { id: 'walk', in: 0, who: 'bunny', img: 'face_bunny', name: 'Take a few steps', of: ['strolled', 1], prize: ['coins', 2], text: 'Drag anywhere to walk, or tap the spot you want to go to. Try it!', done: did('strolled') };
const hello: Mission = { id: 'hello', in: 0, who: 'bunny', img: 'face_bunny', at: 'town', name: 'Say hello to a neighbour', of: ['talked', 1], prize: ['coins', 5], text: 'The farm can do without you for a moment. Follow the paw prints, and press Talk. Everybody here has a story.', done: did('talked') };
const gift: Mission = { id: 'gift', in: 0, who: 'raccoon', img: 'giftbox', name: 'Open today\'s gift', of: ['gifts', 1], prize: ['coins', 5], text: 'Psst! Press the present at the top: it is the page of your day. There is a gift on it, and whatever the town is up to.', done: did('gifts') };

/** The farm and the stall belong to everybody's first days. A list says it in its own words where that helps. */
const plant: Mission = { id: 'plant', in: 0, who: 'bunny', img: 'seed_carrot', at: 'farm', name: 'Plant three beds', of: ['planted', 3], prize: ['seed_carrot', 2], text: 'Your farm is across the street, behind Daisy Green. Stand at an empty bed there and press Plant. Keep holding, and you do one after the other.', done: did('planted:3', 'harvest:4') };
const water: Mission = { id: 'water', in: 0, who: 'bunny', img: 'can', at: 'farm', name: 'Water them', of: ['watered', 3], prize: ['coins', 5], text: 'Dry seeds only sleep. Press Water at every bed you planted, and look at them wake up.', done: did('watered:3', 'harvest:4') };

/** By trade. Whoever has none gets the first list. */
export const MISSIONS: Record<string, Mission[]> = {
  farmer: [
    walk, plant, water, hello,
    { id: 'harvest', in: 0, who: 'bunny', img: 'carrot', at: 'farm', name: 'Pick four carrots', of: ['harvest', 4], prize: ['coins', 5], text: 'Now the farm works for you. When the carrots are big and wobble, press Harvest. Then plant again!', done: did('harvest:4') },
    { id: 'stock', in: 0, who: 'bear', img: 'up_stall', at: 'stall', name: 'Lay out your stall', of: ['stocked', 1], prize: ['coins', 5], text: 'Bring the carrots to your stall on Market Square, right behind your house. Press Your stall, then tap the carrots to lay them on a tray.', done: did('stocked', 'sold') },
    { id: 'sell', in: 0, who: 'bear', img: 'coins', at: 'stall', name: 'Sell three carrots', of: ['sold', 3], prize: ['coins', 10], text: 'Now let them look. Neighbours come by on their own. A fair price sells well, a high price only now and then.', done: did('sold:3') },
    { id: 'seeds', in: 0, who: 'bear', img: 'seed_carrot', at: 'shop', name: 'Buy seeds from Bruno', of: ['bought', 1], prize: ['seed_carrot', 2], text: 'Running out of seeds? I sell them, right in front of the red roof. Stand next to me and press Store.', done: did('bought') },
    gift,
  ],
  tea: [
    walk,
    { id: 'cups', in: 0, who: 'sheep', img: 'cup_berry', at: 'teastand', name: 'Serve three guests', of: ['served_tea', 3], prize: ['coins', 5], text: 'My stand is on the square behind your house. Press Serve tea: every guest holds up a card, and you make what is on it.', done: did('served_tea:3') },
    { ...hello, text: 'The kettle needs a rest, too. Look around, go up to somebody, and press Talk. Your guests have stories, dear.', who: 'sheep' },
    { ...plant, text: 'Now for your own farm, behind Daisy Green! Stand at an empty bed and press Plant. Keep holding, and you do one after the other.' },
    water,
    { id: 'usual', in: 0, who: 'sheep', img: 'teabook', at: 'teastand', name: 'Serve three more', of: ['served_tea', 6], prize: ['coins', 10], text: 'Mochi is back, and all she says is “the usual”. Do you remember what it was? If not, have a look in the book. Your carrots grow meanwhile.', done: did('served_tea:6') },
    { id: 'harvest', in: 0, who: 'bunny', img: 'carrot', at: 'farm', name: 'Harvest three beds', of: ['harvest', 3], prize: ['coins', 5], text: 'The farm was busy while you were pouring. When something is big and wobbles, press Harvest. Then plant again!', done: did('harvest:3') },
    { id: 'sell', in: 0, who: 'bear', img: 'up_stall', at: 'stall', name: 'Sell three carrots', of: ['sold', 3], prize: ['coins', 10], text: 'Your Grandpa\'s stall is yours, too. Press Your stall and tap the carrots to lay them on a tray. Neighbours come by on their own.', done: did('sold:3') },
    gift,
  ],
  baker: [
    walk,
    { id: 'cakes', in: 0, who: 'pig', img: 'cake_party', at: 'caketable', name: 'Bake two cakes', of: ['served_cake', 2], prize: ['coins', 5], text: 'My cake table is beside the kitchen, across the square. Press Bake a cake: stir, wait for the oven, and put on what they wished for.', done: did('served_cake:2') },
    { ...hello, text: 'Flour in your whiskers already! Go and show it to somebody: walk up to them and press Talk.', who: 'pig' },
    { ...plant, text: 'A carrot cake needs carrots, and your farm is behind Daisy Green! Stand at an empty bed and press Plant. Keep holding, and you do one after the other.' },
    water,
    { id: 'flour', in: 0, who: 'bear', img: 'sugar', at: 'shop', needs: 'kitchen', name: 'Buy sugar and wheat', of: ['got_flour', 1], prize: ['coins', 5], text: 'Baking today? I have sugar and wheat, one of each will do. Stand next to me and press Store.', done: did('got_flour', 'cooked') },
    { id: 'harvest', in: 0, who: 'bunny', img: 'carrot', at: 'farm', name: 'Harvest two beds', of: ['harvest', 2], prize: ['seed_carrot', 2], text: 'The carrots grew while you were shopping. When one is big and wobbles, press Harvest. Then plant again!', done: did('harvest:2') },
    { id: 'bake', in: 0, who: 'pig', img: 'cake', at: 'kitchen', name: 'Bake a carrot cake', of: ['cooked_cake', 1], prize: ['coins', 10], text: 'Two carrots, one wheat, one sugar. Press Cook at my stove, and tap when the spoon is over the green. Good stirring makes more pieces.', done: did('cooked_cake', 'cooked:2') },
    { id: 'sell', in: 0, who: 'bear', img: 'up_stall', at: 'stall', needs: 'kitchen', name: 'Sell a piece of cake', of: ['sold_cooked', 1], prize: ['coins', 10], text: 'Your Grandpa\'s stall is yours, too. Press Your stall and tap the cake to lay it on a tray. Somebody will follow the smell.', done: did('sold_cooked') },
    gift,
  ],
};
/** For whoever has done all of them. */
export const SETTLED: { text: string; coins: number; gifts: [string, number][] } = { text: 'All settled in! 30 coins and 3 strawberry seeds, from the whole street', coins: 30, gifts: [['seed_strawberry', 3]] };

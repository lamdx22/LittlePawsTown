// What a new day brings. The calendar waits for the player: a missed day never costs a gift.
import type { ItemId } from '../../town/items';

/** One gift a day, seven in a row, then from the start again.. */
export interface Gift { name: string; img: string; coins?: number; items?: Record<string, number> }
export const GIFTS: Gift[] = [
  { name: 'Coins', img: 'coins', coins: 25 },
  { name: 'Carrot seeds', img: 'seed_carrot', items: { seed_carrot: 6 } },
  { name: 'Coins', img: 'coins', coins: 45 },
  { name: 'Berry seeds', img: 'seed_strawberry', items: { seed_strawberry: 5 } },
  { name: 'Fresh wheat', img: 'wheat', items: { wheat: 6 } },
  { name: 'Coins', img: 'coins', coins: 80 },
  { name: 'The big box', img: 'giftbox', coins: 120, items: { seed_pumpkin: 3, jam: 2 } },
];
/** Coins on top for every day in a row, up to so many days. */
export const ROW = { each: 3, most: 10 };

/** Small jobs on the notice board. `stat`: what is counted; `at`: the place that has to exist, and where "Show me" leads. */
export interface Job { id: string; from: number; stat: string; n: number; text: string; img: string; at: string }
export const JOBS: Job[] = [
  { id: 'harvest', from: 1, stat: 'harvest', n: 8, text: 'Harvest 8 crops', img: 'carrot', at: 'farm' },
  { id: 'berries', from: 1, stat: 'harvest_strawberry', n: 6, text: 'Harvest 6 strawberries', img: 'strawberry', at: 'farm' },
  { id: 'water', from: 1, stat: 'watered', n: 6, text: 'Water 6 beds', img: 'can', at: 'farm' },
  { id: 'sell', from: 1, stat: 'sold', n: 6, text: 'Sell 6 things at your stall', img: 'up_stall', at: 'stall' },
  { id: 'talk', from: 1, stat: 'talked', n: 3, text: 'Chat with 3 neighbours', img: 'face_bunny', at: 'town' },
  { id: 'deliver', from: 1, stat: 'delivered', n: 2, text: 'Fill 2 orders', img: 'face_mouse', at: 'order' },
  { id: 'gift', from: 1, stat: 'gifted', n: 1, text: 'Give someone a present', img: 'giftbox', at: 'town' },
  { id: 'find', from: 1, stat: 'found', n: 2, text: 'Find 2 keepsakes', img: 'find_shell', at: 'finds' },
  { id: 'cook', from: 2, stat: 'cooked', n: 3, text: 'Cook 3 portions', img: 'stew', at: 'kitchen' },
  { id: 'jam', from: 2, stat: 'cooked_jam', n: 2, text: 'Cook 2 jars of jam', img: 'jam', at: 'kitchen' },
  { id: 'fish', from: 3, stat: 'caught', n: 2, text: 'Catch 2 fish', img: 'trout', at: 'pond' },
  { id: 'earn', from: 4, stat: 'earned', n: 150, text: 'Earn 150 coins', img: 'coins', at: 'stall' },
  { id: 'greet', from: 2, stat: 'greeted', n: 3, text: 'Say hello to 3 people in the city', img: 'face_sheep', at: 'citizens' },
  { id: 'ride', from: 2, stat: 'rides', n: 1, text: 'Take the little train', img: 'train', at: 'station' },
  { id: 'fly', from: 5, stat: 'flights', n: 1, text: 'Fly in the balloon', img: 'balloon', at: 'balloon' },
  { id: 'gather', from: 5, stat: 'gathered', n: 6, text: 'Collect 6 things your farm gives', img: 'egg', at: 'produce' },
  { id: 'serve', from: 1, stat: 'served_tea', n: 3, text: 'Serve tea to 3 guests', img: 'cup_berry', at: 'teastand' },
  { id: 'bouquet', from: 1, stat: 'served_flowers', n: 1, text: 'Tie a bouquet', img: 'bouquet', at: 'flowercart' },
  { id: 'bake', from: 2, stat: 'served_cake', n: 1, text: 'Decorate a cake', img: 'cake_party', at: 'caketable' },
  { id: 'pumpkin', from: 6, stat: 'harvest_pumpkin', n: 3, text: 'Harvest 3 pumpkins', img: 'pumpkin', at: 'farm' },
];
export const JOBS_A_DAY = 3;
/** What a job pays, and the box for all three, by chapter from 0. */
export const jobPay = (chapter: number): number => 12 + chapter * 6;
export const allPay = (chapter: number): number => 35 + chapter * 15;
/** The seeds in that box. */
export const boxSeed = (chapter: number): string => (chapter >= 6 ? 'seed_pumpkin' : chapter >= 3 ? 'seed_wheat' : 'seed_strawberry');

/** Today's favourite sells for so much more. */
export const CRAZE = 1.5;
export const CRAZE_SAYS: Partial<Record<ItemId, string>> = {
  carrot: 'Everybody has soup on the stove today.', strawberry: 'It is a day for picnics.', wheat: 'The whole street is baking bread.', pumpkin: 'Lantern carving in the square!',
  minnow: 'Pip has the ferry crew for lunch.', trout: 'It is Friday somewhere.', jam: 'Pancakes for breakfast, all over town.', cake: 'It is somebody\'s birthday. We forgot whose.', pie: 'It smells of autumn, and now they all want pie.', stew: 'A cool wind today. Everybody wants something warm.',
  egg: 'Breakfast all day long, by popular demand.', apple: 'An apple a day, says the doctor. Today is the day.', honey: 'Half the town has a sore throat. The other half wants some, too.', milk: 'Everybody ran out of milk at once.',
  tart: 'Three aunts are visiting three nephews.', pancakes: 'Somebody dreamt of pancakes and told everybody.',
};

/** Who says good morning on a new day. */
export const MORNING: [string, string][] = [
  ['bunny', 'Good morning! I put your gift behind the gift button. And I looked at your farm: it missed you.'],
  ['raccoon', 'Morning! Parcel for you, behind the gift button. It rattles. I did not shake it. Much.'],
  ['frog', 'Good morning, good morning! It is a new day, there is a new gift, and I have a new song.'],
  ['mouse', 'Good morning. Fresh notices are on the board, and your gift is ready. I put it down in the schedule.'],
  ['duck', 'You are back! I kept your place in the picture. Your gift of the day is waiting at the top.'],
];

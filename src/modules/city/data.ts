// What can be built in the city, what it costs and does, and how a hamlet becomes a city.
import type { DistrictId } from '../../core/citymap';
import type { BonusKey } from '../../core/bonus';
import type { ItemId } from '../../town/items';

export interface Building {
  name: string;
  /** home: as many as you like. shop: one of each. mark: only on its own plot. */
  kind: 'home' | 'shop' | 'mark';
  text: string;
  cost: number;
  /** what has to be brought along with the coins */
  goods?: Partial<Record<ItemId, number>>;
  /** seconds until it stands */
  time: number;
  /** coins an hour */
  rent: number;
  /** what it does for the player: a number from core/bonus.ts, times so much; `about`: only for these goods */
  perk?: { key: BonusKey; by: number; about?: ItemId[] };
  /** What whoever moves in says. */
  line?: string;
}
export const BUILDINGS: Record<string, Building> = {
  cottage: { name: 'Cottage', kind: 'home', text: 'Small, round and warm', cost: 60, time: 30, rent: 4 },
  cottage2: { name: 'Garden house', kind: 'home', text: 'A porch and room for boots', cost: 95, time: 90, rent: 6 },
  townhouse: { name: 'Timber house', kind: 'home', text: 'Two floors and flower boxes', cost: 150, time: 240, rent: 9 },
  tallhouse: { name: 'Tower house', kind: 'home', text: 'Three floors, one good view', cost: 210, time: 420, rent: 12 },
  florist: { name: 'Flower shop', kind: 'shop', text: 'Everything grows 5% faster', cost: 170, goods: { strawberry: 4 }, time: 180, rent: 8, perk: { key: 'growth', by: 1.05 }, line: 'I talk to the flowers. The tulips are very good listeners, the roses interrupt.' },
  bakery: { name: 'Bakery', kind: 'shop', text: 'Cakes, pies and wheat sell for 15% more', cost: 230, goods: { wheat: 4 }, time: 300, rent: 10, perk: { key: 'price', by: 1.15, about: ['cake', 'pie', 'wheat'] }, line: 'I get up at four. At five the whole street gets up, too. That is the smell.' },
  cafe: { name: 'Café', kind: 'shop', text: 'Jam and strawberries sell for 15% more', cost: 250, goods: { jam: 2 }, time: 360, rent: 10, perk: { key: 'price', by: 1.15, about: ['jam', 'strawberry'] }, line: 'One table by the window, one in the sun, and one for whoever wants to be left alone.' },
  bookshop: { name: 'Bookshop', kind: 'shop', text: '10% more customers at your stall', cost: 260, goods: { carrot: 6 }, time: 360, rent: 10, perk: { key: 'customers', by: 1.1 }, line: 'You may read a book here and put it back. Most people buy the second one.' },
  inn: { name: 'Inn', kind: 'shop', text: '15% more customers at your stall', cost: 360, goods: { stew: 2 }, time: 600, rent: 16, perk: { key: 'customers', by: 1.15 }, line: 'Nine beds, nine pillows, and one bear who needs three of them.' },
  carousel: { name: 'Carousel', kind: 'mark', text: '15% more customers, and music', cost: 420, goods: { strawberry: 8 }, time: 480, rent: 14, perk: { key: 'customers', by: 1.15 } },
  greenhouse: { name: 'Glasshouse', kind: 'mark', text: 'Everything grows 15% faster', cost: 480, goods: { carrot: 10 }, time: 480, rent: 10, perk: { key: 'growth', by: 1.15 } },
  lighthouse: { name: 'Lighthouse', kind: 'mark', text: 'Fish bite 25% sooner', cost: 560, goods: { trout: 2 }, time: 600, rent: 14, perk: { key: 'biteWait', by: 0.75 } },
  teahouse: { name: 'Tea house', kind: 'mark', text: 'All your cooking sells for 10% more', cost: 620, goods: { cake: 2 }, time: 600, rent: 16, perk: { key: 'price', by: 1.1, about: ['jam', 'cake', 'pie', 'stew'] } },
  observatory: { name: 'Observatory', kind: 'mark', text: 'Everything sells for 8% more', cost: 780, goods: { pie: 2 }, time: 600, rent: 20, perk: { key: 'price', by: 1.08 } },
};
/** Every home brings so many more customers, up to so many homes. */
export const HOMELY = { each: 0.01, most: 20 };
/** Each building makes the next one so much dearer. */
export const DEARER = 0.05;
/** The very first one is quick, so that one sees how it goes. */
export const FIRST = 15;
/** Rent waits for so many hours. */
export const RENT_HOURS = 10;
export const REPAINT = 15;

/** `at`: so many finished buildings. */
export interface Rank { name: string; at: number; coins: number; opens?: DistrictId[]; text: string }
export const RANKS: Rank[] = [
  { name: 'Hamlet', at: 0, coins: 0, opens: ['garden'], text: 'Riverside Gardens has room for you' },
  { name: 'Village', at: 3, coins: 60, opens: ['market', 'meadow'], text: 'Market Square and Buttercup Row have plots for sale' },
  { name: 'Township', at: 7, coins: 150, opens: ['harbour'], text: 'You can build in the Harbour' },
  { name: 'Town', at: 12, coins: 300, opens: ['blossom'], text: 'You can build in Blossom Park' },
  { name: 'Big town', at: 17, coins: 500, opens: ['maple'], text: 'You can build on Maple Hill' },
  { name: 'City', at: 24, coins: 1000, text: 'The city of little paws' },
];
/** Colours to choose from, besides those of the street. */
export const ROOFS = ['#e0664a', '#e8a942', '#6aa862', '#4a90c4', '#9a76c4', '#d8718f', '#3f8fa6', '#a8644a'];
export const WALLS = ['#fff4dc', '#ffdcc2', '#f9e8a8', '#dcecd2', '#d4e8ea', '#e8def4', '#ffd9dc', '#f3efe8'];

// What can be built on the farm besides beds: what it costs, what it does, and how often it gives something.
import type { BonusKey } from '../../core/bonus';
import type { SiteId } from '../../core/farmland';
import type { ItemId } from '../../town/items';
import type { Step } from '../../town/works';

export interface Barn {
  steps: Step[];
  /** the models its picture is made of, after each step */
  look: string[][];
  /** what it gives, a piece every so many seconds, and how many of them wait for the player; one entry per step */
  gives?: { item: ItemId; every: number[]; keeps: number[] };
  /** or what it does for the player: a number from core/bonus.ts, times so much; `about`: only for these goods */
  perk?: { key: BonusKey; by: number; about?: ItemId[] };
}
/** One line per place in `SITES` (core/farmland.ts), in the order they come into the story. */
export const BARNS: Record<SiteId, Barn> = {
  coop: {
    steps: [
      { name: 'Chicken coop', text: 'Three hens, and an egg every 40 seconds', cost: 90, goods: { carrot: 4 }, time: 60, from: 2, ready: 'The hens have moved in. They have already told each other everything.' },
      { name: 'A longer perch', text: 'Two more hens: eggs come sooner, and ten of them keep', cost: 240, goods: { wheat: 6 }, time: 180, from: 5, ready: 'Two more hens, and they brought the children!' },
    ],
    look: [['coop'], ['hen']],
    gives: { item: 'egg', every: [40, 25], keeps: [6, 10] },
  },
  hives: {
    steps: [
      { name: 'Beehives', text: 'A jar of honey every 90 seconds', cost: 140, goods: { strawberry: 3 }, time: 90, from: 3, ready: 'The bees are in. They know every flower on Daisy Green by name.' },
      { name: 'A third hive', text: 'Honey comes sooner, and five jars keep', cost: 320, goods: { sugar: 3 }, time: 240, from: 7, ready: 'A third hive! It hums a little lower than the others.' },
    ],
    look: [['beehive'], ['beehive']],
    gives: { item: 'honey', every: [90, 60], keeps: [3, 5] },
  },
  orchard: {
    steps: [{ name: 'Orchard', text: 'Six young trees around the old one, and an apple every 30 seconds', cost: 170, time: 120, from: 4, ready: 'The old apple tree has company. It stands up straighter already.' }],
    look: [['appletree']],
    gives: { item: 'apple', every: [30], keeps: [8] },
  },
  tower: {
    steps: [{ name: 'Water tower', text: 'Waters your beds as soon as something is planted', cost: 260, time: 240, from: 5, ready: 'From now on the beds water themselves. Your can may have a holiday.' }],
    look: [['watertower']],
    perk: { key: 'sprinkle', by: 1 },
  },
  barn: {
    steps: [
      { name: 'Barn', text: 'A cow called Buttercup, and milk every 75 seconds', cost: 360, goods: { wheat: 8 }, time: 300, from: 6, ready: 'The barn stands, and Buttercup has had a look at every corner of it.' },
      { name: 'A second cow', text: 'Clementine: milk comes twice as fast, and six bottles keep', cost: 520, goods: { apple: 6 }, time: 300, from: 9, ready: 'Clementine is here. Buttercup shows her where the good grass is.' },
    ],
    look: [['barn'], ['cow_body', 'cow_head']],
    gives: { item: 'milk', every: [75, 38], keeps: [3, 6] },
  },
  greenhouse: {
    steps: [{ name: 'Glasshouse', text: 'Everything grows 20% faster', cost: 480, goods: { strawberry: 8 }, time: 360, from: 7, ready: 'The glasshouse is up. It is summer in there, all year round.' }],
    look: [['greenhouse']],
    perk: { key: 'growth', by: 1.2 },
  },
  windmill: {
    steps: [{ name: 'Windmill', text: 'Wheat and whatever you bake with it sell for 15% more', cost: 560, goods: { wheat: 10 }, time: 480, from: 8, ready: 'The mill turns! You can see it from the harbour.' }],
    look: [['windmill_body', 'windmill_blades']],
    perk: { key: 'price', by: 1.15, about: ['wheat', 'cake', 'pie', 'pancakes', 'tart'] },
  },
};
/** The colours of the hens, and how many there are after each step; the chicks come with the second. */
export const HENS = { feathers: ['#fff4dc', '#d98f52', '#8a6248', '#f0c274', '#6b5a58'], many: [0, 3, 5], chicks: 3 };
/** The names of the cows. */
export const NAMES = ['Buttercup', 'Clementine'];

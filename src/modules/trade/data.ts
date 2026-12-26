// The trades: what they change, what the first morning tries out, and what is said.
import type { BonusKey } from '../../core/bonus';
import { ITEMS } from '../../town/items';
import type { ItemId } from '../../town/items';
import type { NpcId } from '../../town/people';

export type Said = [NpcId, string];
export interface Trade {
  name: string;
  text: string;
  /** a picture */
  icon: string;
  /** the first job, as it stands on the card */
  job: string;
  /** where one goes after the first morning */
  out: string;
  /** a place it cannot do without: the trade is not offered while that module is off */
  needs?: string;
  changes: Partial<Record<BonusKey, (value: number, about: string) => number>>;
}
/** A new trade is one entry here, and something to try in morning.ts. */
const TABLE = {
  farmer: { name: 'Farmer', text: 'Crops grow a third faster', icon: 'carrot', job: 'Water three beds', out: 'To the farm', changes: { growth: (v) => v * 1.34 } },
  tea: { name: 'Tea maker', text: 'Guests at every counter tip half as much again', icon: 'cup_milk', job: 'Pour a milk tea', out: 'To the square', needs: 'teastand', changes: { tips: (v) => v * 1.5 } },
  baker: { name: 'Baker', text: 'One extra portion from every pot', icon: 'cake', job: 'Put cream on a cake', out: 'To the square', changes: { portions: (v) => v + 1 } },
  angler: {
    name: 'Angler', text: 'Fish bite sooner and sell for 40% more', icon: 'trout', job: 'Catch one from the brook', out: 'To the garden',
    changes: { biteWait: (v) => v * 0.6, reelEase: (v) => v * 1.25, price: (v, item) => (ITEMS[item as ItemId].kind === 'fish' ? v * 1.4 : v) },
  },
} satisfies Record<string, Trade>;
export type TradeId = keyof typeof TABLE;
export const TRADES: Record<TradeId, Trade> = TABLE;
export const IDS = Object.keys(TRADES) as TradeId[];

export const HELLO: Said[] = [
  ['raccoon', 'There you are! I am Jasper, the postman. I have been carrying letters about you for years.'],
  ['raccoon', 'Your Grandpa told me to put this one into your own paws. Go on, open it!'],
];
/**
 * What a new player begins with. null: Grandpa's letter holds a card for every trade, and any of them can be tried.
 * To try the others out, a new game can be asked for one in its address: `?role=tea`, or `?role=choose` for the cards.
 */
const asked = new URLSearchParams(location.search).get('role') ?? '';
export const START: TradeId | null = asked === 'choose' ? null : asked in TABLE ? (asked as TradeId) : 'farmer';
/** Said over the key, when there is nothing to choose. */
export const HANDOVER: Record<TradeId, string> = {
  farmer: 'A key, and a note: “The farm first. It has slept long enough.” Mochi is there with the can already. Off you go!',
  tea: 'A key, and a note: “Clover still has my apron.” And here she comes, with the whole pot. Off you go!',
  baker: 'A key, and a note: “Ask Truffle about the cake. Bring a spoon.” I would not keep a cake waiting. Off you go!',
  angler: 'A key, and a note: “Biscuit knows where they bite.” I hear splashing down at the brook. Off you go!',
};
export const CARDS = 'A key, and a few cards. What you do this morning, he says, is up to you.';

export const SAYS: Record<TradeId, { who: NpcId; how: string; again: string; last?: string; done: Said[] }> = {
  farmer: {
    who: 'bunny', how: 'Take my can! Hold it over a bed until the soil is dark, then on to the next.', again: '',
    done: [['bunny', 'Look, they are waking up! I painted you a sign. It says “Garden”, and there is a paw on it. That is you. It goes to your farm, right beside the beds.']],
  },
  tea: {
    who: 'sheep', how: 'Welcome, dear! Hold my pot over the cup, until the tea is up to the line.', again: 'And now a cloud of milk. Up to the line again.', last: 'Lovely. Now slide it over to me. That is the part they come back for.',
    done: [['sheep', 'Mmm. Right to the line! Your Grandpa always spilled a little. The second apron at my stand is yours, dear.']],
  },
  baker: {
    who: 'pig', how: 'My sample cake wants a ring of cream. Hold the bag, and go once around the edge.', again: 'And one strawberry, right in the middle. That is where the heart goes.',
    done: [['pig', 'Half for the tasting, that is me. And half for your basket. Somebody at the market will cry with joy.']],
  },
  angler: {
    who: 'dog', how: 'My second best rod! Watch the bobber. When it dips, pull.', again: 'Now the net. Scoop it up before it changes its mind!',
    done: [['dog', 'Ha! Right on the hat! That means that it likes you. Do you keep it, or does it go home?']],
  },
};
export const EARLY = 'Too early! It only looked. Wait until the bobber goes under.';
export const MISSED = 'Gone! It only wanted to say hello. Here comes the next one.';
export const FISH: [Said, Said] = [['dog', 'Into the basket with it, then. Your stall will smell of the sea.'], ['frog', 'You let it go! I live down there. I mean, nearly. I will not forget it.']];
export const KEY: Said[] = [['raccoon', 'And this opens your stall by the square. It squeaks in G. I have been listening to it for years.']];

/** What goes into the basket that morning: what, how many, and two lines about it. */
export const GIFTS: Record<TradeId, [string, number, string, string]> = {
  farmer: ['seed_carrot', 4, '4 more carrot seeds', 'From Mochi\'s own tin'],
  tea: ['seed_strawberry', 3, '3 strawberry seeds', 'From Clover\'s window box'],
  baker: ['cake', 1, 'Half a cake', 'It sells well at your stall'],
  angler: ['trout', 1, 'One speckled trout', 'It sells well at your stall'],
};

/** Later on, in a chat: they were there. */
export const REMEMBER: Record<TradeId, Said> = {
  farmer: ['bunny', 'I still have paint behind my ear, from your garden sign. I think I will keep it.'],
  tea: ['sheep', 'The first cup you ever poured? I kept the glass. There are buttons in it now, the good ones.'],
  baker: ['pig', 'Remember our half a cake? Nobody ever asked about the other half. I will not bring it up.'],
  angler: ['dog', 'That first fish got you right on the hat. I tell it to everybody on the dock, and it gets bigger.'],
};
export const FREED = 'The fish you let go says hello. I think. It is hard to tell with fish.';

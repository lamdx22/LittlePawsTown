// What the player is taught, one thing at a time, and the pages of "How to play".
import { NPCS } from '../../town/people';
import type { NpcId } from '../../town/people';
import { gauges } from '../../town/slots';
import { stat } from '../../town/stats';

export interface Step {
  id: string;
  who: NpcId;
  img: string;
  text: string;
  /** the place it leads to (some module's `places`); the step is left out while that module is off */
  at?: string;
  /** true once the player has done it, taught or not */
  done(): boolean;
}
/** One of these counters has come so far: 'sold' once, 'sold:3' three times. */
export const did = (...names: string[]) => (): boolean => names.some((n) => { const [name, times = '1'] = n.split(':'); return stat(name) >= +times; });
const gauge = (name: string) => (): boolean => (gauges.all().find((g) => g.stat === name)?.now?.() ?? 0) > 0;

/** How a goal of a chapter is reached (chapters/data.ts), for whoever has never done such a thing. It takes the place of the goal on the screen while it
 * is there, so nothing belongs here that no chapter asks for: that would be a second thing to do. Such things wait on the page of the day and in PAGES. */
export interface Tip extends Step { /** the `stat` of the goal */ for: string }
export const STEPS: Tip[] = [
  { id: 'order', for: 'delivered', who: 'mouse', img: 'strawberry', at: 'order', text: 'See the picture over a neighbour\'s head? Bring them just that. They pay half as much again as the stall does.', done: did('delivered') },
  { id: 'cook', for: 'cooked', who: 'pig', img: 'jam', at: 'kitchen', text: 'Pick a recipe at my stove, then stir: tap when the spoon is over the green. Good stirring makes more portions.', done: did('cooked') },
  { id: 'train', for: 'rides', who: 'dog', img: 'train', at: 'station', text: 'Been down to the gardens by the brook yet? A little train goes all around the city, and it is free. Wait on the platform and press Train.', done: did('rides') },
  { id: 'cast', for: 'caught', who: 'dog', img: 'rod', at: 'pond', text: 'The pond is in the old village, over the wide bridge. At the end of the dock, press Fish and wait. When the bobber dips, press Pull! Then hold to lift the net, let go to let it sink.', done: did('caught') },
  { id: 'trade', for: 'career', who: 'bear', img: 'cake', at: 'shop', text: 'Come to the store and open Trade. Pick what you like doing best, you will be better at it than anybody.', done: gauge('career') },
  { id: 'place', for: 'placed', who: 'duck', img: 'planter', at: 'home', text: 'Press Decorate, or the flower button at the top. Choose something, walk to the spot, turn it, and place it.', done: did('placed') },
  { id: 'better', for: 'upgrades', who: 'fox', img: 'up_can', at: 'shop', text: 'With some coins saved, look at Upgrades in the store. More beds, more trays, a better can: they stay yours for good.', done: did('upgrades') },
  { id: 'coop', for: 'farm_buildings', who: 'fox', img: 'farm_coop1', at: 'site', text: 'See the ropes on your farm? Hens used to live there. Press Build here and look at it first, looking is free. My cousin builds it for you.', done: did('started') },
  { id: 'eggs', for: 'gathered', who: 'bunny', img: 'egg', at: 'produce', text: 'Your hens lay all by themselves, also while you are away. When there is a bubble over the coop, go and collect.', done: () => stat('gathered') > 0 || stat('raised') === 0 },
  { id: 'extend', for: 'house', who: 'fox', img: 'house2', at: 'house', text: 'Your house could use a sun room. Stand beside the door and press Build on. The barn button at the top lists whatever can be built.', done: did('raised_house') },
  { id: 'present', for: 'friends', who: 'bunny', img: 'strawberry', at: 'town', text: 'Press Talk, then Give a gift. If it is something they love, you win more than one heart at a time.', done: did('gifted') },
  { id: 'balloon', for: 'flights', who: 'duck', img: 'balloon', at: 'balloon', text: 'You must see the city from above! A balloon waits beside Market station. It costs five coins, and the view is worth fifty.', done: did('flights') },
  { id: 'patience', for: 'harvest_pumpkin', who: 'frog', img: 'pumpkin', at: 'farm', text: 'Pumpkins take their time. Water them, then go and do something else. Nothing here ever wilts while you are away.', done: did('harvest_pumpkin') },
];

export const nameOf = (s: Step): string => NPCS[s.who].name;

/** Picture, what it is about, how it goes. `needs`: a place that has to exist. */
export const PAGES: { img: string; title: string; text: string; needs?: string }[] = [
  { img: 'up_boots', title: 'Getting around', text: 'Drag anywhere to walk, or tap a spot. Tap a person or a thing to go there and use it. The round map in the corner opens the large one: touch a place there to walk to it. On a keyboard: arrows or WASD, and Space.' },
  { img: 'can', title: 'Your farm', text: 'It lies behind Daisy Green, over the rails and through the gate. Plant, water, wait, harvest. Hold the button to do bed after bed. Watered crops grow on while the game is closed.', needs: 'farm' },
  { img: 'up_stall', title: 'Your stall', text: 'Lay goods on the trays and pick a price. One counter is on Market Square and one beside your beds, with the same goods on both. Every neighbour likes some things better than others.', needs: 'stall' },
  { img: 'seed_carrot', title: 'Bruno\'s store', text: 'Seeds and sugar, upgrades that last, and your trade. Out of everything? Ask Bruno, he helps out.', needs: 'shop' },
  { img: 'sun', title: 'The clock and the games', text: 'The little clock under the map tells what is going on: a ball, hoops, hide and seek and butterflies by day, a campfire and rockets when it is dark. Touch something that comes later and you rest until then. Nobody can lose, and nothing runs away.', needs: 'ball' },
  { img: 'strawberry', title: 'Orders', text: 'A picture over someone\'s head is a wish. It pays better than the stall, and makes a friend.', needs: 'order' },
  { img: 'cup_berry', title: 'Lending a paw', text: 'Serve tea, tie bouquets, bake cakes. Nobody hurries you, a slip only costs a bit of the tip, and you may leave half way: the guests wait. You get better with every shift, and what you made is kept in the memory book.', needs: 'teastand' },
  { img: 'jam', title: 'The kitchen', text: 'Tap when the spoon is over the green. The better you stir, the more portions you get.', needs: 'kitchen' },
  { img: 'rod', title: 'The pond', text: 'Pull when the bobber dips. Then hold to lift the net and let go to let it sink, and keep the fish inside.', needs: 'pond' },
  { img: 'planter', title: 'Decorating', text: 'Everything you place brings more customers. Pick it up again and get its full price back.', needs: 'home' },
  { img: 'myfarm', title: 'Building', text: 'Hens, bees, a barn, a mill: stand at the ropes on your farm and press Build here. The house grows, too. The barn button at the top lists it all. Something you cooked finishes the work at once.', needs: 'site' },
  { img: 'egg', title: 'Hens, bees and cows', text: 'They work all by themselves, also while the game is closed. A bubble tells you that it is worth going there. Eggs, milk and apples bring new recipes, too.', needs: 'produce' },
  { img: 'lot', title: 'Houses for the city', text: 'After the fair people want to stay. Whoever likes can buy plots around the city and put up houses and shops: they pay a little rent. My city, in the menu, tells you more.', needs: 'plot' },
  { img: 'toytrain', title: 'The train on Daisy Green', text: 'It goes around the fountain behind the houses across the street, and never gets tired. Hop on as it comes by, or ring the bell at its stop.', needs: 'toytrain' },
  { img: 'train', title: 'The city train', text: 'Five stations around the city, free of charge. Wait on the platform, choose where to go, and hop on.', needs: 'station' },
  { img: 'bike', title: 'Bicycle and balloon', text: 'Your bicycle is twice as fast as your feet: use its button at the top. Balloons fly between the districts for five coins.', needs: 'bike' },
  { img: 'giftbox', title: 'Every day', text: 'The present at the top opens the page of your day: a gift, who could use your help, and three small jobs. The wish tree wants one can of water, and three keepsakes lie around. Miss a day? Nothing is lost.', needs: 'notice' },
];

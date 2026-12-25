// What the player is taught, one thing at a time, and the pages of "How to play".
import { NPCS } from '../../town/people';
import type { NpcId } from '../../town/people';
import { gauges } from '../../town/slots';
import { stat } from '../../town/stats';

export interface Step {
  id: string;
  /** the chapter it belongs to, from 0; it is dropped two chapters later */
  in: number;
  who: NpcId;
  img: string;
  text: string;
  /** the place it leads to (some module's `places`); the step is left out while that module is off */
  at?: string;
  /** true once the player has done it, taught or not */
  done(): boolean;
}
const did = (...names: string[]) => (): boolean => names.some((n) => stat(n) > 0);
const gauge = (name: string) => (): boolean => (gauges.all().find((g) => g.stat === name)?.now?.() ?? 0) > 0;

export const STEPS: Step[] = [
  { id: 'walk', in: 0, who: 'bunny', img: 'face_bunny', text: 'Drag anywhere to walk, or tap the spot you want to go to. Try it!', done: did('strolled', 'planted', 'harvest') },
  { id: 'plant', in: 0, who: 'bunny', img: 'seed_carrot', at: 'farm', text: 'Your garden is right here, beside the house. Stand at a bed and press Plant. Keep holding, and you do one bed after the other.', done: did('planted', 'harvest') },
  { id: 'water', in: 0, who: 'bunny', img: 'can', at: 'farm', text: 'Dry seeds only sleep. Press Water at every bed you planted, and look at them wake up.', done: did('watered', 'harvest') },
  { id: 'harvest', in: 0, who: 'bunny', img: 'carrot', at: 'farm', text: 'Now the garden works for you. Carrots take a few seconds. When they are big and wobble, press Harvest.', done: did('harvest') },
  { id: 'stock', in: 0, who: 'bear', img: 'up_stall', at: 'stall', text: 'Bring the carrots to your stall on Market Square, right behind your house. Press Your stall, then tap the carrots to lay them on a tray.', done: did('stocked', 'sold') },
  { id: 'sell', in: 0, who: 'bear', img: 'up_stall', at: 'stall', text: 'Now let them look. Neighbours come by on their own. A fair price sells well, a high price only now and then.', done: did('sold') },
  { id: 'gift', in: 0, who: 'raccoon', img: 'giftbox', text: 'Psst! Press the present at the top: it is the page of your day. There is a gift on it, and whatever the town is up to.', done: did('gifts') },
  { id: 'seeds', in: 0, who: 'bear', img: 'seed_carrot', at: 'shop', text: 'Running out of seeds? I sell them, right in front of the red roof. Stand next to me and press Store.', done: did('bought') },

  { id: 'mail', in: 1, who: 'raccoon', img: 'letter', at: 'mail', text: 'I left a letter in the mailbox at your gate. It smells of the sea. Go and have a look!', done: did('letters') },
  { id: 'order', in: 1, who: 'mouse', img: 'strawberry', at: 'order', text: 'See the picture over a neighbour\'s head? Bring them just that. They pay half as much again as the stall does.', done: did('delivered') },
  { id: 'shift', in: 1, who: 'sheep', img: 'cup_berry', at: 'teastand', text: 'I have two paws and five guests, dear. Go to my tea stand and press Serve tea: every guest holds up a card, and you make what is on it.', done: did('served') },
  { id: 'notice', in: 1, who: 'mouse', img: 'notice', at: 'notice', text: 'Three small jobs hang on the notice board every morning. Do them for coins, do all three for a box of extras.', done: did('noticed') },
  { id: 'wish', in: 1, who: 'sheep', img: 'wish1', at: 'wish', text: 'The little tree beside the big fountain is a wish tree. Give it water once a day. It grows with every day you come by.', done: did('wished') },
  { id: 'toytrain', in: 1, who: 'bunny', img: 'toytrain', at: 'toytrain', text: 'A little train goes round and round Daisy Green all day. Take the passage across the street, and over the rails. Then press Hop on. The front seat is always free!', done: did('toyrides') },
  { id: 'find', in: 1, who: 'frog', img: 'find_shell', at: 'finds', text: 'Something glitters out there! Three keepsakes lie around the valley every day. Follow the paw prints to the nearest one.', done: did('found') },

  { id: 'bike', in: 1, who: 'fox', img: 'bike', at: 'bike', text: 'I oiled the old bicycle by your house. Press the bicycle at the top, and off you go, twice as fast. It hops along wherever you are.', done: did('cycled') },

  { id: 'sugar', in: 2, who: 'pig', img: 'sugar', at: 'shop', text: 'For jam you need two strawberries and one sugar. Bruno sells sugar.', done: () => stat('cooked') > 0 || stat('got_sugar') > 0 },
  { id: 'cook', in: 2, who: 'pig', img: 'jam', at: 'kitchen', text: 'Pick a recipe at my stove, then stir: tap when the spoon is over the green. Good stirring makes more portions.', done: did('cooked') },
  { id: 'train', in: 2, who: 'dog', img: 'train', at: 'station', text: 'Been down to the gardens by the brook yet? A little train goes all around the city, and it is free. Wait on the platform and press Train.', done: did('rides') },

  { id: 'cast', in: 3, who: 'dog', img: 'rod', at: 'pond', text: 'The pond is in the old village, over the wide bridge. At the end of the dock, press Fish and wait. When the bobber dips, press Pull! Then hold to lift the net, let go to let it sink.', done: did('caught') },
  { id: 'trade', in: 3, who: 'bear', img: 'cake', at: 'shop', text: 'Come to the store and open Trade. Pick what you like doing best, you will be better at it than anybody.', done: gauge('career') },

  { id: 'place', in: 4, who: 'duck', img: 'planter', at: 'home', text: 'Press Decorate, or the flower button at the top. Choose something, walk to the spot, turn it, and place it.', done: did('placed') },
  { id: 'better', in: 4, who: 'fox', img: 'up_can', at: 'shop', text: 'With some coins saved, look at Upgrades in the store. More beds, more trays, a better can: they stay yours for good.', done: did('upgrades') },

  { id: 'plot', in: 4, who: 'fox', img: 'lot', at: 'plot', text: 'See the plot with the ropes? Press Build here, then try on houses and colours as long as you like. My cousin builds it for you.', done: did('built') },

  { id: 'rent', in: 5, who: 'mouse', img: 'coins', at: 'rent', text: 'Whoever lives in your houses pays a little rent. A coin over the roof means that it is ready. The city button collects it all at once.', done: () => stat('rent') > 0 || stat('built') === 0 },
  { id: 'present', in: 5, who: 'bunny', img: 'strawberry', at: 'town', text: 'Press Talk, then Give a gift. If it is something they love, you win more than one heart at a time.', done: did('gifted') },

  { id: 'balloon', in: 6, who: 'duck', img: 'balloon', at: 'balloon', text: 'You must see the city from above! A balloon waits beside Market station. It costs five coins, and the view is worth fifty.', done: did('flights') },
  { id: 'patience', in: 6, who: 'frog', img: 'pumpkin', at: 'farm', text: 'Pumpkins take their time. Water them, then go and do something else. Nothing here ever wilts while you are away.', done: did('harvest_pumpkin') },
];

export const nameOf = (s: Step): string => NPCS[s.who].name;

/** Picture, what it is about, how it goes. `needs`: a place that has to exist. */
export const PAGES: { img: string; title: string; text: string; needs?: string }[] = [
  { img: 'up_boots', title: 'Getting around', text: 'Drag anywhere to walk, or tap a spot. Tap a person or a thing to go there and use it. The round map in the corner opens the large one: touch a place there to walk to it. On a keyboard: arrows or WASD, and Space.' },
  { img: 'can', title: 'The garden', text: 'Plant, water, wait, harvest. Hold the button to do bed after bed. Watered crops grow on while the game is closed.', needs: 'farm' },
  { img: 'up_stall', title: 'Your stall', text: 'Lay goods on the trays and pick a price. Every neighbour likes some things better than others.', needs: 'stall' },
  { img: 'seed_carrot', title: 'Bruno\'s store', text: 'Seeds and sugar, upgrades that last, and your trade. Out of everything? Ask Bruno, he helps out.', needs: 'shop' },
  { img: 'strawberry', title: 'Orders', text: 'A picture over someone\'s head is a wish. It pays better than the stall, and makes a friend.', needs: 'order' },
  { img: 'cup_berry', title: 'Lending a paw', text: 'Serve tea, tie bouquets, bake cakes. Nobody hurries you, a slip only costs a bit of the tip, and you may leave half way: the guests wait. You get better with every shift, and what you made is kept in the memory book.', needs: 'teastand' },
  { img: 'jam', title: 'The kitchen', text: 'Tap when the spoon is over the green. The better you stir, the more portions you get.', needs: 'kitchen' },
  { img: 'rod', title: 'The pond', text: 'Pull when the bobber dips. Then hold to lift the net and let go to let it sink, and keep the fish inside.', needs: 'pond' },
  { img: 'planter', title: 'Decorating', text: 'Everything you place brings more customers. Pick it up again and get its full price back.', needs: 'home' },
  { img: 'lot', title: 'Your city', text: 'Buy a plot, choose a house and its colours. Houses pay rent, shops and landmarks help your trade, and with every rank a new district opens. Something you cooked finishes a building at once.', needs: 'plot' },
  { img: 'toytrain', title: 'The train on Daisy Green', text: 'It goes around the fountain behind the houses across the street, and never gets tired. Hop on as it comes by, or ring the bell at its stop.', needs: 'toytrain' },
  { img: 'train', title: 'The city train', text: 'Five stations around the city, free of charge. Wait on the platform, choose where to go, and hop on.', needs: 'station' },
  { img: 'bike', title: 'Bicycle and balloon', text: 'Your bicycle is twice as fast as your feet: use its button at the top. Balloons fly between the districts for five coins.', needs: 'bike' },
  { img: 'giftbox', title: 'Every day', text: 'The present at the top opens the page of your day: a gift, who could use your help, and three small jobs. The wish tree wants one can of water, and three keepsakes lie around. Miss a day? Nothing is lost.', needs: 'notice' },
];

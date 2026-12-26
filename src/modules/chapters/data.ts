// The story, chapter by chapter. A chapter is a level to the Falcon SDK.

/** `stat`: a counter (town/stats.ts), counted from the start of the chapter, or a gauge (town/slots.ts). */
export interface Goal {
  stat: string;
  n: number;
  text: string;
  /** the place it sends the player to: a key of some module's `places`. The goal is left out while that module is off. */
  at: string;
  /** another place it depends on in the same way */
  needs?: string;
}
export interface Chapter {
  title: string;
  intro: string;
  goals: Goal[];
  /** the prize */
  coins: number;
  /** put in the basket when the chapter begins for the first time */
  gift?: Record<string, number>;
  /** this many times as many customers */
  crowd?: number;
  /** asked for and told differently, for whoever has this trade (town/role.ts) */
  as?: Record<string, Partial<Pick<Chapter, 'title' | 'intro' | 'goals'>>>;
}
export const CHAPTERS: Chapter[] = [
  {
    title: 'First sprouts', intro: 'Grandpa\'s farm is yours now. Start with carrots.', coins: 30,
    gift: { seed_carrot: 6 },
    goals: [
      { stat: 'harvest', n: 4, text: 'Harvest carrots', at: 'farm' },
      { stat: 'sold', n: 3, text: 'Sell at your stall', at: 'stall' },
    ],
    as: {
      tea: {
        title: 'The second apron', intro: 'Clover has two aprons and only two paws. Start with a cup of tea.',
        goals: [
          { stat: 'served_tea', n: 6, text: 'Serve tea to guests', at: 'teastand' },
          { stat: 'harvest', n: 3, text: 'Harvest from your farm', at: 'farm' },
        ],
      },
      baker: {
        title: 'Cream and crumbs', intro: 'Truffle\'s table is waiting. Somebody has something to celebrate today.',
        goals: [
          { stat: 'served_cake', n: 2, text: 'Bake cakes for guests', at: 'caketable' },
          { stat: 'cooked', n: 2, text: 'Bake at Truffle\'s stove', at: 'kitchen' },
        ],
      },
    },
  },
  {
    title: 'Open for business', intro: 'Neighbours with a bubble want something. Bring it to them.', coins: 40,
    gift: { seed_strawberry: 3 },
    goals: [
      { stat: 'delivered', n: 2, text: 'Fill neighbours\' orders', at: 'order' },
      { stat: 'harvest_strawberry', n: 4, text: 'Harvest strawberries', at: 'farm' },
    ],
  },
  {
    title: 'The smell of jam', intro: 'Truffle lends you the stove. Bruno sells the sugar.', coins: 60,
    gift: { sugar: 2, seed_strawberry: 2 },
    goals: [
      { stat: 'cooked', n: 3, text: 'Cook at the kitchen', at: 'kitchen' },
      { stat: 'sold_cooked', n: 3, text: 'Sell what you cooked', at: 'stall', needs: 'kitchen' },
    ],
    as: { baker: { intro: 'You know the stove by now. This time it is jam, and the whole square will smell it.' } },
  },
  {
    title: 'By the pond', intro: 'Biscuit left you a rod on the dock in the old village. The fish there are polite.', coins: 60,
    goals: [
      { stat: 'caught', n: 3, text: 'Catch fish', at: 'pond' },
      { stat: 'career', n: 1, text: 'Choose a trade at the store', at: 'shop' },
    ],
  },
  {
    title: 'A place of my own', intro: 'A bench here, a lantern there. And your farm has room for more than beds.', coins: 90,
    goals: [
      { stat: 'placed', n: 3, text: 'Place decorations', at: 'home' },
      { stat: 'upgrades', n: 1, text: 'Buy an upgrade', at: 'shop' },
      { stat: 'farm_buildings', n: 1, text: 'Build something on your farm', at: 'site' },
    ],
  },
  {
    title: 'Good neighbours', intro: 'Talk, bring gifts, remember what everyone likes.', coins: 120,
    goals: [
      { stat: 'friends', n: 2, text: 'Neighbours with 2 hearts', at: 'town' },
      { stat: 'delivered', n: 4, text: 'Fill neighbours\' orders', at: 'order' },
    ],
  },
  {
    title: 'Golden fields', intro: 'Pumpkin season. The whole town is waiting for pie.', coins: 160,
    gift: { seed_pumpkin: 3 },
    goals: [
      { stat: 'harvest_pumpkin', n: 5, text: 'Harvest pumpkins', at: 'farm' },
      { stat: 'cooked_pie', n: 3, text: 'Bake pumpkin pies', at: 'kitchen' },
    ],
  },
  {
    title: 'The town fair', intro: 'Fill the stall. Everyone is coming to the square.', coins: 250, crowd: 1.6,
    goals: [
      { stat: 'sold', n: 20, text: 'Sell at your stall', at: 'stall' },
      { stat: 'delivered', n: 4, text: 'Fill neighbours\' orders', at: 'order' },
      { stat: 'earned', n: 800, text: 'Earn coins', at: 'stall' },
    ],
  },
  {
    title: 'Room to grow', intro: 'Half the fair has stayed, and all of them want breakfast. Your farm can do more than carrots.', coins: 250,
    goals: [
      { stat: 'farm_buildings', n: 3, text: 'Buildings on your farm', at: 'site' },
      { stat: 'rides', n: 1, text: 'Ride the little train', at: 'station' },
      { stat: 'greeted', n: 4, text: 'Say hello to people in the city', at: 'citizens' },
    ],
  },
  {
    title: 'One more chair', intro: 'Everybody drops in, and nobody has anywhere to sit. The house wants to be larger.', coins: 350, crowd: 1.2,
    goals: [
      { stat: 'house', n: 1, text: 'Build on to your house', at: 'house' },
      { stat: 'farm_buildings', n: 5, text: 'Buildings on your farm', at: 'site' },
      { stat: 'gathered', n: 15, text: 'Collect what your farm gives', at: 'produce' },
    ],
  },
  {
    title: 'Salt and petals', intro: 'The harbour is awake, and from out there one looks for something tall. A mill, perhaps?', coins: 500, crowd: 1.2,
    goals: [
      { stat: 'farm_buildings', n: 6, text: 'Buildings on your farm', at: 'site' },
      { stat: 'house', n: 2, text: 'Build on to your house', at: 'house' },
      { stat: 'flights', n: 1, text: 'Fly in the balloon', at: 'balloon' },
    ],
  },
  {
    title: 'The city of little paws', intro: 'One more season of hammers. And why does Grandpa keep walking to the station?', coins: 1000, crowd: 1.5,
    goals: [
      { stat: 'farm_buildings', n: 7, text: 'Buildings on your farm', at: 'site' },
      { stat: 'house', n: 3, text: 'Build on to your house', at: 'house' },
      { stat: 'greeted', n: 8, text: 'Say hello to people in the city', at: 'citizens' },
    ],
  },
];

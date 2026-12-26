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
    title: 'First sprouts', intro: 'Grandpa\'s garden is yours now. Start with carrots.', coins: 30,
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
          { stat: 'harvest', n: 3, text: 'Harvest from your garden', at: 'farm' },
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
    title: 'A place of my own', intro: 'Make the town yours. Pretty streets bring more customers.', coins: 90,
    goals: [
      { stat: 'placed', n: 3, text: 'Place decorations', at: 'home' },
      { stat: 'upgrades', n: 1, text: 'Buy an upgrade', at: 'shop' },
      { stat: 'buildings', n: 1, text: 'Build a house down by the brook', at: 'plot' },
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
    title: 'Down by the brook', intro: 'People came for the fair, and now they want to stay. They need houses.', coins: 250,
    goals: [
      { stat: 'buildings', n: 3, text: 'Buildings in your city', at: 'plot' },
      { stat: 'rides', n: 1, text: 'Ride the little train', at: 'station' },
      { stat: 'greeted', n: 4, text: 'Say hello to people in the city', at: 'citizens' },
    ],
  },
  {
    title: 'Market days', intro: 'Homes need a shop around the corner. Market Square is waiting.', coins: 350, crowd: 1.2,
    goals: [
      { stat: 'buildings', n: 7, text: 'Buildings in your city', at: 'plot' },
      { stat: 'shops', n: 1, text: 'Open a shop', at: 'plot' },
      { stat: 'rent', n: 40, text: 'Collect rent', at: 'rent' },
    ],
  },
  {
    title: 'Salt and petals', intro: 'The Harbour is awake, and the skyline wants something to look up to.', coins: 500, crowd: 1.2,
    goals: [
      { stat: 'buildings', n: 12, text: 'Buildings in your city', at: 'plot' },
      { stat: 'landmarks', n: 1, text: 'Build a landmark', at: 'landmark' },
      { stat: 'flights', n: 1, text: 'Fly in the balloon', at: 'balloon' },
    ],
  },
  {
    title: 'The city of little paws', intro: 'One more season of roofs. And why does Grandpa keep walking to the station?', coins: 1000, crowd: 1.5,
    goals: [
      { stat: 'buildings', n: 17, text: 'Buildings in your city', at: 'plot' },
      { stat: 'greeted', n: 8, text: 'Say hello to people in the city', at: 'citizens' },
      { stat: 'earned', n: 1500, text: 'Earn coins', at: 'stall' },
    ],
  },
];

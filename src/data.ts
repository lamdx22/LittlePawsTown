// Everything that can be tuned: goods, crops, recipes, townsfolk, decorations, upgrades and the eight chapters.

export type ItemId =
  | 'carrot' | 'strawberry' | 'wheat' | 'pumpkin'
  | 'minnow' | 'trout' | 'koi'
  | 'sugar'
  | 'jam' | 'cake' | 'pie' | 'stew';
export type CropId = 'carrot' | 'strawberry' | 'wheat' | 'pumpkin';
export type NpcId = 'bunny' | 'fox' | 'bear' | 'pig' | 'mouse' | 'dog' | 'sheep' | 'frog' | 'raccoon' | 'duck';
export type CareerId = 'farmer' | 'baker' | 'angler';
export type UpgradeId = 'beds' | 'stall' | 'can' | 'boots';

export interface Item { name: string; price: number; from: number; sell: boolean }
/** `from`: the first chapter (0-based) in which the town asks for it. */
export const ITEMS: Record<ItemId, Item> = {
  carrot: { name: 'Carrot', price: 8, from: 0, sell: true },
  strawberry: { name: 'Strawberry', price: 14, from: 1, sell: true },
  wheat: { name: 'Wheat', price: 11, from: 2, sell: true },
  pumpkin: { name: 'Pumpkin', price: 38, from: 6, sell: true },
  minnow: { name: 'Bluefin minnow', price: 12, from: 3, sell: true },
  trout: { name: 'Speckled trout', price: 24, from: 3, sell: true },
  koi: { name: 'Golden koi', price: 65, from: 5, sell: true },
  sugar: { name: 'Sugar', price: 5, from: 2, sell: false },
  jam: { name: 'Strawberry jam', price: 40, from: 2, sell: true },
  cake: { name: 'Carrot cake', price: 46, from: 3, sell: true },
  pie: { name: 'Pumpkin pie', price: 78, from: 6, sell: true },
  stew: { name: 'Fish stew', price: 44, from: 4, sell: true },
};
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

export interface Crop { seed: number; grow: number; yield: [number, number]; from: number }
/** `grow` in seconds from watering to ripe. */
export const CROPS: Record<CropId, Crop> = {
  carrot: { seed: 4, grow: 14, yield: [1, 2], from: 0 },
  strawberry: { seed: 8, grow: 22, yield: [2, 3], from: 1 },
  wheat: { seed: 5, grow: 18, yield: [2, 3], from: 2 },
  pumpkin: { seed: 16, grow: 40, yield: [1, 2], from: 6 },
};
export const CROP_IDS = Object.keys(CROPS) as CropId[];

export interface Recipe { out: ItemId; need: Partial<Record<ItemId, number>>; from: number }
export const RECIPES: Recipe[] = [
  { out: 'jam', need: { strawberry: 2, sugar: 1 }, from: 2 },
  { out: 'cake', need: { carrot: 2, wheat: 1, sugar: 1 }, from: 2 },
  { out: 'stew', need: { trout: 1, carrot: 1 }, from: 3 },
  { out: 'pie', need: { pumpkin: 1, wheat: 2, sugar: 1 }, from: 6 },
];

export interface Npc { name: string; job: string; likes: ItemId[]; home?: [number, number, number]; lines: string[] }
/** `home`: x, z and heading of someone who keeps shop instead of strolling. */
export const NPCS: Record<NpcId, Npc> = {
  bear: {
    name: 'Bruno', job: 'keeps the general store', likes: ['jam', 'koi'], home: [-6.1, -4.55, 0.35],
    lines: ['Seeds, sugar, tools. If I don\'t have it, you don\'t need it.', 'I sweep the step every morning. The leaves come back every night.', 'My grandfather painted that sign. The paw is his.'],
  },
  pig: {
    name: 'Truffle', job: 'runs the kitchen', likes: ['wheat', 'pumpkin', 'cake'], home: [8.55, -4.75, -0.35],
    lines: ['Stir slowly. The pot tells you when.', 'Two berries, one spoon of sugar. That is all jam ever was.', 'Use my stove whenever you like, just wipe it after.'],
  },
  bunny: {
    name: 'Mochi', job: 'the florist', likes: ['strawberry', 'cake', 'carrot'],
    lines: ['The clock tower runs four minutes late. We all agreed to keep it.', 'I left a daisy by your gate. Did you see it?', 'It smells like rain on the wheat today.'],
  },
  fox: {
    name: 'Rusty', job: 'the carpenter', likes: ['pie', 'stew', 'trout'],
    lines: ['Your fence leans a little. I like it that way.', 'I am building a chair for someone very small.', 'Good morning! Or is it lunch already?'],
  },
  mouse: {
    name: 'Pip', job: 'the clock keeper', likes: ['wheat', 'jam', 'minnow'],
    lines: ['Ninety-one steps up the tower. I counted twice.', 'From up there your farm looks like a quilt.', 'Could you hold this spring? No? Fair enough.'],
  },
  dog: {
    name: 'Biscuit', job: 'the ferryman', likes: ['stew', 'minnow', 'koi'],
    lines: ['Watch the bobber, not the water.', 'The big gold one lives under the lilies. I have only seen its tail.', 'My boat has a leak, but it is a friendly leak.'],
  },
  sheep: {
    name: 'Clover', job: 'the weaver', likes: ['strawberry', 'pie', 'jam'],
    lines: ['I knit when I think. I have eleven scarves about one question.', 'The wool is mine. I grew it myself.', 'Bring your elbows by, I will patch them.'],
  },
  frog: {
    name: 'Puddle', job: 'looks after the lily pond', likes: ['minnow', 'stew', 'trout'],
    lines: ['A coat in the sun? You never know. You really never know.', 'Three new lilies opened today. I said hello to each.', 'I hum at night. If it is too loud, hum back.'],
  },
  raccoon: {
    name: 'Jasper', job: 'the postman', likes: ['cake', 'jam', 'carrot'],
    lines: ['No letters for you today, but I walked past to say so.', 'Someone wrote to the clock tower. I left it on step one.', 'I know every gate in town by its squeak.'],
  },
  duck: {
    name: 'Dilly', job: 'the painter', likes: ['wheat', 'strawberry', 'pumpkin'],
    lines: ['Hold still. The light on your ears is perfect.', 'I ran out of blue, so today the sky is green.', 'I am painting the whole street, one door at a time.'],
  },
};
export const NPC_IDS = Object.keys(NPCS) as NpcId[];
export const POINTS_PER_HEART = 4;
export const MAX_HEARTS = 5;

export interface Decor { name: string; price: number; r: number }
export const DECOR: Record<string, Decor> = {
  planter: { name: 'Flower pot', price: 25, r: 0.4 },
  fence: { name: 'Fence', price: 15, r: 0.5 },
  bench: { name: 'Bench', price: 45, r: 0.6 },
  topiary: { name: 'Topiary', price: 40, r: 0.4 },
  lantern: { name: 'Lantern', price: 60, r: 0.35 },
  flowerbush: { name: 'Rose bush', price: 35, r: 0.6 },
  signpost: { name: 'Signpost', price: 30, r: 0.35 },
  barrel: { name: 'Apple barrel', price: 30, r: 0.4 },
  scarecrow: { name: 'Scarecrow', price: 55, r: 0.4 },
  fountain: { name: 'Fountain', price: 220, r: 1.15 },
};
export const MAX_DECOR = 60;

export const UPGRADES: Record<UpgradeId, { name: string; text: string[]; cost: number[] }> = {
  beds: { name: 'More garden beds', text: ['9 beds', '12 beds', '16 beds'], cost: [60, 160, 320] },
  stall: { name: 'Bigger stall', text: ['4 trays', '5 trays', '6 trays'], cost: [70, 180, 360] },
  can: { name: 'Copper watering can', text: ['Waters the neighbouring beds too'], cost: [140] },
  boots: { name: 'Soft boots', text: ['Walk 15% faster', 'Walk 30% faster'], cost: [80, 200] },
};
export const BEDS = [6, 9, 12, 16];
export const TRAYS = [3, 4, 5, 6];
export const TRAY_SIZE = 6;

export const CAREERS: Record<CareerId, { name: string; text: string; icon: ItemId }> = {
  farmer: { name: 'Farmer', text: 'Crops grow a third faster', icon: 'carrot' },
  baker: { name: 'Baker', text: 'One extra portion from every pot', icon: 'cake' },
  angler: { name: 'Angler', text: 'Fish bite sooner and sell for 40% more', icon: 'trout' },
};
export const CAREER_FROM = 3;
export const CAREER_SWITCH = 100;

export const PRICES = [
  { name: 'Low', mul: 0.8, chance: 1 },
  { name: 'Fair', mul: 1, chance: 0.85 },
  { name: 'High', mul: 1.35, chance: 0.45 },
];

/** Counters in `State.stats` a goal can read. `now: true` reads the present value instead of what was added in the chapter. */
export interface Goal { stat: string; n: number; text: string; now?: boolean; at: Place }
export type Place = 'farm' | 'stall' | 'shop' | 'kitchen' | 'pond' | 'town' | 'home';
export interface Chapter {
  title: string; intro: string; goals: Goal[]; coins: number;
  gift?: Partial<Record<string, number>>;
}
export const CHAPTERS: Chapter[] = [
  {
    title: 'First sprouts', intro: 'Grandpa\'s garden is yours now. Start with carrots.', coins: 30,
    gift: { seed_carrot: 6 },
    goals: [
      { stat: 'harvest', n: 4, text: 'Harvest carrots', at: 'farm' },
      { stat: 'sold', n: 3, text: 'Sell at your stall', at: 'stall' },
    ],
  },
  {
    title: 'Open for business', intro: 'Neighbours with a bubble want something. Bring it to them.', coins: 40,
    gift: { seed_strawberry: 3 },
    goals: [
      { stat: 'delivered', n: 2, text: 'Fill neighbours\' orders', at: 'town' },
      { stat: 'harvest_strawberry', n: 4, text: 'Harvest strawberries', at: 'farm' },
    ],
  },
  {
    title: 'The smell of jam', intro: 'Truffle lends you the stove. Bruno sells the sugar.', coins: 60,
    gift: { sugar: 2, seed_strawberry: 2 },
    goals: [
      { stat: 'cooked', n: 3, text: 'Cook at the kitchen', at: 'kitchen' },
      { stat: 'sold_cooked', n: 3, text: 'Sell what you cooked', at: 'stall' },
    ],
  },
  {
    title: 'By the pond', intro: 'Biscuit left you a rod on the dock. Then choose your trade.', coins: 60,
    goals: [
      { stat: 'caught', n: 3, text: 'Catch fish', at: 'pond' },
      { stat: 'career', n: 1, text: 'Choose a trade at the store', at: 'shop', now: true },
    ],
  },
  {
    title: 'A place of my own', intro: 'Make the town yours. Pretty streets bring more customers.', coins: 90,
    goals: [
      { stat: 'placed', n: 3, text: 'Place decorations', at: 'home' },
      { stat: 'upgrades', n: 1, text: 'Buy an upgrade', at: 'shop' },
      { stat: 'earned', n: 250, text: 'Earn coins', at: 'stall' },
    ],
  },
  {
    title: 'Good neighbours', intro: 'Talk, bring gifts, remember what everyone likes.', coins: 120,
    goals: [
      { stat: 'friends', n: 2, text: 'Neighbours with 2 hearts', at: 'town', now: true },
      { stat: 'delivered', n: 4, text: 'Fill neighbours\' orders', at: 'town' },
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
    title: 'The town fair', intro: 'Fill the stall. Everyone is coming to the square.', coins: 250,
    goals: [
      { stat: 'sold', n: 20, text: 'Sell at your stall', at: 'stall' },
      { stat: 'delivered', n: 4, text: 'Fill neighbours\' orders', at: 'town' },
      { stat: 'earned', n: 800, text: 'Earn coins', at: 'stall' },
    ],
  },
];

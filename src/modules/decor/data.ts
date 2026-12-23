/** `r`: how much room it takes. A new decoration is one line here and a model of the same name. */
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
  pinwheel: { name: 'Pinwheel', price: 20, r: 0.3 },
  milestone: { name: 'Milestone', price: 25, r: 0.35 },
  stump: { name: 'Stump seat', price: 35, r: 0.45 },
  birdhouse: { name: 'Birdhouse', price: 50, r: 0.3 },
  picnic: { name: 'Picnic', price: 90, r: 0.95 },
  flowerarch: { name: 'Flower arch', price: 140, r: 1 },
  fountain: { name: 'Fountain', price: 220, r: 1.15 },
};
export const MAX_DECOR = 60;
/** Every decoration brings this share of customers more, up to the limit. */
export const CHARM = { each: 0.03, most: 0.4 };

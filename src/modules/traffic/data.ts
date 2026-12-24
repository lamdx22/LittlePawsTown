// Who drives, pedals, sails and swims about. The roads are in core/citymap.ts; a new vehicle is one line in VEHICLES.
type Way = [number, number][];

/** Length and width. A van is a little smaller than its model, so that two can pass each other. */
export const VAN_SCALE = 0.78;
export const SIZES: Record<'van' | 'bike', [number, number]> = { van: [2.42, 1.46], bike: [1.85, 0.62] };
/** `lane`: where it starts, from one crossing to the next one, or a round of CYCLES; `at`: how many metres along. `beat`: the lanes it keeps to, instead of driving all over the city; `turn`: the colours of the clothes. */
export interface VehicleSpec { by: 'van' | 'bike'; lane: string; at: number; top: number; beat?: string[]; roof: string; wall?: string; who?: string; turn?: number }
const GREEN = ['green-green'];
/** Around the block where the player lives, one way and the other. */
const HOME = ['inn-cafe', 'cafe-park', 'park-river', 'river-inn'], EMOH = ['cafe-inn', 'inn-river', 'river-park', 'park-cafe'];
/** Around both blocks of Buttercup Row, one way and the other. */
const ROW = ['tulip-duck', 'duck-apple', 'apple-bee', 'bee-clover', 'clover-honey', 'honey-tulip'], WOR = ['duck-tulip', 'apple-duck', 'bee-apple', 'clover-bee', 'honey-clover', 'tulip-honey'];
export const VEHICLES: VehicleSpec[] = [
  // past the player's gate
  { by: 'van', lane: 'park-river', at: 4, top: 2.9, beat: HOME, roof: '#e87f9a', wall: '#fff4ea' },
  { by: 'bike', lane: 'river-park', at: 8, top: 3.3, beat: EMOH, roof: '#5fa8d8', who: 'dog', turn: 0.55 },
  { by: 'bike', lane: 'inn-cafe', at: 12, top: 3, beat: HOME, roof: '#f2b54a', who: 'bunny', turn: 0.8 },
  // around Willow Green in the old town
  { by: 'van', lane: 'green-green', at: 4, top: 2.8, beat: GREEN, roof: '#7fb069', wall: '#f4f8e4' },
  { by: 'bike', lane: 'green-green', at: 40, top: 3.1, beat: GREEN, roof: '#e2604c', who: 'mouse', turn: 0.3 },
  // on Buttercup Row
  { by: 'van', lane: 'duck-apple', at: 6, top: 2.9, beat: ROW, roof: '#e8a942', wall: '#fff4ea' },
  { by: 'bike', lane: 'clover-honey', at: 8, top: 3.4, beat: ROW, roof: '#e2604c', who: 'sheep', turn: 0.45 },
  { by: 'bike', lane: 'apple-duck', at: 12, top: 3.1, beat: WOR, roof: '#4f9fb5', who: 'fox', turn: 0.7 },
  // all over the city
  { by: 'van', lane: 'mill-green', at: 4, top: 3.3, roof: '#8f7be0', wall: '#f4f0ff' },
  { by: 'van', lane: 'tulip-mill', at: 20, top: 3.2, roof: '#6fb0d8', wall: '#fff6e0' },
  { by: 'van', lane: 'bridge-boulevard', at: 14, top: 3.4, roof: '#e2604c', wall: '#fff0d0' },
  { by: 'van', lane: 'linden-lark', at: 6, top: 3.1, roof: '#4f9fb5', wall: '#dff2f4' },
  { by: 'van', lane: 'cafe-inn', at: 3, top: 3.2, roof: '#e8a942', wall: '#fff6e0' },
  { by: 'van', lane: 'gull-cedar', at: 5, top: 3.3, roof: '#7fb069', wall: '#f4f8e4' },
  { by: 'bike', lane: 'lark-boulevard', at: 3, top: 4.1, roof: '#e87f9a', who: 'fox', turn: 0.4 },
  { by: 'bike', lane: 'boulevard-bridge', at: 12, top: 3.7, roof: '#f2b54a', who: 'mouse', turn: 0.7 },
  { by: 'bike', lane: 'cedar-linden', at: 3, top: 3.9, roof: '#7ab35c', who: 'bunny', turn: 0.5 },
  { by: 'bike', lane: 'boulevard-cafe', at: 4, top: 4, roof: '#5fa8d8', who: 'sheep', turn: 0.2 },
  { by: 'bike', lane: 'gardens', at: 10, top: 3.4, roof: '#6aa862', who: 'dog', turn: 0.3 },
  { by: 'bike', lane: 'pond', at: 0, top: 3.1, roof: '#8f7be0', who: 'raccoon', turn: 0.6 },
];

/** From bow to stern. */
export const BOAT_LENGTH = 3.8;
export interface Boat { model: 'sailboat' | 'boat'; sail?: string; way: Way; start: number; top: number }
const oval = (x: number, z: number, rx: number, rz: number): Way => Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * 0.628) * rx, z + Math.sin(i * 0.628) * rz]);
// each has its own piece of the bay
export const BOATS: Boat[] = [
  { model: 'sailboat', sail: '#e2604c', way: oval(118, -16.6, 12, 2.1), start: 0, top: 1.2 },
  { model: 'sailboat', sail: '#fff0d0', way: oval(119, -25.2, 14.5, 2.2), start: 30, top: 1 },
  { model: 'sailboat', sail: '#4f9fb5', way: oval(126, -34, 20, 2.4), start: 44, top: 1.1 },
  { model: 'sailboat', sail: '#f2b54a', way: oval(124, -44.6, 18, 2.6), start: 90, top: 1.1 },
];

/** A mother with her young, or swans. `y`: how high the water is. */
export interface Flock { birds: string[]; way: Way; y: number; start: number; top: number }
const FAMILY = ['duckie', 'duckling', 'duckling', 'duckling', 'duckling'];
const river = (z0: number, z1: number, off: number, x: (z: number) => number): Way => {
  const n = 7, down: Way = Array.from({ length: n }, (_, i) => { const z = z0 + ((z1 - z0) * i) / (n - 1); return [x(z) - off, z]; });
  return [...down, ...down.map(([, z]): [number, number] => [x(z) + off, z]).reverse()];
};
export const FLOCKS: Flock[] = [
  { birds: FAMILY, way: river(3, 38, 1.5, (z) => 50 + 2 * Math.sin(z * 0.09)), y: -0.75, start: 0, top: 0.7 },
  { birds: FAMILY, way: river(-32, 34, 1.4, (x) => 44 + 1.3 * Math.sin(x * 0.07)).map(([z, x]): [number, number] => [x, z]), y: -0.75, start: 20, top: 0.7 },
  { birds: ['swan', 'swan'], way: oval(118, 30, 6.6, 2.1), y: -0.2, start: 0, top: 0.5 },
  { birds: FAMILY, way: oval(28.5, 25.5, 6.6, 4.2), y: -0.2, start: 8, top: 0.6 },
  { birds: FAMILY, way: oval(8.7, -38.4, 2.7, 1.5), y: -0.2, start: 4, top: 0.5 },
  { birds: ['duckie', 'duckling', 'duckling'], way: oval(13.3, 9.4, 2.3, 1.3), y: -0.2, start: 0, top: 0.45 },
];

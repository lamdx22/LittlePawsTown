// Where everyday life takes place: the shops around the fountain on Market Square, a few steps from the player's house.
// One table for the world, the modules and the neighbours. Whoever moves a shop changes it here, and everything that belongs to it follows.
import { GREEN } from './map';

/** Where something stands, and how far it is turned. */
export interface Stand { x: number; z: number; r: number }
/** A spot beside something, turned with it: so far to its right, and so far in front of it. */
export const by = ({ x, z, r }: Stand, right: number, front: number): [number, number] => [x + right * Math.cos(r) + front * Math.sin(r), z - right * Math.sin(r) + front * Math.cos(r)];

export const HUB = {
  store: { x: 66.9, z: 11.3, r: 0 },
  stall: { x: 72.7, z: 11.6, r: 0.1 },
  notice: { x: 80, z: 13.5, r: -0.06 },
  teastand: { x: 83.6, z: 11.5, r: -0.06 },
  kitchen: { x: 88.1, z: 10.9, r: 0 },
  caketable: { x: 90.1, z: 13.3, r: 0 },
  flowercart: { x: 71.7, z: 5.6, r: 0.12 },
  wishtree: { x: 83.9, z: 5.7, r: 0 },
} satisfies Record<string, Stand>;

/** Bruno in front of his store, Truffle beside her kitchen, and the place at the stove outside. */
export const STORE_STEP = by(HUB.store, 1.02, 3.1);
export const KITCHEN_STEP = by(HUB.kitchen, 0.5, 3.1);
export const STOVE_STEP = by(HUB.kitchen, 3.6, 1.95);
/** The copper pot on that stove; it is a part of the kitchen's model. */
export const POT = by(HUB.kitchen, 2.75, 1.5);
/** Beside the player's stall: where Grandpa keeps an eye on it, and later his sister, too. */
export const GRANDPA_SPOT = by(HUB.stall, 2.95, 0.95);
export const SISTER_SPOT = by(HUB.stall, 4.15, 1.5);
/** Flower beds on the square: x, z, and the way they are turned. */
export const SQUARE_BEDS: [number, number, number][] = [[77.7, 14.3, 0], [73.9, 6.9, 1.2], [81.4, 7.1, -1.2], [77.6, 4.3, 0]];
/** Benches around the fountain. */
export const SQUARE_BENCHES: [number, number, number][] = [[75, 4.2, 0.35], [80.2, 4.2, -0.35], [85.2, 8.6, -Math.PI / 2], [70.4, 8.7, Math.PI / 2]];

/** Where the ten neighbours stroll to, when they have nothing to do. The first ones are where they stand in the morning. */
export const STROLLS: [number, number][] = [
  [73.8, 8.9], [78.9, 14.6], [79, 5.3], [85.6, 13.9], [82, 14.2], [86.6, 6.4], [70.7, 13.9], [82.2, 9.2],
  // on the square and around it
  [74.5, 13.7], [76.2, 13.4], [81.8, 4.1], [73, 4], [92.9, 14.4], [91.4, 10], [67.2, 6.2], [68.9, 15.4], [84.8, 15.5],
  // in the lane, the corner and the passage behind the player's house, on both sides of its street, and around the fountain on Daisy Green
  [71.4, 19.8], [80.6, 19.8], [74.6, 24.8], [82.6, 26.5], [67.6, 26.5], [90, 26.5], [85.2, 31], [74.4, 36.3], [84.6, 36.3], [67.6, 36.3], [90, 36.3], [81.4, 40.3], [76.8, 40.3], [86.4, 40.3], [70.4, 40.3],
  ...([[-2.1, -1], [2.2, -0.8], [0, 2.4]] as const).map(([x, z]): [number, number] => [GREEN.x + x, GREEN.z + z]),
];

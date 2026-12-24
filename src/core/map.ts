// The lie of the land, as plain numbers: how far one can walk, paths, water, named places, woods and flowers.
// world.ts builds it. x runs right, z runs towards the camera; the town square is around (0, 0).
// The city across the rivers is in citymap.ts.
import { CITY_PLACES, PARK_POND } from './citymap';

/** How far anybody can walk. */
export const BOUNDS = { x0: -42, x1: 137, z0: -10.5, z1: 86.5 };
/** The old town, which was here first: everything west and north of the rivers. */
export const OLD_TOWN = { x0: -42, x1: 42, z0: -10.5, z1: 36 };
/** The ground reaches further than anybody can walk: width, depth, and its middle. */
export const GROUND = { w: 288, d: 136, x: 47.5, z: 36 };

export interface Water { x: number; z: number; rx: number; rz: number }
export const POND: Water = { x: 14.2, z: 8, rx: 6.2, rz: 4.7 };
export const LAKE: Water = { x: 28.5, z: 25.5, rx: 10, rz: 6.6 };
export const WATERS: Water[] = [POND, LAKE, PARK_POND];
/** An island in the lake, as a share of its size. */
export const ISLE = 0.26;

/** Places with a name: a board stands there, and the map leads there (`to` is where one arrives, `pin` where the map writes the name). */
export interface Place { name: string; board: [number, number, number]; to: [number, number]; pin: [number, number] }
export const PLACES: Place[] = [
  { name: 'My garden', board: [-30, -0.95, 0.1], to: [-21.3, -0.1], pin: [-24.6, -4.4] },
  { name: 'Kitchen', board: [6.9, -5.7, 0.2], to: [10.4, -4.1], pin: [10.6, -8.2] },
  { name: 'Fishing pond', board: [17.2, 2.75, -0.15], to: [13.6, 2.4], pin: [15, 9.4] },
  { name: 'Little Paws Town', board: [1.5, 12.2, -0.12], to: [0.2, 1.2], pin: [-0.4, 0.4] },
  { name: 'Apple orchard', board: [-33.8, -0.4, 0.1], to: [-31, 1.2], pin: [-32.4, -2.4] },
  { name: 'Lavender field', board: [-15.6, 19.9, 0.15], to: [-19, 22.4], pin: [-20.4, 28.2] },
  { name: 'Kite hill', board: [2.6, 27.2, -0.15], to: [0.2, 28.6], pin: [0.6, 31.4] },
  { name: 'Lily lake', board: [17.2, 18, -0.25], to: [16.4, 20.2], pin: [28.4, 25.6] },
  { name: 'Pine camp', board: [26.2, -1.4, -0.1], to: [30.6, 1.4], pin: [32.2, -2.6] },
  ...CITY_PLACES,
];

/** Paw Street: paved from the orchard over the square to the bridge, with short ways to the doors. Nobody drives here. A single point is a round square. */
export const SQUARE = { x: -0.6, z: -1.6, r: 6.6 };
/** The fountain on the green, across the street from the player's house. */
export const GREEN = { x: -13.4, z: 7.2, r: 2.7 };
export const TOWN_STREETS: { pts: [number, number][]; w: number }[] = [
  { pts: [[SQUARE.x, SQUARE.z]], w: SQUARE.r * 2 },
  { pts: [[-30, 1.1], [-14, 1.1], [-8.6, 1], [-5, 0.4]], w: 3.2 },
  { pts: [[4.6, 0.2], [9, 0.5], [13.6, 0.8], [20, 0.6], [43.8, 0.6]], w: 2.8 },
  { pts: [[GREEN.x, GREEN.z]], w: GREEN.r * 2 },
  // to the town hall, the store and the kitchen
  { pts: [[0.1, -7], [0.3, -9.6]], w: 2 },
  { pts: [[-4.4, -3.4], [-6.9, -5.4]], w: 2 },
  { pts: [[4, -1.8], [6.4, -2.9], [9, -4.6], [11.7, -4.5]], w: 2 },
];

export const PATHS: [number, number][][] = [
  // in town: beside the garden, around the green and across it, to the dock and to the mill
  [[-20.1, -0.4], [-20.1, -7.8]],
  [[-9.2, 2.6], [-9.2, 8.8], [-11.2, 11.6], [-15.6, 11.6], [-17.6, 8.8], [-17.6, 2.6]],
  [[-13.4, 2.6], [-13.4, 4.6]], [[-13.4, 9.8], [-13.4, 11.6]], [[-17.6, 7.2], [-16, 7.2]], [[-10.8, 7.2], [-9.2, 7.2]],
  [[13.6, 2], [13.6, 3.4]],
  [[0.5, 4.6], [0.6, 5], [-1, 10], [0.5, 16], [-0.6, 22], [0.2, 28.6]],
  [[11, -0.6], [14, -2], [17.5, -8.5]],
  // west to the orchard
  [[-30, 1.1], [-32, 0.9], [-35.5, 1.8]],
  // the long way round, along the south
  [[-27, 2.4], [-26.2, 7], [-25, 13], [-22.6, 18.5], [-19, 22.2]],
  [[-19, 22.2], [-12.5, 21.4], [-6.5, 19.4], [-0.1, 18.6]],
  [[-0.1, 18.6], [7, 17.6], [12.6, 18.4], [16.4, 20.2], [17, 23.4]],
  [[12.6, 18.4], [17.5, 16.4], [23, 15.6], [29.6, 13.8], [31.6, 8], [30.6, 1.8]],
];
/** Neighbours' houses in the old town: model, x, z, roof and walls. The back row is only looked at. */
export const TOWN_HOUSES: { m: string; x: number; z: number; roof: string; wall: string }[] = [
  { m: 'cottage', x: 23.6, z: -5, roof: '#e0744c', wall: '#fff4dc' },
  { m: 'cottage', x: -29.4, z: -13, roof: '#5fa577', wall: '#fbe6c0' }, { m: 'townhouse', x: -23, z: -12.9, roof: '#e0664a', wall: '#fff0d2' }, { m: 'tallhouse', x: -14.4, z: -12.7, roof: '#e09a3e', wall: '#d4e8ea' },
  { m: 'tallhouse', x: -5, z: -13.4, roof: '#4f8fc0', wall: '#ffdcc2' }, { m: 'townhouse', x: 6.4, z: -13.4, roof: '#6aa862', wall: '#ffd9dc' }, { m: 'cottage2', x: 13.2, z: -13.6, roof: '#cf6f8a', wall: '#fff4dc' },
];

/** Trees that stand where one walks: model, x, z, size. */
export const TREES: [string, number, number, number][] = [
  ['tree0', -12.2, -5.8, 1.15], ['tree0', -4.6, -10.4, 0.95], ['tree1', 5.1, -11, 1.05], ['tree0', 14.2, -6.2, 1.05], ['tree1', 7.4, -9.9, 0.85],
  ['tree0', -20.6, 12.4, 1.25], ['tree1', -7.4, 16.2, 0.95], ['tree0', 8.4, 21.4, 1.1], ['tree0', 21.4, 3.2, 1.2], ['tree1', 21.6, 12.6, 1.2], ['tree1', -17.6, -10.2, 1.15],
  ['cypress', -11.6, -8.8, 1.2], ['cypress', -4.6, -8.3, 0.95], ['cypress', 4.6, -9.5, 1.1], ['cypress', 13.7, -9.8, 1.3], ['cypress', 14.9, -9.2, 1.05], ['cypress', -20, -10, 1.3], ['cypress', -29.8, -9.6, 1.05], ['cypress', 20.6, -5.2, 1.2],
  // the south
  ['tree1', -30.5, 15.5, 1.2], ['tree0', -39.5, 13, 1.2], ['tree0', -10.5, 27.5, 1.15], ['tree1', -39, 30.5, 1.25], ['tree1', 9.6, 32.5, 1.2], ['tree0', 17.5, 33.6, 1.2], ['tree1', 39.8, 20, 1.15], ['tree0', 26.6, 10.6, 1.05], ['cypress', -29.4, 18.2, 1.1], ['cypress', -8.6, 33.2, 1.2], ['cypress', 39.6, 33, 1.3],
  // the orchard, in rows
  ...[-9, -5.2, 5.4, 9.2].flatMap((z, j) => [-38.6, -34.8, -31].map((x, i): [string, number, number, number] => ['appletree', x + (j % 2) * 0.9, z + (i % 2) * 0.3, 0.95 + ((i * 7 + j * 3) % 5) * 0.05])),
  // pines around the camp
  ...([[27.6, -7.4, 1.35], [31.4, -8.6, 1.2], [35.2, -7.2, 1.45], [38.8, -8.8, 1.25], [40.4, -4.2, 1.4], [37.6, -2.7, 1.1], [40.6, 3.4, 1.35], [37.4, 6.2, 1.2], [40.2, 9.8, 1.4], [35.6, 10.2, 1.05], [26.6, 5.2, 1.15], [23.8, 8, 1.3], [37.2, 12.2, 1.25], [34, -4.4, 0.95], [28.6, 7.6, 0.95]] as const).map(([x, z, s]): [string, number, number, number] => ['pine', x, z, s]),
];

export const BUSHES: [number, number][] = [
  [-14.2, -5.4], [-20.6, -9.6], [-11, -7.3], [-5.0, -9.2], [6.3, -9.9], [12.6, -8.2], [20.4, -2.2], [20.8, 11], [-19.2, 13.4], [-6.6, 12.6], [5.4, 12.9], [16.3, -10.6], [-19.4, 4.4], [7.3, 11.4], [-3.1, 7.6],
  [-24, 5], [-29, 11.8], [-38.8, 16.8], [-13.4, 25.4], [-5.2, 24.4], [6.4, 24], [13.6, 29.6], [22.4, 17.6], [37.6, 18.2], [34.4, 6.8], [-30.2, -7.2], [3.4, 35], [-20, 34.4], [40.6, 25],
];
export const ROSES: [number, number][] = [[-14.6, -3.9], [-19.4, 3.5], [2.9, -10], [-2.5, -10], [6.4, -7.4], [-11.5, -5.0], [3.2, 5.8], [-24.4, 3.5], [-16.8, 17.6], [3.4, 21], [14.2, 21.8], [28.4, 3.4]];
/** x, z, size */
export const ROCKS: [number, number, number][] = [
  [9.6, 3.9, 0.7], [19.6, 4.4, 0.9], [8.6, 11.9, 0.8], [-31.8, -10, 1.4], [15.6, 13.2, 0.8], [20.9, -7.6, 1.2],
  [-33.4, 12.6, 1.1], [18, 28.6, 1], [23.4, 33.4, 1.2], [38.8, 21.4, 1.1], [-3.4, 29.8, 0.9], [35.8, 2.8, 1], [-40.4, -2, 1.3], [7.4, 29, 0.8],
];

/** Drifts of flowers: x, z, how far they spread both ways, how many, and their colours (0 white, 1 yellow, 2 pink, 3 lavender, 4 coral, 5 blue). */
export const DRIFTS: [number, number, number, number, number, number[]][] = [
  [4.6, 7.4, 4.6, 3.6, 190, [0, 0, 2, 2, 4]], [-4.6, 6.2, 3.4, 2.6, 130, [0, 3, 3, 2]], [-4.5, 12, 3.6, 2.8, 120, [2, 2, 0]], [8.8, 13, 3.4, 2.4, 100, [3, 3, 5, 1]],
  [-12.5, -2.8, 3, 2.2, 90, [0, 0, 1]], [-15.8, 4.6, 1.3, 1.3, 46, [2, 0]], [-11, 4.6, 1.3, 1.3, 46, [1, 0]], [-15.8, 9.8, 1.3, 1.3, 46, [3, 0]], [-11, 9.8, 1.3, 1.3, 46, [4, 0]], [-19.5, 2.6, 2.4, 2, 60, [2, 0]], [-20, 8, 1.8, 4, 80, [3, 3, 0]], [-13, 13.8, 5, 1.8, 120, [4, 1, 0]],
  [8, 3.2, 2.6, 1.6, 60, [2, 0]], [17.5, -3, 3, 2.6, 120, [3, 3, 0, 5]], [11, -1.8, 2.6, 0.9, 50, [2, 0]], [20.6, 5.6, 2, 3, 70, [1, 0]], [5.6, -7.2, 1.8, 1.6, 40, [2, 2, 0]], [-2.6, -9.4, 2, 1.4, 40, [3, 0]],
  [15, -12, 3.4, 2, 70, [1, 4]], [-18, -9, 3, 1.4, 60, [2, 0]], [18, 14.6, 4, 1.8, 90, [2, 2, 0]], [-24, -10, 4, 1, 50, [1, 0]],
  // the orchard: daisies and buttercups under the trees
  [-33, -7, 7, 3, 170, [0, 0, 1]], [-34, 7, 7, 3.4, 170, [0, 1, 0]], [-39, 1, 2.4, 3, 50, [2, 0]], [-23.4, 10, 2, 4, 70, [2, 4]],
  // around the lavender
  [-29, 24, 2.4, 6, 90, [0, 1]], [-20, 33.6, 9, 1.6, 120, [2, 0, 2]], [-9.6, 23.6, 3, 2, 80, [1, 0]], [-15, 17.4, 4, 1.6, 70, [2, 0]],
  // kite hill: every colour there is
  [-4.6, 28, 4, 4.6, 210, [2, 2, 0, 4]], [5.6, 29.4, 4.4, 4.6, 210, [0, 1, 0, 5]], [0.4, 33.4, 6, 2, 140, [3, 2, 3]], [4.8, 21.4, 3, 2, 80, [2, 0]],
  // the lake shore
  [14.6, 26, 2.4, 4.6, 120, [5, 5, 0]], [28, 17.4, 6, 1.3, 90, [2, 0]], [28, 34.4, 9, 1.4, 110, [1, 5, 0]], [40, 26, 1.8, 6, 80, [3, 0]],
  // clearings in the pine wood
  [33, 4, 3.4, 2, 70, [0, 5]], [27, -4, 3, 2, 70, [3, 0]], [36, 10, 3.6, 3, 70, [5, 0]], [21.6, 16.6, 3, 1.4, 60, [3, 2]],
];
/** Rows of lavender: x from, x to, z. */
export const LAVENDER: [number, number, number][] = [25, 26.5, 28, 29.5, 31].map((z) => [-27, -13.4, z]);

/** Where neighbours stroll to, when they have nothing to do. */
export const STROLLS: [number, number][] = [
  [-9.2, 1.3], [-4.4, 1.3], [0.8, 0.9], [2.6, -1.6], [0.8, -4.4], [8.4, 0.6], [12.6, 0.9], [-0.9, 7], [3.6, 7.2], [-8.6, -2.4], [7.2, -2.9], [-1.2, 4.6], [-7.6, 6.4], [10, 1.1], [16.5, 1.1], [-13.4, 1.6], [-13.4, 4.9], [-16.2, 11.4], [-10.6, 7.6],
  [-23.6, 0.6], [0.3, 16.4], [21, 0.5],
];

// The lie of the land, as plain numbers: how far one can walk, paths, water, named places, woods and flowers.
// world.ts builds it. x runs right, z runs towards the camera; the square of the old town is around (0, 0).
// The city east of the river, where the player lives, is in citymap.ts, and its shops are in hub.ts.
import { CITY_PLACES, DOOR, PARK_POND, SIZE } from './citymap';
import { FARM, FARM_PATHS, FARM_POND } from './farmland';

/** How far anybody can walk. East of the river the land ends sooner, and only the player's farm reaches so far south: see `northEnd` and `southEnd`. */
export const BOUNDS = { x0: -42, x1: 137, z0: -60.5, z1: 102.5 };
/** Where the city ends in the east: behind the promenade lies the bay. */
export const PROMENADE = 100.3;
/** The last z one can walk to in the north: behind Buttercup Row, behind the last street of the city, and at the quay. */
export const northEnd = (x: number): number => (x < 50 ? BOUNDS.z0 : x < PROMENADE ? -44 : -10.5);
/** The old town around its square and its green, west of the river. Buttercup Row lies north of it. */
export const OLD_TOWN = { x0: -42, x1: 42, z0: -10.5, z1: 36 };
/** Where the land ends in the south: the railway runs around the farm. */
export const southEnd = (x: number): number => BOUNDS.z1 - 16 * (1 - Math.min(1, Math.max(0, Math.min((x - 10) / 14, (99 - x) / 15))));
/** The ground reaches further than anybody can walk: width, depth, and its middle. It is drawn in square tiles, so width and depth are so many whole tiles. */
export const GROUND = { w: 288, d: 216, x: 47.5, z: 12, tile: 36 };

export interface Water { x: number; z: number; rx: number; rz: number }
export const POND: Water = { x: 14.2, z: 8, rx: 6.2, rz: 4.7 };
export const LAKE: Water = { x: 28.5, z: 25.5, rx: 10, rz: 6.6 };
/** The duck pond on Buttercup Row. */
export const DUCK_POND: Water = { x: 8.7, z: -38.4, rx: 4.4, rz: 3 };
export const WATERS: Water[] = [POND, LAKE, PARK_POND, DUCK_POND, FARM_POND];
/** An island in the lake, as a share of its size. */
export const ISLE = 0.26;

/** Places with a name: a board stands there (the player's own gate needs none), and the map leads there (`to` is where one arrives, `pin` where the map writes the name). */
export interface Place { name: string; board?: [number, number, number]; to: [number, number]; pin: [number, number] }
export const PLACES: Place[] = [
  { name: 'My home', to: [79.8, 34.6], pin: [78.6, 29.6] },
  { name: 'My farm', to: [FARM.gate, FARM.z0 + 1.6], pin: [53, 82] },
  { name: 'Daisy Green', board: [77.4, 58.1, -0.1], to: [71, 58.6], pin: [69.4, 61.6] },
  { name: 'Fishing pond', board: [17.2, 2.75, -0.15], to: [13.6, 2.4], pin: [15, 9.4] },
  { name: 'Old Village', board: [4.1, 11.4, -0.12], to: [0.2, 1.2], pin: [-0.4, 0.4] },
  { name: 'Willow Green', board: [-20.4, 34.1, 0.1], to: [-14.6, 26.9], pin: [-14.6, 29.4] },
  { name: 'Apple orchard', board: [-33.8, -0.4, 0.1], to: [-31, 1.2], pin: [-32.4, -2.4] },
  { name: 'Lavender field', board: [-35.6, 25.4, 0.15], to: [-36.6, 24], pin: [-32.6, 35.6] },
  { name: 'Kite hill', board: [11.6, 26.2, -0.15], to: [9.3, 27.4], pin: [9, 30.6] },
  { name: 'Lily lake', board: [18.6, 20.4, -0.25], to: [16.2, 21.4], pin: [28.4, 25.6] },
  { name: 'Pine camp', board: [28.3, -1.35, -0.1], to: [30.6, 1.4], pin: [32.2, -2.6] },
  { name: 'Buttercup Row', board: [-13.2, -21.5, 0.1], to: [-10.4, -23.9], pin: [-20, -26] },
  { name: 'Duck pond', board: [4.7, -30.5, 0.1], to: [8.7, -32.4], pin: [8.7, -38.4] },
  { name: 'Tulip field', board: [29.4, -19.4, -0.1], to: [28.4, -27], pin: [36, -27.4] },
  ...CITY_PLACES,
];

/** Paw Street in the old town: paved from the orchard over the square to the bridge, with short ways to the doors. Nobody drives here. A single point is a round square. */
export const SQUARE = { x: -0.6, z: -1.6, r: 6.6 };
/** Daisy Green: a fountain, swings, and the little railway around them all. From the player's gate straight across the street, between the houses there and over the rails. */
export const GREEN = { x: 71, z: 61.5, r: 2.35 };
export const TOY_RAIL = ([[4, -3.1], [-4, -3.1], [-11.6, -3.1], [-14.1, -2.1], [-15, 0.1], [-14, 2.3], [-11.4, 3.2], [-3.4, 3.2], [4, 3.2], [6.3, 2.3], [7.2, 0.1], [6.4, -2.1]] as const).map(([x, z]): [number, number] => [GREEN.x + x, GREEN.z + z]);
/** Its older sister across the river, in the middle of the old town's gardens. */
export const OLD_GREEN = { x: -14.6, z: 29.2, r: 2.35 };

/** A house with its garden, its fence and its gate; yards.ts lays them all out in the same way. `x`: the gate, the path and the door; `z`: the middle of the house. */
export interface Lot { m: string; x: number; z: number; /** half its width */ half: number; /** how far it reaches to the left, when that is more */ left?: number; /** no gate at the back */ closed?: true; /** the fence at the street, and the one behind the house */ front: number; back?: number; roof: string; wall: string; mine?: true; /** what grows left and right of the path */ grows?: [string, string]; /** the trees beside the house */ trees?: [string, string]; /** what stands there, too, and in the corner at the street */ beside?: string; corner?: string }
export const LOTS: Lot[] = [
  // Willow Green in the old town: all of them look over the street to the fountain
  { m: 'cottage', x: -36.5, z: 10.4, half: 5.2, front: 21, back: 5.8, roof: '#e0744c', wall: '#fff4dc', grows: ['pumpkin', 'wheat'], trees: ['citytree', 'appletree'], beside: 'beehive' },
  { m: 'cottage2', x: -25.9, z: 10.4, half: 5.4, front: 21, back: 5.8, roof: '#cf6f8a', wall: '#fbe6c0', grows: ['strawberry', 'carrot'], trees: ['appletree', 'citytree'], beside: 'clothesline' },
  { m: 'cottage2', x: -14.6, z: 10.4, half: 5.9, front: 21, back: 5.8, roof: '#4a90c4', wall: '#fff0d2', grows: ['carrot', 'pumpkin'], trees: ['appletree', 'blossom'], beside: 'bench', corner: 'birdbath' },
  { m: 'cottage', x: -3.6, z: 10.4, half: 5.1, front: 21, back: 5.8, roof: '#6aa862', wall: '#ffe9dc', grows: ['wheat', 'strawberry'], trees: ['blossom', 'citytree'], beside: 'clothesline' },
  // Paw Street
  { m: 'cottage2', x: -27.4, z: -6.6, half: 4.6, front: -0.95, roof: '#4a90c4', wall: '#fff4dc', trees: ['blossom', 'appletree'], beside: 'clothesline' },
  { m: 'cottage', x: -18.2, z: -6.6, half: 4.6, front: -0.95, roof: '#e8a942', wall: '#fbe6c0', trees: ['citytree', 'blossom'], beside: 'bench' },
  // Buttercup Row: with a garden between the two streets, and without one at the back
  { m: 'cottage2', x: -28.1, z: -39.2, half: 5.7, front: -28.6, back: -43.8, roof: '#e8a942', wall: '#ffe9dc', grows: ['carrot', 'pumpkin'], trees: ['citytree', 'blossom'], beside: 'bench' },
  { m: 'cottage', x: -16.7, z: -39.2, half: 5.7, front: -28.6, back: -43.8, roof: '#4a90c4', wall: '#fff4dc', grows: ['strawberry', 'wheat'], trees: ['appletree', 'citytree'], beside: 'beehive' },
  { m: 'cottage', x: -35.2, z: -56.25, half: 4.6, front: -50.6, roof: '#6aa862', wall: '#fbe6c0', trees: ['appletree', 'citytree'], beside: 'clothesline' },
  { m: 'cottage2', x: -11.2, z: -56.25, half: 4.6, front: -50.6, roof: '#e0744c', wall: '#e4f0dc', trees: ['blossom', 'appletree'], beside: 'bench' },
  { m: 'cottage', x: -2, z: -56.25, half: 4.6, front: -50.6, roof: '#9a76c4', wall: '#fff4dc', trees: ['citytree', 'blossom'], beside: 'beehive' },
  { m: 'cottage2', x: 20.6, z: -56.25, half: 4.6, front: -50.6, roof: '#cf6f8a', wall: '#fff0d2', trees: ['blossom', 'citytree'], beside: 'clothesline' },
  // the player: a yard with a fence all around, in a street of its kind in the middle of the city. The garden lies on the left of the house, the lawn with the bench on the right; the beds are on the farm (farmland.ts)
  { m: 'cottage2', x: 79.8, z: 29.45, half: 4.6, left: 10.4, front: 35.6, back: 27.3, closed: true, roof: '#e07a3c', wall: '#fff6e4', mine: true, trees: ['citytree', 'citytree'], beside: 'bench' },
  // the neighbours: on both sides of it, in the row behind it with a lane in between, and by the river, where the green ends
  { m: 'cottage', x: 65.85, z: 29.3, half: 3.55, left: 3.55, front: 35.6, back: 27.3, closed: true, roof: '#6aa862', wall: '#fff4dc', trees: ['citytree', 'blossom'], beside: 'bench' },
  { m: 'cottage', x: 88.4, z: 29.3, half: 5.7, left: 2.4, front: 35.6, back: 27.3, closed: true, roof: '#4a90c4', wall: '#fbe6c0', trees: ['blossom', 'appletree'], beside: 'clothesline' },
  { m: 'cottage2', x: 67.1, z: 22.3, half: 4.2, left: 4, front: 25.7, back: 20.3, closed: true, roof: '#cf6f8a', wall: '#fff0d2', trees: ['appletree', 'citytree'], beside: 'birdbath' },
  { m: 'cottage', x: 78.6, z: 22.1, half: 5.7, left: 2.5, front: 25.7, back: 20.3, closed: true, roof: '#e8a942', wall: '#ffe9dc', trees: ['citytree', 'blossom'], beside: 'clothesline' },
  { m: 'cottage', x: 89.7, z: 22.1, half: 4.4, left: 3.7, front: 25.7, back: 20.3, closed: true, roof: '#9a76c4', wall: '#e4f0dc', trees: ['blossom', 'citytree'], beside: 'beehive' },
  { m: 'cottage', x: 56.7, z: 44.4, half: 4.1, left: 2.4, front: 49, back: 41.5, closed: true, roof: '#e0744c', wall: '#fff4dc', trees: ['appletree', 'citytree'] },
  // the row across the street: they look over at the player's gate, so we see them from behind
  { m: 'cottage', x: 67.57, z: 46.4, half: 3.53, left: 4.07, front: 40.8, back: 49.4, closed: true, roof: '#4a90c4', wall: '#ffe9dc', trees: ['blossom', 'citytree'], beside: 'clothesline' },
  { m: 'cottage2', x: 75.3, z: 46.4, half: 3.6, left: 4.2, front: 40.8, back: 49.4, closed: true, roof: '#6aa862', wall: '#fbe6c0', trees: ['citytree', 'appletree'], beside: 'beehive' },
  { m: 'cottage', x: 84.4, z: 46.4, half: 3.25, left: 3.75, front: 40.8, back: 49.4, closed: true, roof: '#cf6f8a', wall: '#fff4dc', trees: ['blossom', 'citytree'], beside: 'bench' },
];
/** Which way a house looks: 1 towards us, -1 away from us, when its street lies behind it. */
export const facing = (l: Lot): 1 | -1 => (l.front > l.z ? 1 : -1);
export const HOME_LOT = LOTS.find((l) => l.mine)!;
export const TOWN_STREETS: { pts: [number, number][]; w: number }[] = [
  { pts: [[SQUARE.x, SQUARE.z]], w: SQUARE.r * 2 },
  { pts: [[-30, 1.1], [-14, 1.1], [-8.6, 1], [-5, 0.4]], w: 3.2 },
  { pts: [[4.6, 0.2], [9, 0.5], [13.6, 0.8], [20, 0.6], [43.8, 0.6]], w: 2.8 },
  // the fountains on the two greens and the ways to them, and where the street ends in the west
  ...[GREEN, OLD_GREEN].flatMap(({ x, z, r }): { pts: [number, number][]; w: number }[] => [{ pts: [[x, z]], w: r * 2 }, { pts: [[x, z - 4.6], [x, z + 4.8]], w: 1.9 }]),
  { pts: [[-31.5, 23.1], [-39, 23.1]], w: 3 },
  // before the store and the kitchen on Market Square
  { pts: [[63.4, 14.3], [94, 14.3]], w: 2 }, { pts: [[63.4, 15.4], [94, 15.4]], w: 2 },
  // between the two rows of yards where the player lives: the lane, the passage from street to street, and a corner to sit and work in
  { pts: [[61.6, 26.5], [95, 26.5]], w: 1.5 }, { pts: [[85.2, 19.4], [85.2, 36]], w: 1.5 }, { pts: [[73.7, 19.4], [73.7, 24.8]], w: 3.6 },
  // from the zebra before the player's gate between the houses across the street
  { pts: [[79.78, 40], [79.78, 50.4]], w: 1.4 },
  // to the clock tower, the florist and the café
  { pts: [[0.1, -7], [0.3, -9.6]], w: 2 },
  { pts: [[-4.4, -3.4], [-9.6, -4.4], [-9.8, -6]], w: 2 },
  { pts: [[4, -1.8], [6.4, -2.9], [9, -4.6], [9, -6]], w: 2 },
];

export const PATHS: [number, number][][] = [
  // in town: to every door and out again at the back, to the dock, from the square to Willow Green, and to the mill
  ...LOTS.flatMap((l): [number, number][][] => {
    const [hw, hd] = SIZE[l.m], door = DOOR[l.m] ?? 0, k = facing(l), step = l.z + k * (hd + 0.5), middle = l.x - door;
    if (l.back === undefined) return [[[l.x, step], [l.x, l.front + 0.5]]];
    // to the gate; at home also into the garden and to the table
    if (l.closed) return [[[l.x, step], [l.x, l.front + k * 0.4]], ...(l.mine ? [[[l.x, l.front - 1.75], [l.x - 3, l.front - 1.75], [l.x - 7.2, l.front - 3.1]] as [number, number][], [[l.x, l.front - 2.3], [l.x + 2.7, l.front - 2.6]] as [number, number][]] : [])];
    // on the side of the house that has more room
    const p = door < 0 ? (l.x - l.half + middle - hw) / 2 : (l.x + l.half + middle + hw) / 2;
    return [[[l.x, step], [l.x, l.front + 0.4]], [[l.x, step + 0.4], [p, step - 0.2], [p, l.back], [p, l.back - 2.9]]];
  }),
  ...FARM_PATHS,
  [[13.6, 2], [13.6, 3.4]],
  // from the gate by the river to the street
  [[56.7, 49.9], [62.2, 49.9]],
  [[0.5, 4.6], [1.4, 7], [2.5, 12], [2.7, 17], [2.2, 21]],
  [[11, -0.6], [14, -2], [17.5, -8.5]],
  // north to Buttercup Row: past the florist, past the mill, through the orchard, and from the camp to the tulips
  [[-12.3, -0.7], [-12.3, -11], [-11.2, -14.4], [-10.4, -23.6]],
  [[17.5, -8.5], [15.9, -11], [15.7, -16.6], [16.2, -23.6]],
  [[-36.2, 1.4], [-36.6, -3], [-36.4, -10], [-36.5, -23.6]],
  [[31.2, 0.4], [31.3, -6], [31.6, -13], [31, -19.6]],
  [[26.9, -27], [30, -27], [36.2, -27.3], [36.2, -34.2]], [[31, -19.6], [30, -27]],
  // west to the orchard
  [[-30, 1.1], [-32, 0.9], [-35.5, 1.8]],
  // from the road to kite hill, to the lake and to the camp
  [[9.8, 23.4], [9.4, 28.6]],
  [[15.8, 19.8], [16.4, 21.4], [16.8, 23.8]],
  [[29.6, 12.8], [31.6, 8], [30.6, 1.8]],
];
/** Houses without a yard in the old village: model, x, z, roof and walls. Cottages, no tall houses: those belong to the city. The back row is only looked at. */
export const TOWN_HOUSES: { m: string; x: number; z: number; roof: string; wall: string }[] = [
  { m: 'florist', x: -8.2, z: -7.8, roof: '#9a76c4', wall: '#ffd9dc' }, { m: 'cafe', x: 9, z: -8.2, roof: '#6aa862', wall: '#ffdcc2' },
  { m: 'cottage', x: -29.4, z: -13, roof: '#5fa577', wall: '#fbe6c0' }, { m: 'cottage2', x: -22.4, z: -12.9, roof: '#cf6f5a', wall: '#fff0d2' }, { m: 'cottage', x: -15.9, z: -12.8, roof: '#e09a3e', wall: '#fff4dc' },
  { m: 'cottage', x: -5.6, z: -13.4, roof: '#4f8fc0', wall: '#ffe9dc' }, { m: 'cottage', x: 6.6, z: -13.4, roof: '#5fa577', wall: '#fbe6c0' }, { m: 'cottage2', x: 12.1, z: -13.6, roof: '#cf6f8a', wall: '#fff4dc' },
];

/** Trees that stand where one walks: model, x, z, size. */
export const TREES: [string, number, number, number][] = [
  ['tree0', -7.4, -17.8, 1.15], ['tree0', -4.6, -10.4, 0.95], ['tree1', 5.1, -11, 1.05], ['tree0', 14.2, -6.2, 1.05], ['tree1', 7.4, -9.9, 0.85],
  ['tree0', 9.4, 14.9, 0.95], ['tree0', 13.6, 24.6, 1.1], ['tree0', 21.4, 3.2, 1.2], ['tree1', 20.9, 12, 1.2], ['tree1', -17.6, -10.2, 1.15],
  ['cypress', -13.6, -17.6, 1.2], ['cypress', -4.6, -8.3, 0.95], ['cypress', 4.6, -9.5, 1.1], ['cypress', 13.7, -9.8, 1.3], ['cypress', 14.9, -9.2, 1.05], ['cypress', -20, -10, 1.3], ['cypress', -29.8, -9.6, 1.05], ['cypress', 20.6, -5.2, 1.2],
  // the south
  ['tree1', 13, 34, 1.2], ['tree0', 17.5, 33.6, 1.2], ['tree1', 39.8, 20, 1.15], ['tree0', 39.6, 11.9, 1.05], ['cypress', 39.6, 33, 1.3],
  // the orchard, in rows
  ...[-9, -5.2, 5].flatMap((z, j) => [-38.6, -34.8, -31].map((x, i): [string, number, number, number] => ['appletree', x + (j % 2) * 0.9, z + (i % 2) * 0.3, 0.95 + ((i * 7 + j * 3) % 5) * 0.05])),
  // pines around the camp
  ...([[28.4, -7.6, 1.35], [33.6, -9.4, 1.2], [35.2, -7.2, 1.45], [38.8, -8.8, 1.25], [40.4, -4.2, 1.4], [37.6, -2.7, 1.1], [40.6, 3.4, 1.35], [37.4, 6.2, 1.2], [40.2, 9.8, 1.4], [35.6, 10.2, 1.05], [28.3, 4.9, 1.15], [28.4, 10.8, 1.3], [37.2, 12.2, 1.25], [34, -4.4, 0.95], [28.6, 7.6, 0.95]] as const).map(([x, z, s]): [string, number, number, number] => ['pine', x, z, s]),
];

export const BUSHES: [number, number][] = [
  [-20.6, -9.6], [-13.9, -8.6], [-5.0, -9.2], [6.3, -9.9], [12.6, -8.2], [20.4, -2.2], [20.8, 11], [5.4, 12.9], [16.3, -10.6], [-19.4, 4.9], [7.3, 11.4], [-2.6, 5], [-11, 5.2], [-28.4, 5.1],
  [-24, 5], [13.6, 29.6], [38.6, 20], [34.4, 6.8], [5.6, 35.4], [40.6, 25],
];
export const ROSES: [number, number][] = [[-14.8, 4.6], [2.9, -10], [-2.5, -10], [6.4, -7.4], [-14, -21], [3.2, 5.8], [-23, 4.2], [-7.4, 4.8], [14.2, 21.8], [28.4, 3.4]];
/** x, z, size */
export const ROCKS: [number, number, number][] = [
  [9.6, 3.9, 0.7], [19.6, 4.4, 0.9], [8.6, 11.9, 0.8], [-31.8, -10, 1.4], [15.6, 13.2, 0.8], [20.9, -7.6, 1.2],
  [18, 28.6, 1], [23.4, 33.4, 1.2], [38.8, 21.4, 1.1], [6.4, 26.4, 0.8], [35.8, 2.8, 1], [-40.4, -2, 1.3], [7.4, 29, 0.8],
];

/** Drifts of flowers: x, z, how far they spread both ways, how many, and their colours (0 white, 1 yellow, 2 pink, 3 lavender, 4 coral, 5 blue). */
export const DRIFTS: [number, number, number, number, number, number[]][] = [
  [4.6, 7.4, 4.6, 3.6, 190, [0, 0, 2, 2, 4]], [-4.6, 4.8, 3.6, 1.6, 100, [0, 3, 3, 2]], [8.8, 13, 3.4, 2.4, 100, [3, 3, 5, 1]],
  [-12.5, -2.8, 2, 2.2, 60, [0, 0, 1]],
  // behind the gardens of Willow Green
  [-31, 4.8, 5, 1.2, 90, [2, 0, 4]], [-20.6, 4.8, 4.4, 1.2, 80, [1, 0]], [-12, 4.8, 3.4, 1.2, 70, [3, 3, 0]],
  // on both greens, on the new one inside the little railway
  ...[GREEN, OLD_GREEN].flatMap(({ x, z }): [number, number, number, number, number, number[]][] => [[x - 4.4, z - 0.8, 2, 1.3, 60, [0, 1, 0]], [x + 4.4, z + 0.1, 1.8, 2, 80, [2, 0, 4]], [x - 4, z + 2, 3, 0.7, 60, [3, 0]], [x + 4.2, z + 2.2, 2.4, 0.5, 40, [0, 5]], [x - 10.4, z + 4.8, 5, 0.3, 46, [1, 0]]]),
  [8, 3.2, 2.6, 1.6, 60, [2, 0]], [17.5, -3, 3, 2.6, 120, [3, 3, 0, 5]], [11, -1.8, 2.6, 0.9, 50, [2, 0]], [20.6, 5.6, 2, 3, 70, [1, 0]], [5.6, -7.2, 1.8, 1.6, 40, [2, 2, 0]], [-2.6, -9.4, 2, 1.4, 40, [3, 0]],
  [15, -12, 3.4, 2, 70, [1, 4]], [-18, -9, 3, 1.4, 60, [2, 0]], [18, 14.6, 4, 1.8, 90, [2, 2, 0]], [-24, -10, 4, 1, 50, [1, 0]],
  // Buttercup Row: along the way there, on the green around the duck pond, and at the edge of the wood
  [-24, -19.4, 9, 2, 150, [1, 1, 0]], [3, -19.6, 8, 2, 150, [1, 0, 2]], [-1, -42.6, 3, 1.6, 90, [1, 2, 0]], [16.6, -41, 3.4, 2.4, 110, [3, 0, 5]], [9, -31.2, 4, 0.8, 60, [2, 4, 0]], [9, -44, 6, 0.7, 60, [1, 0]], [-10, -38, 0.6, 6, 40, [1, 0]],
  [-24, -59.6, 14, 0.8, 100, [1, 3, 0]], [10, -59.6, 10, 0.8, 80, [2, 1]], [34, -14, 6, 3, 110, [5, 0, 3]], [35, -47, 6, 5, 170, [0, 1, 5]], [-40.4, -36, 1.2, 12, 90, [1, 0, 2]],
  // the orchard: daisies and buttercups under the trees
  [-33, -7, 7, 3, 170, [0, 0, 1]], [-34, 7, 7, 3.4, 170, [0, 1, 0]], [-39, 1, 2.4, 3, 50, [2, 0]],
  // around the lavender
  [-40.4, 24.6, 1.6, 1.4, 40, [0, 1]], [-38, 35.4, 4, 1, 70, [2, 0, 2]],
  // kite hill: every colour there is
  [6.8, 30, 2, 4, 130, [2, 2, 0, 4]], [12, 29.6, 2.4, 4.2, 150, [0, 1, 0, 5]], [8.4, 34.6, 4, 1.6, 100, [3, 2, 3]], [5.6, 18.4, 1.8, 1.4, 60, [2, 0]], [-1.6, 28.8, 2.4, 2.8, 130, [0, 1, 0, 2]],
  // the lake shore
  [14.6, 26, 2.4, 4.6, 120, [5, 5, 0]], [28, 17.4, 6, 1.3, 90, [2, 0]], [28, 34.4, 9, 1.4, 110, [1, 5, 0]], [40, 26, 1.8, 6, 80, [3, 0]],
  // clearings in the pine wood
  [33, 4, 3.4, 2, 70, [0, 5]], [27, -4, 3, 2, 70, [3, 0]], [36, 10, 3.6, 3, 70, [5, 0]], [21.6, 16.6, 3, 1.4, 60, [3, 2]],
];
/** Rows of flowers in a field: x from, x to, z, and their colour as in DRIFTS. Lavender where Willow Green ends, and the tulips. */
export const ROWS_OF_FLOWERS: [number, number, number, number][] = [
  ...[26.6, 28.1, 29.6, 31.1, 32.6].map((z): [number, number, number, number] => [-41.8, -35, z, 3]),
  ...[2, 2, 1, 1, 4, 4, 0, 0, 2, 3, 3].map((colour, i): [number, number, number, number] => [32, 43, -21 - i * 1.2, colour]),
];

// The city east of the river, where the player lives, as plain numbers: water, bridges, streets, rails, houses and plots.
// city.ts builds it, next to the old town that map.ts describes. The shops on the square are in hub.ts. x runs right, z runs towards the camera; houses look towards the camera (+z).

export type DistrictId = 'market' | 'garden' | 'harbour' | 'blossom' | 'maple' | 'meadow';
export interface District {
  name: string;
  /** what the map and the city page say about it */
  about: string;
  /** colours of the roofs and walls in its streets */
  roofs: string[];
  walls: string[];
}
export const DISTRICTS: Record<DistrictId, District> = {
  market: { name: 'Market Square', about: 'Shops, a fountain, and the town hall clock', roofs: ['#e0664a', '#4f8fc0', '#6aa862', '#e09a3e', '#9a76c4'], walls: ['#fff0d2', '#ffdcc2', '#f9e8a8', '#d4e8ea', '#ffd9dc'] },
  garden: { name: 'Riverside Gardens', about: 'Cottages, flower beds and white fences', roofs: ['#4a90c4', '#e0744c', '#5fa577', '#cf6f8a'], walls: ['#fff4dc', '#fbe6c0', '#e4f0dc'] },
  harbour: { name: 'Harbour', about: 'Boats, fish crates and salty wind', roofs: ['#3f8fa6', '#e0664a', '#e8a942'], walls: ['#f4fbff', '#cfe8f2', '#ffd8c4', '#fff0c4'] },
  blossom: { name: 'Blossom Park', about: 'Pink trees around a quiet pond', roofs: ['#7c74c4', '#c96a8c', '#4f86a8'], walls: ['#fff2ea', '#f2e6f6', '#ffe4e0'] },
  maple: { name: 'Maple Hill', about: 'Red leaves, and the stars above them', roofs: ['#cf4a3c', '#e07a3c', '#b8503e'], walls: ['#fff6e4', '#ffe9c8', '#f6dcc0'] },
  // west of the river, behind the old town
  meadow: { name: 'Buttercup Row', about: 'Ducks, tulips and new neighbours', roofs: ['#e8a942', '#4a90c4', '#cf6f8a', '#6aa862'], walls: ['#fff4dc', '#ffe9dc', '#e4f0dc'] },
};

// ───────────────────────── water ─────────────────────────
/** The river that comes from the south and runs into the sea: its middle at a given z. */
export const RIVER = { half: 4.3, x: (z: number): number => 50 + 2 * Math.sin(z * 0.09), joins: 44 };
/** The one that joins it from the west: its middle at a given x. */
export const BROOK = { half: 4.3, z: (x: number): number => 44 + 1.3 * Math.sin(x * 0.07), joins: 50 };
/** How many metres inside the rivers a point lies; negative on land. */
export function riverDepth(x: number, z: number): number {
  const a = z < RIVER.joins ? RIVER.half - Math.abs(x - RIVER.x(z)) : RIVER.half - Math.hypot(x - RIVER.x(RIVER.joins), z - RIVER.joins);
  const b = x < BROOK.joins ? BROOK.half - Math.abs(z - BROOK.z(x)) : BROOK.half - Math.hypot(x - BROOK.joins, z - BROOK.z(BROOK.joins));
  return Math.max(a, b);
}
/** The pond in Blossom Park. */
export const PARK_POND = { x: 118, z: 30, rx: 9, rz: 3.9 };
/** The harbour wall: from x to x, where the sea comes up to it. */
export const QUAY = { x0: 103.5, x1: 135.5, z: -11.2 };
/** The harbour bay: from x to x, and as far as the quay in the south. In the north it is open to the sea. */
export const BAY = { x0: 101, x1: 138, z: QUAY.z + 0.5 };
/** Where the land ends in the north: far out in the west; between x0 and x1, behind the bay, the coast comes in. */
export const COAST = { west: -86, east: -20.2, x0: 100, x1: 138 };

// ───────────────────────── bridges ─────────────────────────
/** `len` and `rise` belong to the model, and so does a `w` of 3.4: a wider one is stretched. `rot` turns it (0: along x). */
export interface Bridge { model: string; x: number; z: number; rot: number; len: number; w: number; rise: number }
const stone = (x: number, z: number, rot: number, w = 3.4): Bridge => ({ model: 'bridge', x, z, rot, len: 13, w, rise: 0.95 });
export const BRIDGES: Bridge[] = [
  stone(RIVER.x(0.6), 0.6, 0),
  // the wide one, for whoever drives to the old town
  stone(RIVER.x(17.5), 17.5, 0, 5.4),
  stone(-7.5, BROOK.z(-7.5), Math.PI / 2),
  stone(12, BROOK.z(12), Math.PI / 2),
  { model: 'redbridge', x: PARK_POND.x, z: PARK_POND.z, rot: Math.PI / 2, len: 9, w: 2.2, rise: 1.2 },
];

// ───────────────────────── the hill ─────────────────────────
export const HILL = { x: 104, z: 67, rx: 27, rz: 15.5, h: 2.3 };

// ───────────────────────── roads and streets ─────────────────────────
/** Where roads meet: x, z. Vehicles wait their turn here. */
export const CROSSROADS: Record<string, [number, number]> = {
  bridge: [60.4, 0.6], boulevard: [97, 0.6],
  // Market Square lies between these streets and the next one; the player's garden between the next one and the one after it
  inn: [60.4, 17.7], cafe: [97, 17.7],
  river: [59.2, 38.2], park: [97, 38.2],
  // the streets behind the town hall
  linden: [60.4, -14.5], lark: [97, -14.5], cedar: [60.4, -32], gull: [97, -32],
  harbour: [107, 3],
  green: [2.6, 24.4], mill: [24.5, 15.2],
  // Buttercup Row
  tulip: [24.5, -26], duck: [-7, -26], apple: [-36.5, -26], bee: [-36.5, -48], clover: [-7, -48], honey: [24.5, -48],
};
/** Vehicles drive on the right of each road; roads.ts makes the lanes and the curves over the crossings. `w`: from kerb to kerb, pavements and all. */
export interface Road { from: string; to: string; via?: [number, number][]; w: number; oneway?: true }
const road = (from: string, to: string, via?: [number, number][]): Road => ({ from, to, via, w: 5 });
export const ROADS: Road[] = [
  road('bridge', 'boulevard'), road('inn', 'cafe'), road('river', 'park'), road('linden', 'lark'), road('cedar', 'gull'),
  road('bridge', 'inn'), road('inn', 'river', [[60.4, 21], [59.3, 30]]), road('boulevard', 'cafe'), road('cafe', 'park'),
  road('bridge', 'linden'), road('linden', 'cedar'), road('boulevard', 'lark'), road('lark', 'gull'),
  road('boulevard', 'harbour', [[103, 1.8]]),
  // once around the harbour: past the boats' gate, along the quay and back
  { from: 'harbour', to: 'harbour', via: [[110.4, 6.3], [114, 6.5], [131.4, 6.5], [135, 3], [135, -5.5], [112.6, -5.5], [109, -3.4]], w: 3.8, oneway: true },
  // over the wide bridge into the old town, and around its green
  road('inn', 'mill', [[57, 17.5], [46, 17.5], [36, 15.5]]), road('mill', 'green', [[17, 16.6], [9.6, 20.8]]),
  // over Paw Street and past the mill to Buttercup Row: two blocks between two streets
  road('mill', 'tulip'), road('tulip', 'duck'), road('duck', 'apple'), road('apple', 'bee'), road('bee', 'clover'), road('clover', 'honey'), road('honey', 'tulip'), road('duck', 'clover'),
  { from: 'green', to: 'green', via: [[-3, 23.1], [-31.5, 23.1], [-31.5, 35.3], [-2.4, 35.3], [2, 32]], w: 4, oneway: true },
];
/** Rounds in the gardens and in the park that only bicycles make. */
export const CYCLES: Record<string, [number, number][]> = {
  gardens: [[-7.5, 56.3], [12, 56.3], [12, 67.5], [-7.5, 67.5]],
  pond: [[109, 24.8], [118, 23.9], [126.8, 24.9], [130, 30], [127, 36], [118, 36.6], [109, 36.4], [104, 32], [104.2, 28.4]],
};
/** Places to cross on white stripes: x, z, and the way one walks (true: along z). */
/** One that leads over a single lane: `[…, 1]`. */
export const ZEBRAS: [number, number, boolean, 1?][] = [[24.5, 0.6, false], [-17, -26, true], [8.7, -26, true], [-19.7, -48, true], [8.7, -48, true], [-7, -38.4, false], [24.5, -34, false], [-14.6, 23.1, true, 1], [-7.5, 35.3, true, 1], [-25.6, 23.1, true, 1], [68, 0.6, true], [87, 0.6, true], [97, 25.8, false], [97, 8.8, false], [60.4, 9.2, false],
  // from the corner and the passage behind the player's house to the market, and from the front gate to the houses across the street
  [73.7, 17.7, true], [85.2, 17.7, true], [79.8, 38.2, true], [64.4, 38.2, true], [88.9, 38.2, true],
  [70, -14.5, true], [87.6, -14.5, true], [78, -32, true], [60.4, -7, false], [97, -7, false], [60.4, -23.4, false], [97, -23.4, false]];

export interface Street { pts: [number, number][]; w: number }
export const STREETS: Street[] = [
  ...ROADS.map((r) => ({ pts: [CROSSROADS[r.from], ...(r.via ?? []), CROSSROADS[r.to]], w: r.w })),
  // from the two bridges into the town, and where nobody drives
  { pts: [[56.4, 0.6], [60.4, 0.6]], w: 4.2 },
  // past the houses across the player's street: to Market station, and over the rails to the gardens
  { pts: [[88.9, 38.2], [88.9, 49.6]], w: 2.4 },
  { pts: [[62.2, 38.2], [62.2, 50], [63.4, 56.4]], w: 2.4 },
  // the quay, and the promenade above the bay
  { pts: [[111, -6.8], [131.5, -6.8]], w: 8.4 },
  { pts: [[99.6, -12.6], [99.6, -43]], w: 2.6 },
];
/** The round square in the middle of the city. */
export const PLAZA = { x: 77.6, z: 9.2, r: 7.6 };

/** Garden paths: trodden earth and flat stones, like in the old town. */
export const LANES: [number, number][][] = [
  // between the houses across from the player's gate, over the rails to Daisy Green, and along the rails to the platform
  [[79.78, 50], [79.78, 54.4], [79.4, 57.1]],
  [[79.78, 50.5], [84.7, 50.5]],
  // from the old town to the two bridges over the brook
  [[-7.5, 36.6], [-7.5, 38.4]],
  [[9.4, 28.6], [9.2, 32], [9.8, 35.4], [12, 38.6]],
  // Buttercup Row: around the duck pond, and to the streets on all four sides
  [[8.7, -32.4], [5.2, -33.2], [3, -36], [2.9, -40.4], [5, -43], [8.7, -43.5], [12.4, -43], [14.4, -40.6], [14.3, -36], [12.2, -33.2], [8.7, -32.4]],
  [[8.7, -28.4], [8.7, -32.4]], [[8.7, -43.5], [8.7, -45.6]], [[-4.6, -38.4], [2.9, -38.4]], [[14.4, -38.6], [22, -38.4]],
  // Riverside Gardens
  [[-7.5, 50.6], [-1.6, 50.7]],
  [[-7.5, 49.8], [-7.5, 56.3], [-7.5, 67.5], [-7.5, 79]],
  [[12, 51.4], [12, 56.3], [12, 67.5], [12, 79]],
  [[-35, 56.3], [-20, 56.3], [-7.5, 56.3], [12, 56.3], [34, 56.3], [58, 56.3], [78, 57]],
  [[-35, 56.3], [-35.6, 67.5], [-34, 79]],
  [[-35.6, 67.5], [-7.5, 67.5], [12, 67.5], [46, 67.5], [62, 67.5], [74, 66.4], [84, 63]],
  // around the player's farm
  [[-34, 79], [-7.5, 79], [12, 79], [22, 79], [26, 80.6], [27, 84], [27.2, 92], [28.6, 95.6], [32, 97], [74, 97], [78, 95.6], [79.4, 92], [79.6, 82], [83.4, 72]],
  [[46, 56.3], [46, 67.5]],
  // Blossom Park
  [[104.4, 38.5], [109, 36.4]],
  [[97, 26], [103.4, 26], [109, 25.2], [118, 24.6], [126.6, 25.6], [130, 30], [127, 36], [118, 36.6], [109, 36.4], [105, 31.5], [103.4, 26]],
  [[118, 24.6], [118, 25.5]], [[118, 34.5], [118, 36.6], [118, 48.8]],
  [[97, 38.2], [97.2, 43.6], [99.4, 47.2], [103.6, 48.8], [118, 48.8], [130, 48.8]],
  // Maple Hill
  [[78, 57], [84, 58.6], [84, 63], [92, 63.4], [99, 67.2], [104, 68.6]],
  [[104, 68.6], [112, 66.8], [119.4, 60], [118, 48.8]],
  [[84, 63], [83.4, 72], [90, 78], [104, 79], [119, 77], [126.6, 69], [126.6, 65], [119.4, 60]],
  [[104, 68.6], [104, 79]],
];

// ───────────────────────── the railway ─────────────────────────
/** Once around the city; the train runs through these points in this order. */
export const RAIL: [number, number][] = [
  [-30, 52.8], [0, 52.8], [40, 52.8], [80, 52.8], [93, 52.8], [99.2, 49.8], [101, 43], [101, 30], [101, 19], [102.8, 13.6], [108.5, 11.5], [118, 11.5], [126, 11.5], [131.4, 13.8],
  [133.2, 20], [133.2, 40], [133.2, 60], [133.2, 74], [131, 80.6], [124, 83], [104, 83],
  // around the player's farm
  [97, 83.2], [90, 85.2], [85, 89.6], [82, 95], [77, 98.9], [70, 99.8], [36, 99.8], [29, 98.9], [24.6, 95], [22.6, 89.6], [18, 85.2], [11, 83.2],
  [2, 83], [-10, 83], [-32, 83], [-38, 80.6], [-40, 74], [-40, 62], [-37.8, 55.2],
];
/** `x`, `z` and `rot` of the platform; the train stops next to it. */
export interface Station { id: string; name: string; district: DistrictId; x: number; z: number; rot: number; /** where one waits */ at: [number, number] }
export const STATIONS: Station[] = [
  { id: 'river', name: 'Riverside', district: 'garden', x: 2, z: 50.7, rot: 0, at: [2.6, 51] },
  { id: 'market', name: 'Market', district: 'market', x: 88.6, z: 50.7, rot: 0, at: [89.2, 51] },
  { id: 'blossom', name: 'Blossom Park', district: 'blossom', x: 103.1, z: 38.5, rot: -Math.PI / 2, at: [102.8, 38] },
  { id: 'harbour', name: 'Harbour', district: 'harbour', x: 118, z: 9.4, rot: 0, at: [118.6, 9.7] },
  { id: 'maple', name: 'Maple Hill', district: 'maple', x: 104, z: 80.9, rot: 0, at: [104.6, 81.2] },
];
/** Decks where a balloon waits: x, z. The first one is at Market station. */
export const BALLOONS: { name: string; x: number; z: number }[] = [
  { name: 'Market Square', x: 92.6, z: 44 }, { name: 'Old Village', x: 5.8, z: 15.6 }, { name: 'Harbour', x: 126.6, z: -7.6 }, { name: 'Blossom Park', x: 106.6, z: 29.6 }, { name: 'Maple Hill', x: 106.9, z: 72.4 }, { name: 'Riverside Gardens', x: 4.6, z: 71.4 }, { name: 'Buttercup Row', x: 13.2, z: -30.4 },
];

// ───────────────────────── houses ─────────────────────────
/** Room a building takes: half its width, half its depth, and how far its yard reaches back. */
export const SIZE: Record<string, [number, number, number]> = {
  cottage: [2.1, 1.75, 1.2], cottage2: [2.35, 1.95, 1.2], townhouse: [2.25, 1.95, 1.6], tallhouse: [1.8, 1.9, 1.8], bakery: [2.45, 1.8, 1.4], cafe: [2.35, 1.8, 1.4], bookshop: [2.0, 1.85, 1.4], florist: [2.65, 1.6, 1],
  inn: [3.4, 2.05, 0.9], school: [2.85, 1.9, 1.4], fishhall: [2.95, 2.1, 1.2], cityhall: [4.3, 2.2, 1.8], lighthouse: [1.6, 1.6, 0.4], teahouse: [2.75, 2.25, 0.8], observatory: [2.15, 2.15, 0.4], carousel: [2.75, 2.75, 0], greenhouse: [2.4, 1.75, 0.8],
};
/** Those that have always been there: model, x, z, turn, and which of the district's roof and wall colours. */
export const HOUSES: { d: DistrictId; m: string; x: number; z: number; r?: number; roof: number; wall: number }[] = [
  { d: 'market', m: 'cityhall', x: 78, z: -5.6, roof: 1, wall: 0 },
  { d: 'market', m: 'tallhouse', x: 64.8, z: -4.2, roof: 0, wall: 3 }, { d: 'market', m: 'bookshop', x: 90.6, z: -4.2, roof: 4, wall: 0 },
  // behind the town hall: two streets of them
  { d: 'market', m: 'inn', x: 72, z: -19.4, roof: 0, wall: 0 }, { d: 'market', m: 'school', x: 84.3, z: -19.3, roof: 0, wall: 3 },
  { d: 'market', m: 'townhouse', x: 65.3, z: -36.8, roof: 1, wall: 2 }, { d: 'market', m: 'bakery', x: 76, z: -36.7, roof: 3, wall: 0 }, { d: 'market', m: 'townhouse', x: 86.6, z: -36.8, roof: 2, wall: 0 },
  { d: 'harbour', m: 'fishhall', x: 103, z: -6.6, r: 0.06, roof: 0, wall: 1 }, { d: 'harbour', m: 'cottage', x: 112.4, z: 1.6, roof: 1, wall: 0 }, { d: 'harbour', m: 'cottage2', x: 126.4, z: 1.5, roof: 2, wall: 1 },
  { d: 'blossom', m: 'cottage', x: 111.4, z: 43.4, roof: 1, wall: 0 }, { d: 'blossom', m: 'cottage2', x: 128.4, z: 43.3, roof: 0, wall: 1 },
  { d: 'maple', m: 'cottage', x: 90, z: 72.4, roof: 0, wall: 0 }, { d: 'maple', m: 'cottage2', x: 111.4, z: 74, roof: 1, wall: 0 }, { d: 'maple', m: 'cottage', x: 123.4, z: 55, r: -0.1, roof: 2, wall: 1 },
  { d: 'garden', m: 'cottage', x: -23.6, z: 62.6, roof: 0, wall: 0 }, { d: 'garden', m: 'cottage2', x: 1, z: 62.5, roof: 1, wall: 0 }, { d: 'garden', m: 'cottage', x: 26, z: 62.6, roof: 2, wall: 1 }, { d: 'garden', m: 'cottage2', x: 40, z: 62.5, roof: 0, wall: 2 },
  { d: 'garden', m: 'cottage', x: -30, z: 74, roof: 3, wall: 1 }, { d: 'garden', m: 'cottage', x: 19.4, z: 74, roof: 1, wall: 2 }, { d: 'garden', m: 'florist', x: 52, z: 62.4, roof: 0, wall: 0 },
];
/** Plots that wait for the player. A `mark` is meant for one special building. */
export interface Plot { id: string; d: DistrictId; x: number; z: number; mark?: string }
export const PLOTS: Plot[] = [
  { id: 'm1', d: 'market', x: 68.8, z: -4.2 }, { id: 'm2', d: 'market', x: 85, z: -4.2 }, { id: 'm3', d: 'market', x: 78.4, z: -19.2 }, { id: 'm4', d: 'market', x: 65.5, z: -19.2 }, { id: 'm5', d: 'market', x: 90.6, z: -19.2 }, { id: 'm6', d: 'market', x: 70.5, z: -36.7 }, { id: 'm7', d: 'market', x: 81.4, z: -36.7 }, { id: 'm8', d: 'market', x: 91.6, z: -36.7 },
  { id: 'carousel', d: 'market', x: 91.6, z: 6, mark: 'carousel' },
  { id: 'g1', d: 'garden', x: -30.6, z: 62.5 }, { id: 'g2', d: 'garden', x: -16, z: 62.5 }, { id: 'g3', d: 'garden', x: 19, z: 62.5 }, { id: 'g4', d: 'garden', x: 33, z: 62.5 }, { id: 'g5', d: 'garden', x: -22.6, z: 74 }, { id: 'g6', d: 'garden', x: 25.6, z: 74 },
  { id: 'greenhouse', d: 'garden', x: -14.6, z: 74, mark: 'greenhouse' },
  { id: 'h1', d: 'harbour', x: 117.2, z: 1.6 }, { id: 'h2', d: 'harbour', x: 121.8, z: 1.6 }, { id: 'h3', d: 'harbour', x: 131, z: 1.4 },
  { id: 'lighthouse', d: 'harbour', x: 133.4, z: -8.6, mark: 'lighthouse' },
  { id: 'b1', d: 'blossom', x: 106.4, z: 43.4 }, { id: 'b2', d: 'blossom', x: 123.2, z: 43.4 }, { id: 'b3', d: 'blossom', x: 108.6, z: 19.4 }, { id: 'b4', d: 'blossom', x: 127.4, z: 19.4 },
  { id: 'teahouse', d: 'blossom', x: 118, z: 20, mark: 'teahouse' },
  { id: 'a1', d: 'maple', x: 91.6, z: 58.8 }, { id: 'a2', d: 'maple', x: 112, z: 60.4 }, { id: 'a3', d: 'maple', x: 97.2, z: 74 }, { id: 'a4', d: 'maple', x: 118.4, z: 72 },
  { id: 'observatory', d: 'maple', x: 103.6, z: 63.2, mark: 'observatory' },
  { id: 'w1', d: 'meadow', x: -0.6, z: -34.6 }, { id: 'w2', d: 'meadow', x: 18, z: -34.6 }, { id: 'w3', d: 'meadow', x: -26.7, z: -56.6 }, { id: 'w4', d: 'meadow', x: -19.7, z: -56.6 }, { id: 'w5', d: 'meadow', x: 6.5, z: -56.6 }, { id: 'w6', d: 'meadow', x: 12.1, z: -56.6 },
];

/** Boards and names on the map, like PLACES in map.ts. */
export const CITY_PLACES: { name: string; board: [number, number, number]; to: [number, number]; pin: [number, number] }[] = [
  { name: 'Market Square', board: [57.2, 4.7, 0.15], to: [76, 14], pin: [78, 8] },
  { name: 'Riverside Gardens', board: [-4.6, 58.2, -0.1], to: [-7.5, 56.4], pin: [8, 67] },
  { name: 'Harbour', board: [105.4, 8.4, -0.2], to: [109.4, 6.4], pin: [119, -4] },
  { name: 'Blossom Park', board: [105.6, 24.2, 0.15], to: [109, 25.4], pin: [118, 31] },
  { name: 'Maple Hill', board: [81.2, 60.4, 0.2], to: [84, 61], pin: [106, 69] },
];
/** How far left or right of its middle the door of a house is. */
export const DOOR: Record<string, number> = { cottage: -0.85, cottage2: 0.45, townhouse: -0.95, tallhouse: -0.75, bakery: 1.45, cafe: 0, bookshop: -0.95, florist: -1.6, inn: 0, school: 0, fishhall: 0 };
/** The first line of `lines` in front of (x, z), at most `far` metres on; null when there is none. */
export function ahead(lines: [number, number][][], x: number, z: number, far = 9): number | null {
  let best: number | null = null;
  for (const p of lines) for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1];
    if ((ax - x) * (bx - x) > 0 || ax === bx) continue;
    const at = az + ((x - ax) / (bx - ax)) * (bz - az);
    if (at > z && at < z + far && (best === null || at < best)) best = at;
  }
  return best;
}
/** From every door, and from every plot, a way to the street. */
{
  const ways = [...HOUSES.map((h) => ({ x: h.x + (DOOR[h.m] ?? 0), z: h.z + SIZE[h.m][1] + 0.3, paved: h.d === 'market' || h.d === 'harbour' })), ...PLOTS.map((p) => ({ x: p.x, z: p.z + 2, paved: p.d === 'market' || p.d === 'harbour' }))]
    .map((w) => ({ ...w, to: ahead([...(w.paved ? [] : LANES), ...STREETS.map((q) => q.pts)], w.x, w.z) }));
  for (const { x, z, paved, to } of ways) if (to !== null) if (paved) STREETS.push({ pts: [[x, z], [x, to]], w: 1.5 }); else LANES.push([[x, z], [x, to]]);
}

/** Drifts of flowers in the city, like DRIFTS in map.ts. */
export const CITY_DRIFTS: [number, number, number, number, number, number[]][] = [
  // the banks of the river and the brook
  [43.6, 8, 1.6, 6, 110, [5, 0, 3]], [43, 26, 1.8, 7, 120, [1, 0, 5]], [57, 9, 1.2, 6, 80, [2, 0]], [56.6, 25, 1.2, 6, 90, [3, 2, 0]], [55.6, 40, 2, 4, 80, [1, 0, 2]],
  [-24, 38.4, 10, 1.3, 130, [0, 5, 3]], [2, 38.6, 5, 1.2, 80, [2, 0, 1]], [28, 38, 10, 1.4, 130, [1, 0, 2]], [-22, 50.4, 9, 0.9, 110, [2, 0, 3]], [26, 50.6, 9, 0.9, 110, [5, 0, 1]],
  // Market Square
  [71.4, 50.6, 6.6, 0.5, 90, [2, 1, 0]], [64.6, 6.2, 1.4, 2.4, 60, [2, 0, 4]], [70, -26.4, 6, 1.6, 120, [2, 0, 4]], [86, -26.4, 7, 1.6, 130, [3, 0, 5]], [78, -42.4, 15, 1, 150, [1, 0, 2]], [57, -24, 1, 14, 110, [5, 0, 3]],
  // Riverside Gardens
  [-20, 59, 9, 1.2, 130, [2, 0, 4]], [26, 59, 10, 1.2, 140, [0, 3, 2]], [-20, 70, 8, 1.1, 120, [1, 0]], [3, 74, 6, 3, 190, [2, 2, 0, 4]], [-38.6, 66, 1.2, 9, 90, [0, 2]], [51, 62, 3, 3.4, 110, [1, 0, 2]],
  // the player's farm: the meadow before the barn, around the bees and the pond, between the apple trees
  [36, 77.6, 4.6, 2.1, 150, [0, 1]], [45.4, 77.4, 3.4, 2.2, 110, [2, 0, 4]], [50.6, 84.6, 2.6, 1.6, 90, [3, 0, 1]], [32, 86.6, 1.8, 2.6, 80, [0, 5]], [44.8, 86.4, 2.2, 1.6, 80, [2, 0]], [38, 93.4, 5, 0.9, 90, [3, 1]],
  [52.6, 91.6, 3.6, 2, 130, [0, 1, 4]], [62.4, 91.2, 6, 2.2, 150, [0, 2]], [59.6, 83.6, 2, 0.9, 50, [1, 0]], [74.4, 90.8, 1.8, 2, 70, [2, 0, 3]], [46.8, 72, 2.2, 1.4, 60, [1, 0]], [33, 72.6, 2.6, 1.4, 70, [5, 0]],
  // Blossom Park
  [107.4, 22.8, 1.6, 1, 40, [2, 0]], [112, 17, 6, 2, 110, [2, 0, 2]], [125, 17, 5, 2, 100, [0, 2, 3]], [129.6, 35, 1.6, 4, 70, [2, 0]], [122, 39, 7, 1.4, 120, [2, 2, 0]],
  // Maple Hill
  [98, 60, 4, 2.4, 100, [4, 1, 0]], [115, 71, 3, 2, 70, [1, 4]], [128.6, 60, 2.4, 6, 90, [4, 1]], [94, 68, 4, 1.4, 80, [1, 0, 4]], [108, 57, 5, 2.6, 110, [4, 1, 0]],
  // the harbour
  [100, 4.6, 1.6, 3, 40, [5, 0]], [123, 9.6, 1.4, 0.7, 24, [0, 5]], [110, 9.6, 3, 0.7, 34, [0, 1]],
];

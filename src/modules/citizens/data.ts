// What the people of the city do all day, and what they say.
import { PLAZA, RIVER, STATIONS } from '../../core/citymap';
import { GREEN, LOTS } from '../../core/map';
import type { Pose } from '../../core/actors';

/** What somebody can be doing. The four numbers say how much they feel like it in the morning, at noon, in the afternoon and in the evening. */
export type Doing = 'shop' | 'water' | 'wait' | 'cafe' | 'bench' | 'chat' | 'fish' | 'play' | 'stroll' | 'home';
export const DAY: Record<Doing, [number, number, number, number]> = {
  shop: [3, 1.2, 2, 1], water: [3, 0.8, 0.6, 1], wait: [2, 1, 1.6, 1.6], cafe: [1, 4, 2.4, 2], bench: [1, 2, 2, 3.4], chat: [1.6, 2, 3, 2.4], fish: [2, 1, 2, 1.4], play: [2, 2, 5, 2], stroll: [1.6, 1.4, 1.6, 1.6], home: [0.1, 0.5, 0.2, 1.4],
};
/** Children play, sit and run about; the rest is for grown-ups. */
export const CHILDISH: Doing[] = ['play', 'bench', 'stroll', 'home'];

export interface Spot { doing: Doing; x: number; z: number; heading: number; /** how long it takes, in seconds */ time: [number, number]; pose?: Pose; tool?: string; /** a seat: its height, and where one stands up from it */ seat?: number; from?: [number, number]; /** run around it, so many metres away */ run?: number }

const chats: [number, number][] = [[72.4, 6.6], [83, 13.2], [74.8, 4.2], [63.2, 15], [90.1, 30.4], [80.9, 24.6], [93.9, 9.4], [94, 38.6], [72.6, 43.8], [109.6, -7.4], [124.2, -8.2], [110.6, 8.9], [109, 25.4], [120.6, 36.6], [118, 48.2], [92.4, 63.6], [104, 74.6], [119.2, 62], [-7.5, 61], [12, 61.4], [-22, 56.4], [30, 67.4], [46, 73], [-20, 79]];
const lawns: [number, number, number][] = [[91.4, 38.4, 1.7], [68, 23, 1.7], [8.2, 73, 1.9], [-1, 59, 1.6], [113, 41, 1.8], [98.6, 62.4, 1.7], [28, 58.8, 1.5], [122, 16.6, 1.6], [117.6, 7.4, 1.2]];
/** Two who talk to each other, `a`: the way from the one to the other. */
const pair = (x: number, z: number, a: number): Spot[] => [0, Math.PI].map((o) => ({ doing: 'chat', x: x + Math.sin(a + o) * 0.55, z: z + Math.cos(a + o) * 0.55, heading: a + o + Math.PI, time: [14, 30] }));
/** Daisy Green, before the player's gate: over the fence, around the fountain, at the little train; and everybody looks after their own garden. */
const HERE: Spot[] = [
  ...pair(-20.2, 21.8, Math.PI / 2), ...pair(-7.6, 21.8, Math.PI / 2), ...pair(-29.6, 21.8, Math.PI / 2), ...pair(GREEN.x + 1.75, GREEN.z + 0.2, 0.3), ...pair(GREEN.x - 1.8, GREEN.z + 0.3, -0.2), ...pair(-22, 34.05, Math.PI / 2), ...pair(-4.6, 24.4, Math.PI / 2),
  ...[-12.2, -10.2].map((x): Spot => ({ doing: 'wait', x, z: 27.35, heading: Math.PI, time: [10, 22] })),
  ...[[-1.8, 29.2, 1.6], [-19.3, 30.2, 1]].flatMap(([x, z, r]): Spot[] => [0, 1, 2].map((k) => ({ doing: 'play', x: x + Math.sin(k * 2.1) * r, z: z + Math.cos(k * 2.1) * r, heading: 0, time: [12, 24], run: r }))),
  ...LOTS.filter((l) => l.back !== undefined && !l.mine).flatMap((l): Spot[] => [-1, 1].map((k) => ({ doing: 'water', x: l.x + k * 0.5, z: l.front - 3.7 + k * 1.2, heading: (k * Math.PI) / 2, time: [10, 20], pose: 'water', tool: 'can' }))),
];
/** Buttercup Row: on the pavements, around the duck pond and among the tulips. */
const ROW: Spot[] = [
  ...pair(-12.6, -23.3, Math.PI / 2), ...pair(-22.4, -28, Math.PI / 2), ...pair(3.2, -28, Math.PI / 2), ...pair(-30.8, -45.9, Math.PI / 2), ...pair(1.6, -50, Math.PI / 2), ...pair(15.4, -45.9, Math.PI / 2), ...pair(13.6, -34.2, 0.6), ...pair(30.6, -28.6, 0.4),
  ...[[4, -38.4, Math.PI / 2], [13.4, -39.4, -Math.PI / 2], [9.4, -34.6, 0]].map(([x, z, heading]): Spot => ({ doing: 'fish', x, z, heading, time: [20, 44] })),
  ...[33, 36.2, 40].map((x, i): Spot => ({ doing: 'water', x, z: -21.6 - i * 3.6, heading: Math.PI, time: [10, 22], pose: 'water', tool: 'can' })),
  ...[[13.6, -43.8, 1.1], [-2.4, -39.8, 1], [36, -16.6, 1.5]].flatMap(([x, z, r]): Spot[] => [0, 1, 2].map((k) => ({ doing: 'play', x: x + Math.sin(k * 2.1) * r, z: z + Math.cos(k * 2.1) * r, heading: 0, time: [12, 24], run: r }))),
];
export const SPOTS: Spot[] = [
  ...HERE, ...ROW,
  ...chats.flatMap(([x, z], i) => pair(x, z, i * 1.3)),
  ...lawns.flatMap(([x, z, r]): Spot[] => [0, 1, 2].map((k) => ({ doing: 'play', x: x + Math.sin(k * 2.1) * r, z: z + Math.cos(k * 2.1) * r, heading: 0, time: [12, 24], run: r }))),
  ...[112, 116.8, 123.6, 126.4, 131.4].map((x): Spot => ({ doing: 'fish', x, z: -10.35, heading: Math.PI, time: [30, 60], pose: 'fish', tool: 'rod' })),
  ...[9, 27, 36].map((z): Spot => ({ doing: 'fish', x: RIVER.x(z) + RIVER.half + 1.1, z, heading: -Math.PI / 2, time: [30, 60], pose: 'fish', tool: 'rod' })),
  ...STATIONS.flatMap((s): Spot[] => [-1.6, 1.9].map((o) => ({ doing: 'wait', x: s.x + (s.rot ? (s.at[0] - s.x) * 1.2 : o), z: s.z + (s.rot ? o : (s.at[1] - s.z) * 1.6), heading: s.rot, time: [12, 26] }))),
  // whoever waters the flower beds on the square
  ...[0, 2, 4, 6].map((i): Spot => { const a = (i + 0.5) * (Math.PI / 4); return { doing: 'water', x: PLAZA.x + Math.sin(a) * (PLAZA.r - 0.5), z: PLAZA.z + Math.cos(a) * (PLAZA.r - 0.5), heading: a + Math.PI, time: [8, 16], pose: 'water', tool: 'can' }; }),
];

/** Over their heads as the player comes by. */
export const HELLOS = ['Hello!', 'Lovely day!', 'Oh, hi!', 'Good to see you!', 'Hi there!', 'Nice hat!', 'Hello, you!', 'What a day!'];
export const TALK: Record<'any' | DistrictKey | 'child', string[]> = {
  any: [
    'Is it you who sells those carrots? My whole street talks about them.', 'I have lived here for years, and I still take the long way home.', 'When the train whistles, my kettle whistles back.', 'I counted the windows on the town hall once. I got a different number each time.',
    'Nobody hurries here. We tried it once, it did not suit us.', 'If you see a purple button somewhere, it is mine. Or it was.', 'They say that a new house brings luck to the ones on both sides.', 'I am on my way to the café. I have been on my way since breakfast.', 'My neighbour hums while he waters the flowers. The flowers like it more than I do.',
  ],
  green: [
    'Hello, neighbour! Same fence, same gate, and still everybody knows which house is yours.', 'The little train passed me eleven times this morning. I waved eleven times.', 'Your grandpa built the gate with the roses. We all liked it so much that we wanted one, too.',
    'Lean over the fence whenever you need sugar. Or company.', 'My carrots are taller than yours. I only say that because they are not.', 'I sit at the fountain with my tea. When the train whistles, I take a sip.',
  ],
  meadow: [
    'We are the newest street in town. The paint on my gate is still a little sticky.', 'I counted the ducks this morning. Then they moved, and I had to begin again.', 'Follow the tulips until you hear the mill. That is where I go when I want to think.',
    'You can hardly hear the sea from here. My cat is very pleased about that. So am I.', 'There is still a plot or two on our row. Tell somebody nice.',
  ],
  market: ['Meet you at the fountain? Everybody says that, and then nobody finds each other.', 'The bread van comes by at eight. Or at ten. It smells the same.', 'I toss a coin into the fountain every week. I am saving up for a second wish.', 'Smell that? The bakery has the window open.'],
  garden: ['I painted my fence white. Now the grass looks greener.', 'We swap seeds over the hedge here. Come by with some!', 'The brook sounds different in every season.', 'My roses are taller than I am. I am very proud, and a little afraid.'],
  harbour: ['The one with the red sail always wins. It does not know that it is a race.', 'You get used to the smell of fish. Then you begin to like it.', 'Three knots a day, that is how I learned them all.', 'On a clear day you can see Grandpa\'s street from here. On other days you can imagine it.'],
  blossom: ['Every petal falls at its own pace. I find that very restful.', 'The swans are called Left and Right. They keep changing places.', 'Walk over the red bridge three times and you forget what you were cross about.', 'I came for the blossoms once. That was eleven years ago.'],
  maple: ['On this hill it is always October. We do not ask why.', 'I rake the leaves into a pile, then somebody jumps into it. Usually me.', 'At night the stars come so close up here that you want to offer them tea.', 'Good boots, warm scarf, hot cider. That is the whole secret.'],
  child: ['Tag! You are it!', 'I can hold my breath from here to the lamp post.', 'Do you know what is under the bridge? Me, yesterday!', 'The train waved at me. The TRAIN!', 'When I grow up I want to be a duck.', 'I have a stone. Do you want to see my stone?'],
};
type DistrictKey = 'green' | 'meadow' | 'market' | 'garden' | 'harbour' | 'blossom' | 'maple';

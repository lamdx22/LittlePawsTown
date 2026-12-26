// What the people of the city do all day, and what they say.
import { RIVER, STATIONS } from '../../core/citymap';
import { SQUARE_BEDS } from '../../core/hub';
import { GREEN, HOME_LOT, LOTS, OLD_GREEN, facing } from '../../core/map';
import type { Pose } from '../../core/actors';
import type { Seat } from '../../core/city';
import type { Resident } from '../../town/residents';

/** What somebody can be doing. The four numbers say how much they feel like it in the morning, at noon, in the afternoon and in the evening. */
export type Doing = 'shop' | 'water' | 'wait' | 'cafe' | 'bench' | 'chat' | 'fish' | 'play' | 'stroll' | 'home';
export const DAY: Record<Doing, [number, number, number, number]> = {
  shop: [3, 1.2, 2, 1], water: [3, 0.8, 0.6, 1], wait: [2, 1, 1.6, 1.6], cafe: [1, 4, 2.4, 2], bench: [1, 2, 2, 3.4], chat: [1.6, 2, 3, 2.4], fish: [2, 1, 2, 1.4], play: [2, 2, 5, 2], stroll: [1.6, 1.4, 1.6, 1.6], home: [0.1, 0.5, 0.2, 1.4],
};
/** Children play, sit and run about; the rest is for grown-ups. */
export const CHILDISH: Doing[] = ['play', 'bench', 'stroll', 'home'];

export interface Spot { doing: Doing; x: number; z: number; heading: number; /** how long it takes, in seconds */ time: [number, number]; pose?: Pose; tool?: string; /** a seat: its height, and where one stands up from it */ seat?: number; from?: [number, number]; /** which one it is, as the ten neighbours sit there, too */ on?: Seat; /** run around it, so many metres away */ run?: number }

const chats: [number, number][] = [[73.4, 9.6], [81.4, 11.6], [77.6, 15.4], [90.6, 10.1], [64.4, 15.6], [70.6, 19.8], [89.4, 19.8], [80.6, -1.4], [68.4, -11.4], [82, -16.6], [73.6, -34], [89, -29.9], [99.6, -21.2], [78, -26.4], [109.6, -7.4], [124.2, -8.2], [110.6, 8.9], [109, 25.4], [120.6, 36.6], [118, 48.2], [92.4, 63.6], [104, 74.6], [119.2, 62], [-7.5, 61], [12, 61.4], [-22, 56.4], [30, 67.4], [46, 65.4], [-20, 79]];
const lawns: [number, number, number][] = [[68.6, -26, 1.6], [88, -26.4, 1.6], [8.2, 73, 1.9], [-1, 59, 1.6], [113, 41, 1.8], [98.6, 62.4, 1.7], [28, 58.8, 1.5], [122, 16.6, 1.6], [117.6, 7.4, 1.2]];
/** Two who talk to each other, `a`: the way from the one to the other. */
const pair = (x: number, z: number, a: number): Spot[] => [0, Math.PI].map((o) => ({ doing: 'chat', x: x + Math.sin(a + o) * 0.55, z: z + Math.cos(a + o) * 0.55, heading: a + o + Math.PI, time: [14, 30] }));
const ring = (x: number, z: number, r: number): Spot[] => [0, 1, 2].map((k) => ({ doing: 'play', x: x + Math.sin(k * 2.1) * r, z: z + Math.cos(k * 2.1) * r, heading: 0, time: [12, 24], run: r }));
/** The pavement before the player's fence, and the one across the street. */
const GATE = HOME_LOT.front + 0.55, ACROSS = 40.25;
/** The player's street, the lane behind it and Daisy Green: over the fence, around the fountain, at the little train; and wherever there are gardens, somebody waters them. */
const HERE: Spot[] = [
  ...[-5.4, 3.2, -11.6, 11].flatMap((x) => pair(HOME_LOT.x + x, GATE, Math.PI / 2)), ...[67.6, 75.3, 84.4].flatMap((x) => pair(x + 1.6, ACROSS, Math.PI / 2)), ...pair(74.4, 22.6, 0.3), ...[69.4, 81.2, 92.2].flatMap((x) => pair(x, 26.5, Math.PI / 2)), ...pair(GREEN.x + 1.75, GREEN.z + 0.2, 0.3), ...pair(GREEN.x - 1.8, GREEN.z + 0.3, -0.2), ...pair(GREEN.x - 7, GREEN.z - 4.7, Math.PI / 2), ...pair(GREEN.x + 6.6, GREEN.z - 4.6, Math.PI / 2),
  ...[2.4, 4.4].map((x): Spot => ({ doing: 'wait', x: GREEN.x + x, z: GREEN.z - 1.85, heading: Math.PI, time: [10, 22] })),
  ...ring(GREEN.x - 4.7, GREEN.z + 1, 1),
  // the beds left and right of the path; where there are none, the tulips along the fence, if the garden is big enough to stand there
  ...LOTS.filter((l) => l.back !== undefined && !l.mine && facing(l) > 0 && l.front - l.z > 4).flatMap((l): Spot[] => [-1, 1].map((k) => ({ doing: 'water', x: l.x + k * (l.grows ? 0.5 : 1.7), z: l.front - (l.grows ? 3.7 - k * 1.2 : 1.35), heading: l.grows ? (k * Math.PI) / 2 : 0, time: [10, 20], pose: 'water', tool: 'can' }))),
];
/** The old village: on its square, at the stalls, around the pond and on Willow Green. */
const OLD: Spot[] = [
  ...([[-6.6, 1, 0.4], [1.2, -1.2, 1.2], [-1.2, -4.4, 0.2], [9.8, 0.6, 1.5], [15.8, 0.8, 1.7], [-20, 1.1, 1.5], [3, 6.6, 0.5], [-20.2, 21.8, 1.57], [-7.6, 21.8, 1.57], [OLD_GREEN.x + 1.8, OLD_GREEN.z + 0.2, 0.3], [OLD_GREEN.x - 1.8, OLD_GREEN.z + 0.3, -0.2], [33, 0.6, 0.6]] as const).flatMap(([x, z, a]) => pair(x, z, a)),
  ...([[3.1, -2.7, 2.72], [4.3, -0.4, 2.14], [-9.2, -5, Math.PI], [9, -5, Math.PI]] as const).map(([x, z, heading]): Spot => ({ doing: 'shop', x, z, heading, time: [6, 14] })),
  ...([[9.4, 3.2, 0.9], [17.4, 2.6, -0.2], [20.6, 14.6, 0.7]] as const).map(([x, z, heading]): Spot => ({ doing: 'fish', x, z, heading, time: [20, 44] })),
  ...ring(-19.3, 30, 1), ...ring(-1.8, 29.2, 1.6), ...ring(-12.4, -3.6, 1.1),
];
/** Buttercup Row: on the pavements, around the duck pond and among the tulips. */
const ROW: Spot[] = [
  ...pair(-12.6, -23.3, Math.PI / 2), ...pair(-22.4, -28, Math.PI / 2), ...pair(3.2, -28, Math.PI / 2), ...pair(-30.8, -45.9, Math.PI / 2), ...pair(1.6, -50, Math.PI / 2), ...pair(15.4, -45.9, Math.PI / 2), ...pair(13.6, -34.2, 0.6), ...pair(30.6, -28.6, 0.4),
  ...[[4, -38.4, Math.PI / 2], [13.4, -39.4, -Math.PI / 2], [9.4, -34.6, 0]].map(([x, z, heading]): Spot => ({ doing: 'fish', x, z, heading, time: [20, 44] })),
  ...[33, 36.2, 40].map((x, i): Spot => ({ doing: 'water', x, z: -21.6 - i * 3.6, heading: Math.PI, time: [10, 22], pose: 'water', tool: 'can' })),
  ...[[13.6, -43.8, 1.1], [-2.4, -39.8, 1], [36, -16.6, 1.5]].flatMap(([x, z, r]) => ring(x, z, r)),
];
export const SPOTS: Spot[] = [
  ...HERE, ...OLD, ...ROW,
  ...chats.flatMap(([x, z], i) => pair(x, z, i * 1.3)),
  ...lawns.flatMap((q) => ring(...q)),
  ...[112, 116.8, 123.6, 126.4, 131.4].map((x): Spot => ({ doing: 'fish', x, z: -10.35, heading: Math.PI, time: [30, 60], pose: 'fish', tool: 'rod' })),
  ...[9, 27, 36].map((z): Spot => ({ doing: 'fish', x: RIVER.x(z) + RIVER.half + 1.1, z, heading: -Math.PI / 2, time: [30, 60], pose: 'fish', tool: 'rod' })),
  ...STATIONS.flatMap((s): Spot[] => [-1.6, 1.9].map((o) => ({ doing: 'wait', x: s.x + (s.rot ? (s.at[0] - s.x) * 1.2 : o), z: s.z + (s.rot ? o : (s.at[1] - s.z) * 1.6), heading: s.rot, time: [12, 26] }))),
  // whoever waters the flower beds on the square
  ...SQUARE_BEDS.map(([x, z, r]): Spot => ({ doing: 'water', x: x + Math.sin(r), z: z + Math.cos(r), heading: r + Math.PI, time: [8, 16], pose: 'water', tool: 'can' })),
];

/** Over their heads as the player comes by. */
export const HELLOS = ['Hello!', 'Lovely day!', 'Oh, hi!', 'Good to see you!', 'Hi there!', 'Nice hat!', 'Hello, you!', 'What a day!'];
export const TALK: Record<'any' | Resident['district'] | 'child', string[]> = {
  any: [
    'Is it you who sells those carrots? My whole street talks about them.', 'I have lived here for years, and I still take the long way home.', 'When the train whistles, my kettle whistles back.', 'I counted the windows on the town hall once. I got a different number each time.',
    'Nobody hurries here. We tried it once, it did not suit us.', 'If you see a purple button somewhere, it is mine. Or it was.', 'They say that a new house brings luck to the ones on both sides.', 'I am on my way to the café. I have been on my way since breakfast.', 'My neighbour hums while he waters the flowers. The flowers like it more than I do.',
  ],
  green: [
    'Hello, neighbour! Seven gates with roses in our streets, and yours is the first one to smell of carrots.', 'The little train passed me eleven times this morning. I waved eleven times.', 'Your grandpa built the gate with the roses. The whole street slows down when it is in bloom.',
    'I live just over the fence. In the morning I can smell the bread and your strawberries.', 'The passage beside your fence is the shortest way to the square. We call it Carrot Lane.', 'I sit on my bench with my tea. When the train whistles, I take a sip.',
  ],
  old: [
    'Once this was the whole town: a few houses, a pond and a clock. And look over the bridge now!', 'Here it is quiet enough to hear the clock think. It thinks slowly, and four minutes late.', 'The fish in our pond are as polite as ever. That is why everybody comes back here.',
    'Your grandpa stood right there on the dock, every Sunday. He never caught the big gold one.', 'I go over the bridge for carrots, and I come home for the silence.',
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

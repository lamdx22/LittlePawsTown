// What each of the ten neighbours does all day. A new habit is one entry here: when, where, with what, and what they say about it.
import type { Pose } from '../../core/actors';
import { HOUSES, PLAZA, RIVER, SIZE } from '../../core/citymap';
import { HUB, POT, SQUARE_BEDS, STORE_STEP, by } from '../../core/hub';
import { GREEN } from '../../core/map';
import type { NpcId } from '../../town/people';

/** x, z, and which way they look. */
export type Where = [number, number, number];
export interface Habit {
  /** how much they feel like it in the morning, at noon, in the afternoon and in the evening */
  hours: [number, number, number, number];
  /** one of these places; a free seat of this kind near the market; or the next door that gets a letter */
  where: Where[] | 'bench' | 'terrace' | 'doors';
  /** how long, in seconds */
  time: [number, number];
  pose?: Pose; tool?: string; every?: number;
  /** what they bring along (index.ts sets it up) */
  brings?: 'easel' | 'basket';
  says: string[];
}

/** Somewhere at the edge of something round, looking at the middle of it: `a` is the way from there to here. */
const around = (x: number, z: number, r: number, a: number): Where => [x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI];
const hall = HOUSES.find((h) => h.m === 'cityhall')!;
const STEPS = hall.z + SIZE.cityhall[1] + 1.92;

/** Rusty's workbench on the little square behind the player's house: he stands behind it, and looks over it. */
export const WORKBENCH = { x: 72.7, z: 23.2, r: 0 };
/** Where Dilly's easel can stand: her place, and she looks at what she paints. */
const VIEWS: Where[] = [around(PLAZA.x, PLAZA.z, 4.95, 0.81), around(GREEN.x, GREEN.z, 2.5, 0.35), [81, 24.5, Math.PI - 0.5]];

export const HABITS: Record<NpcId, Habit[]> = {
  bear: [
    { hours: [4, 1.5, 2, 3], where: [[STORE_STEP[0] + 0.15, STORE_STEP[1] + 0.1, 0.35], [STORE_STEP[0] - 0.5, STORE_STEP[1] + 0.25, -0.3]], time: [24, 44], pose: 'sweep', tool: 'broom',
      says: ['Sweep, sweep. The leaves and I have an agreement: they fall, I sweep.', 'A clean step sells more seeds. My grandfather said so, and he sold a lot of seeds.', 'Mind the pile, please. I am rather proud of it.'] },
  ],
  pig: [
    { hours: [3, 5, 3, 3], where: [[POT[0] + 0.05, POT[1] - 0.94, 0]], time: [26, 46], pose: 'stir',
      says: ['Around and around. The soup must not notice that we are waiting for it.', 'A pinch more salt, or a pinch less? The ladle knows, but it never tells.', 'Come closer, smell this! And now tell me it is not Sunday.'] },
  ],
  bunny: [
    { hours: [5, 1.5, 2, 3], where: [...SQUARE_BEDS.map(([x, z, r]): Where => [x - Math.sin(r) * 1.08, z - Math.cos(r) * 1.08, r]), [78.6, 23, Math.PI], [71.2, 23, Math.PI], [74.8, 24.4, 0]], time: [14, 26], pose: 'water', tool: 'can', every: 1.7,
      says: ['These ones like a story with their water. Today it is the one about the snail.', 'Slowly, slowly. Flowers do not gulp.', 'Every bed on the square is mine to water. Do not tell the others, but this one is my favourite.'] },
    { hours: [1.5, 3, 3, 1], where: [[...by(HUB.flowercart, -0.3, 1.35), HUB.flowercart.r + Math.PI]], time: [16, 28], pose: 'gaze',
      says: ['Tulips left, roses right. Or the other way round? I will look at it once more.', 'One bunch is missing. No, wait, I am holding it. No, I am not.'] },
  ],
  fox: [
    { hours: [4, 1.5, 4, 1], where: [[WORKBENCH.x + 0.36, WORKBENCH.z - 0.66, 0]], time: [30, 55], pose: 'hammer', tool: 'hammer',
      says: ['This chair is for someone very small. They asked for four legs. I said I would see what I can do.', 'Measure twice, hammer once. Then hammer again, because it is fun.', 'If you hear a tock without a tick, that is me. The tick is up on the tower.'] },
    { hours: [1, 1.5, 1, 1.5], where: [[HUB.notice.x + 0.1, HUB.notice.z + 1.35, Math.PI]], time: [10, 18], pose: 'gaze',
      says: ['This board hangs a little to the left. So do I. We leave it like that.', 'I built this roof. It has kept every notice dry, even the boring ones.'] },
  ],
  mouse: [
    { hours: [3, 1, 2, 2], where: [[hall.x - 1.5, STEPS, 0.3], [hall.x + 1.4, STEPS, -0.3]], time: [22, 38], pose: 'sweep', tool: 'broom',
      says: ['Eleven steps up to the town hall. I sweep them from the top, or else it never ends.', 'The mayor drops crumbs. I say nothing, and I sweep around the important ones.'] },
    { hours: [2, 3, 2, 2], where: [[79.1, 3.1, Math.PI], around(PLAZA.x, PLAZA.z, 4.6, -0.75)], time: [12, 22], pose: 'gaze',
      says: ['Shh! It is about to strike. Now! No. Now! … Any moment.', 'The clock up there is four minutes ahead of mine in the old town. We write each other letters about it.'] },
  ],
  dog: [
    { hours: [4, 2, 3, 2], where: [[RIVER.x(12.6) + RIVER.half + 1.1, 12.6, -Math.PI / 2], [RIVER.x(5.4) + RIVER.half + 1.1, 5.4, -Math.PI / 2]], time: [40, 70], pose: 'fish', tool: 'rod', every: 13,
      says: ['Shh. There is one down there who is thinking about it.', 'I have not caught anything today. It has been a very good morning.', 'The trick is not to want the fish too loudly.'] },
  ],
  sheep: [
    { hours: [3, 3, 4, 4], where: 'bench', time: [34, 60], pose: 'knit', tool: 'knitting', brings: 'basket',
      says: ['Knit one, purl one, look at who is coming by. That is the whole pattern.', 'It was going to be a pair of mittens. Now it is a scarf, and it has not finished growing.', 'Red, cream, green, cream, yellow. The yellow one is for you, if I ever get there.'] },
  ],
  frog: [
    { hours: [4, 2, 3, 2], where: [around(PLAZA.x, PLAZA.z, 3.46, 0.6), around(PLAZA.x, PLAZA.z, 3.46, -0.62), around(PLAZA.x, PLAZA.z, 3.46, 1.75), around(GREEN.x, GREEN.z, 1.62, 0.1)], time: [22, 40], pose: 'skim', tool: 'landingnet',
      says: ['I fish out the leaves. The coins stay in, those are wishes.', 'A lily moved here all by itself last night. I gave it a name, and a little more room.', 'Is it raining? No, that is the fountain. I always hope for a moment.'] },
    { hours: [0.8, 1, 1, 1], where: [[86.6, 6.4, 0.4], [68, 24.6, 0.3]], time: [10, 18], pose: 'gaze',
      says: ['That cloud looks promising. I have had my coat on since Tuesday.'] },
  ],
  raccoon: [
    { hours: [8, 5, 5, 2], where: 'doors', time: [2.4, 3], pose: 'post', tool: 'letter',
      says: ['Letters, letters! This one smells of the sea, and this one of cheese.', 'I still have the whole street to do. I love having the whole street to do.', 'Nothing for you in this bag. But look how nicely I am carrying it.'] },
  ],
  duck: [
    { hours: [4, 2, 4, 3], where: VIEWS, time: [36, 62], pose: 'paint', tool: 'brush', brings: 'easel',
      says: ['Stand there. No, there. Now you are in the picture, very small, next to the tree.', 'Water is hard. It will not hold still, not even when I ask it nicely.', 'I have three blues, and this sky needs four.'] },
  ],
};

/** A rest, for everybody who does not keep shop: mostly in the evening. */
export const RESTS: Habit[] = [
  { hours: [0.3, 1, 0.8, 2.2], where: 'bench', time: [18, 36],
    says: ['I am only sitting here until I remember where I was going.', 'This bench has the best view in town. The one over there says the same about itself.', 'Sit down for a while! The day will not run away. It never does.'] },
  { hours: [0.2, 1.8, 0.8, 2.4], where: 'terrace', time: [20, 40],
    says: ['This is my second cup. The first one was lonely.', 'I ordered a slice of cake and two forks. You never know who comes by.', 'They put a little biscuit next to the cup. That is why I come. For the biscuit.'] },
];
/** How much they feel like nothing at all: a stroll. */
export const STROLL = 1.3;

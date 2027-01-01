// What is told around the fire, and how a marshmallow turns out.
import type { NpcId } from '../../town/people';

/** Short enough to read over somebody's head. */
export const TALES: Partial<Record<NpcId, string[]>> = {
  dog: ['I once ferried a piano. It hummed all the way.', 'Fire and water. I like a bank between them.'],
  fox: ['I only brought the crooked logs. The straight ones become chairs.', 'One more, then I go home. I said that an hour ago.'],
  mouse: ['From the tower this looks like a star that fell over.', 'At nine the gears go quiet. I think they listen.'],
  bunny: ['Daisies close at night. I always tell them good night.', 'Somebody put a marshmallow in my pocket. It was me.'],
  sheep: ['I do not sit too close. Wool, you know.', 'Count me if you cannot sleep. I do not mind.'],
  frog: ['The pond sings second voice tonight. Listen.', 'My coat is dry for once. It feels strange.'],
  raccoon: ['Night is the best time for letters. Nobody barks.', 'I read a postcard by moonlight once. Only the stamp.'],
  duck: ['How does one paint an orange that moves?', 'I used up all my black on the sky.'],
};
/** From this much heat on it is like that; `gold` is what one wants. */
export const DONE: { from: number; say: string; gold?: true }[] = [
  { from: 0, say: 'Still cold inside' },
  { from: 0.3, say: 'Soft and warm' },
  { from: 0.56, say: 'Golden! Just right', gold: true },
  { from: 0.8, say: 'Crisp outside, runny inside' },
  { from: 1, say: 'Charcoal. Bruno likes them that way' },
];
/** Its colour along the way. */
export const TAN: [number, string][] = [[0, '#fffaf0'], [0.3, '#fff0cf'], [0.56, '#f0bd68'], [0.8, '#c9853f'], [1, '#5a3a2a'], [1.15, '#2e2422']];
/** Seconds until it is golden in the middle of the flame, more or less. The first golden ones of an evening are worth something. */
export const SLOW = 8.5, PAID = 3, PRIZE = 2;

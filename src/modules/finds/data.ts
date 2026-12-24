// Twelve keepsakes in three sets. One of every set lies somewhere in the valley each day.
import type { BonusKey } from '../../core/bonus';

export interface Set { id: string; name: string; /** the whole set does this for good */ perk: string; changes: [BonusKey, (v: number) => number]; things: [id: string, name: string, story: string][]; /** where they turn up: x, z */ spots: [number, number][] }
export const SETS: Set[] = [
  {
    id: 'shore', name: 'From the shore', perk: 'Fish bite sooner', changes: ['biteWait', (v) => v * 0.85],
    things: [
      ['shell', 'Fan shell', 'Hold it to your ear. That is your Grandpa\'s street.'],
      ['starfish', 'Starfish', 'Puddle says it is only resting.'],
      ['seaglass', 'Sea glass', 'It was a bottle once. The sea took its time.'],
      ['bottle', 'Letter in a bottle', '"Dear finder, the soup was good." No name.'],
    ],
    spots: [[16.4, 20.6], [17, 23.4], [15.6, 27], [22.4, 18.4], [29.4, 17.8], [19.4, 32.4], [27.6, 34], [10.4, 3], [18.4, 1.6], [18.2, 13.2], [36.8, 18.6], [4, -34.4], [13.6, -41.6]],
  },
  {
    id: 'woods', name: 'From the woods', perk: 'Crops grow a tenth faster', changes: ['growth', (v) => v * 1.1],
    things: [
      ['acorn', 'Lucky acorn', 'Rusty plants one for every chair he builds.'],
      ['feather', 'Blue feather', 'Dilly looked away and whistled. It is not hers.'],
      ['pinecone', 'Pine cone', 'Open for sun, shut for rain. Better than Pip\'s barometer.'],
      ['clover', 'Four-leaf clover', 'The sheep Clover says that she has known it since it had three.'],
    ],
    spots: [[-31, 0.9], [-35.6, 1.8], [-36.4, -7.4], [-28.8, 3.9], [-33, 2.8], [-24, 2.6], [30.6, 2.6], [33, 1.4], [28.6, -4.4], [35.2, -2.4], [32.4, 9.4], [-22.4, 3.8], [-4, -19.6], [32.6, -14.6], [35, -44]],
  },
  {
    id: 'pockets', name: 'Out of Grandpa\'s pockets', perk: 'A tenth more customers', changes: ['customers', (v) => v * 1.1],
    things: [
      ['key', 'Little brass key', 'It fits nothing in the house. We tried everything, twice.'],
      ['button', 'Purple button', 'From the coat he wore on the ferry.'],
      ['bell', 'Counter bell', 'It used to stand on the left side. The side that wobbles.'],
      ['compass', 'Pocket compass', 'It does not point north. It points to the kitchen.'],
    ],
    spots: [[-18.9, 28.3], [-26.4, 30.4], [-11.9, 30.9], [-21.2, 30.6], [-10.8, 29.6], [0.2, 28.8], [-3.4, 31.4], [4.6, 31.6], [3.4, 19.8], [-1.4, 26.6], [-17, 30.8], [-25, -21], [12.2, -44.6]],
  },
];
/** One you have already: Jasper gives you so much for it. A whole set: so much, once. */
export const SPARE = 10;
export const SET_PRIZE = 100;

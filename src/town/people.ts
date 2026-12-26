// Who lives here. A new neighbour is one entry in this table, named like their model (`<id>_head`, `<id>_body`, …).
import { names } from '../core/words';
import { HUB, KITCHEN_STEP, STORE_STEP, STROLLS } from '../core/hub';
import type { ItemId } from './items';

export interface Npc {
  name: string;
  job: string;
  likes: ItemId[];
  /** where they stand at first: x, z */
  start?: [number, number];
  /** x, z and heading of someone who keeps shop instead of strolling */
  home?: [number, number, number];
  size?: number;
  lines: string[];
}
const TABLE = {
  bear: {
    name: 'Bruno', job: 'keeps the general store', likes: ['jam', 'koi', 'honey'], home: [...STORE_STEP, HUB.store.r + 0.1], size: 1.12,
    lines: ['Seeds, sugar, tools. If I don\'t have it, you don\'t need it.', 'I sweep the step every morning. The leaves come back every night.', 'My grandfather painted that sign. The paw is his.'],
  },
  pig: {
    name: 'Truffle', job: 'runs the kitchen', likes: ['wheat', 'pumpkin', 'cake', 'egg'], home: [...KITCHEN_STEP, HUB.kitchen.r - 0.1],
    lines: ['Stir slowly. The pot tells you when.', 'Two berries, one spoon of sugar. That is all jam ever was.', 'Use my stove whenever you like, just wipe it after.'],
  },
  bunny: {
    name: 'Mochi', job: 'the florist', likes: ['strawberry', 'cake', 'carrot'], start: STROLLS[0],
    lines: ['The clock tower runs four minutes late. We all agreed to keep it.', 'I left a daisy by your gate. Did you see it?', 'It smells like rain on the wheat today.'],
  },
  fox: {
    name: 'Rusty', job: 'the carpenter', likes: ['pie', 'stew', 'trout', 'pancakes'], start: STROLLS[1],
    lines: ['Your fence leans a little. I like it that way.', 'I am building a chair for someone very small.', 'Good morning! Or is it lunch already?'],
  },
  mouse: {
    name: 'Pip', job: 'the clock keeper', likes: ['wheat', 'jam', 'minnow'], start: STROLLS[2], size: 0.86,
    lines: ['Ninety-one steps up the tower. I counted twice.', 'From up there your farm looks like a quilt.', 'Could you hold this spring? No? Fair enough.'],
  },
  dog: {
    name: 'Biscuit', job: 'the ferryman', likes: ['stew', 'minnow', 'koi'], start: STROLLS[3],
    lines: ['Watch the bobber, not the water.', 'The big gold one lives under the lilies. I have only seen its tail.', 'My boat has a leak, but it is a friendly leak.'],
  },
  sheep: {
    name: 'Clover', job: 'the weaver', likes: ['strawberry', 'pie', 'jam'], start: STROLLS[4], size: 0.96,
    lines: ['I knit when I think. I have eleven scarves about one question.', 'The wool is mine. I grew it myself.', 'Bring your elbows by, I will patch them.'],
  },
  frog: {
    name: 'Puddle', job: 'looks after the lily pond', likes: ['minnow', 'stew', 'trout'], start: STROLLS[5], size: 0.9,
    lines: ['A coat in the sun? You never know. You really never know.', 'Three new lilies opened today. I said hello to each.', 'I hum at night. If it is too loud, hum back.'],
  },
  raccoon: {
    name: 'Jasper', job: 'the postman', likes: ['cake', 'jam', 'carrot'], start: STROLLS[6],
    lines: ['No letters for you today, but I walked past to say so.', 'Someone wrote to the clock tower. I left it on step one.', 'I know every gate in town by its squeak.'],
  },
  duck: {
    name: 'Dilly', job: 'the painter', likes: ['wheat', 'strawberry', 'pumpkin'], start: STROLLS[7], size: 0.88,
    lines: ['Hold still. The light on your ears is perfect.', 'I ran out of blue, so today the sky is green.', 'I am painting the whole street, one door at a time.'],
  },
} satisfies Record<string, Npc>;
export type NpcId = keyof typeof TABLE;
export const NPCS: Record<NpcId, Npc> = TABLE;
export const NPC_IDS = Object.keys(NPCS) as NpcId[];
names(Object.values(NPCS).map((n) => n.name));

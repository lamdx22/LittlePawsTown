// Which building has room on which plot: it keeps off the road, and out of the houses beside it.
import { HOUSES, PLOTS, SIZE, type Plot } from '../../core/citymap';
import { roadGap } from '../../core/lines';
import { LOTS } from '../../core/map';

/** Kept for a plot nobody has built on yet, so that something can always stand there. */
export const SMALLEST = 'tallhouse';
/** From a wall to where vehicles drive: some of the pavement is left. */
const KERB = 0.25;
/** Houses in a row may lean on each other by this much. */
const LEAN = 0.2;

const clear = new Map<string, boolean>();
function offRoad({ id, x, z }: Plot, m: string): boolean {
  const key = `${id} ${m}`;
  if (!clear.has(key)) {
    const [w, d] = SIZE[m], steps = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1];
    clear.set(key, steps.every((i) => steps.every((j) => roadGap(x + i * w, z + j * d) >= KERB)));
  }
  return clear.get(key)!;
}

/** `on` tells what stands on a plot already. */
export function fits(p: Plot, m: string, on: (id: string) => string | undefined): boolean {
  const [w, d] = SIZE[m], beside = [...HOUSES, ...LOTS, ...PLOTS.filter((q) => q.id !== p.id).map((q) => ({ x: q.x, z: q.z, m: on(q.id) ?? q.mark ?? SMALLEST }))];
  return offRoad(p, m) && beside.every((q) => Math.max(Math.abs(q.x - p.x) - w - SIZE[q.m][0], Math.abs(q.z - p.z) - d - SIZE[q.m][1]) >= -LEAN);
}

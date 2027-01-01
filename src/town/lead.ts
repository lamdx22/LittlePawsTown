// Where the player is being led. The next goal of the chapter has an arrow over it; whoever teaches something first can move it,
// or take over altogether: the player is asked for one thing at a time, never for two.
import { currentMode, flow } from '../core/flow';
import { miniOpen } from '../core/mini';
import type { Place } from '../core/module';
import { walkTo } from '../core/player';
import { panelOpen } from '../core/ui';

/** What the chapter asks for next. `stat`: the counter it waits for. `have`: so many, of how many. */
export interface Task { stat: string; text: string; have: [number, number]; at: Place }
export const lead: { /** the chapter's own goal, whoever shows it */ goal: Task | null; /** goes before the place of that goal while it is set */ at: Place | null; /** somebody else shows what to do just now, a job or this very goal: the chapter shows neither its goal nor the way there */ taken: boolean; /** where the arrow is just now, for whoever draws a map */ now: Place | null } = { goal: null, at: null, taken: false, now: null };

/** Somebody touched what there is to do: the cat walks there by itself. */
export function goThere(p: Place | null | undefined): void {
  if (!p || !flow.playing || flow.paused || panelOpen() || miniOpen() || currentMode()?.still) return;
  const { x, z } = p.at();
  walkTo(x, z + (p.front ?? 1));
}

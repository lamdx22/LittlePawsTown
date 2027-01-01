// Where the player is being led. The next goal of the chapter has an arrow over it; whoever teaches something first can move it,
// or take over altogether: the player is asked for one thing at a time, never for two.
import type { Place } from '../core/module';

export const lead: { /** goes before the chapter's own goal while it is set */ at: Place | null; /** somebody else hands out the jobs just now: the chapter still counts, but shows neither its goal nor the way there */ taken: boolean; /** where the arrow is just now, for whoever draws a map */ now: Place | null } = { at: null, taken: false, now: null };

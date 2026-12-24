// Where the player is being led. The next goal of the chapter has an arrow over it; whoever teaches something first can move it.
import type { Place } from '../core/module';

export const lead: { /** goes before the chapter's own goal while it is set */ at: Place | null; /** where the arrow is just now, for whoever draws a map */ now: Place | null } = { at: null, now: null };

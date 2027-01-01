// The town's own time of day. It runs much faster than a real clock, lies in the save, and everybody in town lives by it: the sun, the
// lamps, what the neighbours feel like doing, and which games are on. The real date (town/today.ts) still brings the gifts and the week.
import { flow } from './flow';
import { slice, touch } from './save';
import { slot } from './slot';
import { panelOpen } from './ui';

/** `h`: hours since midnight. `day`: how many midnights have passed. */
export const clock = slice('daytime', () => ({ h: 8, day: 0 }), { keep: true });
/** Real seconds that an hour takes by day, and after dark. A whole day is about fourteen minutes. */
const LONG = { day: 40, night: 25 };
/** When the lamps go on, and when nobody needs them any more. */
export const DUSK = 19.5, DAWN = 5.5;
export const byNight = (h = clock.h): boolean => h >= DUSK || h < DAWN;

export type Quarter = 0 | 1 | 2 | 3;
/** Morning, noon, afternoon, or evening and night: what people feel like doing goes by these. */
export const quarter = (h = clock.h): Quarter => (h < DAWN || h >= 18 ? 3 : h < 11 ? 0 : h < 15 ? 1 : 2);

/** While one of these says so the clock stands still. It always does while a page is open. */
export const clockStops = slot<() => boolean>();

/** Hours from now until it is `h` o'clock. */
export const until = (h: number): number => (((h - clock.h) % 24) + 24) % 24;
/** Is it between these two hours? They may lie on both sides of midnight. */
export const between = (from: number, to: number, h = clock.h): boolean => (from < to ? h >= from && h < to : h >= from || h < to);

/** Time that rushes by: so many hours left, so many of them in a second, and what comes then. */
let rush: { left: number; pace: number; done(): void } | null = null;
export const rushing = (): boolean => !!rush;
/** Sleep or rest until `h` o'clock, in so many seconds. */
export function passUntil(h: number, seconds: number, done: () => void = () => {}): void { const left = until(h) || 24; rush = { left, pace: left / seconds, done }; }
export function stopRush(): void { rush = null; }

let kept = 0;
function on(hours: number): void {
  clock.h += hours;
  if (clock.h >= 24) { clock.h -= 24; clock.day++; }
  if ((kept += hours) > 0.5) { kept = 0; touch(); }
}
export function runClock(dt: number): void {
  if (rush) {
    const r = rush, step = Math.min(r.left, r.pace * dt);
    on(step);
    if ((r.left -= step) > 1e-6) return;
    rush = null;
    touch();
    r.done();
  } else if (flow.playing && !panelOpen() && !clockStops.all().some((f) => f())) on(dt / (byNight() ? LONG.night : LONG.day));
}
/** "8:20", in steps of ten minutes, so that it does not fidget. */
export const clockFace = (h = clock.h): string => { const m = Math.floor(h * 6); return `${Math.floor(m / 6) % 24}:${(m % 6) * 10 || '00'}`; };

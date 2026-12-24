// What day it is on the player's own calendar, and how many days they have come by.
import type { GameModule } from '../core/module';
import { slice, touch } from '../core/save';

const DAY = 86_400_000;
/** The local calendar day as a number that grows by one every midnight. */
export const dayNumber = (d = new Date()): number => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);

/** `day`: the last day the player was here. `visits`: on how many days they came. `row`: how many of those without a gap. */
export const today = slice('today', () => ({ day: 0, visits: 0, row: 0 }), { keep: true });

function check(): void {
  const now = dayNumber(), gone = now - today.day;
  // a clock that was turned back by a day is a journey, not a new day; one that was far ahead starts afresh
  if (!gone || gone === -1) return;
  if (gone > 0) { today.visits++; today.row = gone === 1 ? today.row + 1 : 1; }
  today.day = now;
  touch();
}
let t = 0;
export const todayService: GameModule = {
  id: 'today',
  reset: check,
  tick(dt) { if ((t -= dt) <= 0) { t = 2; check(); } },
};

/** Numbers from 0 to 1 that come out the same for everybody with this seed: the same day brings the same things after a restart. */
export function dice(seed: number): () => number {
  let a = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let q = Math.imul(a ^ (a >>> 15), 1 | a);
    q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q;
    return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
  };
}
/** `n` different ones of the list. */
export function draw<T>(list: readonly T[], n: number, roll: () => number): T[] {
  const rest = [...list];
  return Array.from({ length: Math.min(n, rest.length) }, () => rest.splice(Math.floor(roll() * rest.length), 1)[0]);
}

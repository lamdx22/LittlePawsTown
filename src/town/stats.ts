// Counters of what the player did, all in one place: goals read them, and so can any new module.
import { slice, touch } from '../core/save';

const stats = slice('stats', (): Record<string, number> => ({}));
export const stat = (name: string): number => stats[name] ?? 0;
export function count(name: string, n = 1): void { stats[name] = stat(name) + n; touch(); }
export const allStats = (): Record<string, number> => ({ ...stats });

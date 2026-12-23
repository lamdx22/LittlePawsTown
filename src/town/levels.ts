// Which upgrades the player has bought. An upgrade belongs to the module it improves; the upgrades module sells them.
import { slice, touch } from '../core/save';

const levels = slice('upgrades', (): Record<string, number> => ({}));
export const level = (id: string): number => levels[id] ?? 0;
export function raise(id: string): number { levels[id] = level(id) + 1; touch(); return levels[id]; }

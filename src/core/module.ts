// What a piece of gameplay looks like to the rest of the game, and the list of those that are switched on.
import type * as THREE from 'three';
import type { Act } from './acts';
import { teach } from './words';
import type { Words } from './words';

/** Somewhere a goal can send the player. */
export interface Place {
  at(): THREE.Vector3;
  /** how far in front of it to stop (default 1) */
  front?: number;
  /** how high the arrow floats over it (default 2.75) */
  arrow?: number;
}

export interface GameModule {
  id: string;
  /** What it says, in other languages: its `vi.ts`. */
  words?: { vi: Words };
  /** Modules it cannot do without; when one of them is off, this one is off too. */
  needs?: string[];
  /** Draw pictures of its models for the UI, with `shot` from view.ts. */
  icons?(): void;
  /** Once, when the models are loaded and the town stands: put things in the scene and plug into slots. The save is not read yet. */
  init?(): void;
  /** The save was read after the player was away for some seconds. */
  away?(seconds: number): void;
  /** A chapter begins, or begins again: every slice may hold something else now, so draw from it afresh. */
  reset?(): void;
  /** Every frame that is not paused. */
  tick?(dt: number): void;
  /** What the player can do here and there. Asked several times a frame: build the list, change nothing. */
  acts?(): Act[];
  places?: Record<string, Place>;
}

let active: GameModule[] = [];
export const modules = (): readonly GameModule[] => active;
export const place = (name: string): Place | undefined => { for (const m of active) if (m.places?.[name]) return m.places[name]; return undefined; };

const told = new Set<string>();
/** One module's mistake must not stop the others: it is reported once, and the game goes on. */
export function safely<T>(m: { id: string }, what: string, f: () => T): T | undefined {
  try { return f(); } catch (e) {
    const key = `${m.id}.${what}`;
    if (!told.has(key)) { told.add(key); console.error(`Module "${m.id}" failed in ${what}`); reportError(e); }
    return undefined;
  }
}

/** Switch modules on, in this order, leaving out `off` and whatever cannot do without it. */
export function install(list: GameModule[], off: string[] = []): void {
  active = [];
  for (const m of list) {
    if (active.some((q) => q.id === m.id)) throw new Error(`Two modules are called "${m.id}"`);
    const missing = m.needs?.find((n) => !active.some((q) => q.id === n));
    if (off.includes(m.id)) continue;
    if (missing) console.warn(`Module "${m.id}" is off: it needs "${missing}", which is off or comes later in the list`);
    else { active.push(m); if (m.words) teach(m.words); }
  }
}
/** Start them all; one that cannot start is left out. */
export function initModules(): void {
  for (const m of [...active]) {
    const ok = safely(m, 'init', () => { m.icons?.(); m.init?.(); return true; });
    if (!ok) active = active.filter((q) => q !== m);
  }
}

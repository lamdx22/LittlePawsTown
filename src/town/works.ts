// Whatever the player builds on the farm and on to the house, step by step. A module describes what can be built (`works`);
// the works module sells the steps, puts up the scaffold and keeps the time. Everybody may ask how far something is.
import * as THREE from 'three';
import type { Site } from '../core/farmland';
import { me } from '../core/player';
import { slice } from '../core/save';
import { slot } from '../core/slot';
import { floor } from '../core/world';
import type { ItemId } from './items';
import { chapter } from './progress';

export interface Step {
  name: string;
  /** what it does for the player */
  text: string;
  cost: number;
  /** what has to be brought along with the coins; left out where nobody can make it */
  goods?: Partial<Record<ItemId, number>>;
  /** seconds until it stands */
  time: number;
  /** the first chapter (0-based) in which it can be built */
  from: number;
  /** what is said when it stands */
  ready: string;
  /** where the scaffold goes, when it is not around all of it */
  site?: Site;
}
/** What is on the ground before the first step: whatever grew there, the ropes of a building site, or nothing because the scaffold stands on it. */
export type Ground = 'wild' | 'lot' | 'bare';
export interface Work {
  id: string;
  /** which list it stands in on the page of the farm */
  group: 'farm' | 'house';
  steps: Step[];
  site: Site;
  /** Draw it as it is after `n` steps; also called to try on the next one. Gives back what may hop when it is done. */
  show(n: number, ground: Ground): THREE.Object3D;
  /** the picture (`icons`) of it after `n` steps */
  picture(n: number): string;
  /** a word about how it is doing, for the page */
  news?(): string | null;
}
export const works = slot<Work>();

/** Only the works module writes it. `busy`: when it will stand (ms), and how many seconds it takes. */
export const progressOf = slice('works', () => ({ done: {} as Record<string, number>, busy: {} as Record<string, { until: number; time: number }> }));
/** How many steps of it stand. */
export const workLevel = (id: string): number => progressOf.done[id] ?? 0;
export const nextStep = (w: Work): Step | undefined => w.steps[workLevel(w.id)];
/** Is there something that can be built now? */
export const canGrow = (w: Work): boolean => (nextStep(w)?.from ?? Infinity) <= chapter();
export const siteOf = (w: Work): Site => nextStep(w)?.site ?? w.site;
export const spotOf = (w: Work): THREE.Vector3 => { const [x, z] = siteOf(w).at; return new THREE.Vector3(x, floor(x, z), z); };

/** Where the next thing of a group can be built: what is new before what grows, then what costs least. A scaffold comes first. */
export function nextWork(group: Work['group']): Work | undefined {
  const rank = (w: Work): number => (progressOf.busy[w.id] ? 0 : !canGrow(w) ? 3 : workLevel(w.id) ? 2 : 1);
  return works.all().filter((w) => w.group === group && nextStep(w)).sort((a, b) => rank(a) - rank(b) || nextStep(a)!.cost - nextStep(b)!.cost)[0];
}
/** The same as somewhere to go; the player's own feet when there is nothing left to build. */
export const nextSpot = (group: Work['group']): THREE.Vector3 => { const w = nextWork(group); return w ? spotOf(w) : me.pos.clone(); };

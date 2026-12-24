// Whether the game is being played, and what the player is in the middle of.
import type * as THREE from 'three';
import type { Extra } from './acts';

export const flow = { playing: false, paused: false, /** seconds the game has run, stopped by a pause */ now: 0 };

/** Something the action button is busy with for a while: a line in the water, a bench to put down. One at a time. */
export interface Mode {
  id: string;
  /** The player stands still, and a tap anywhere presses the button. */
  still?: boolean;
  /** Something carries the player: they cannot walk, and only the button gets them off. */
  ride?: boolean;
  press(): void;
  button(): { img: string; text: string; off?: boolean; extra?: Extra };
  tick?(dt: number): void;
  /** What the camera follows instead of the player. */
  focus?(): THREE.Vector3;
  /** How much further away the camera stays (1 when left out). */
  zoom?: number;
  /** Take everything away again. Runs however the mode ends: done, Escape, a panel, the end of the chapter. */
  end(): void;
}
let mode: Mode | null = null;
export const currentMode = (): Mode | null => mode;
export function leaveMode(): void {
  const m = mode;
  mode = null;
  m?.end();
}
export function enterMode(m: Mode): void { leaveMode(); mode = m; }

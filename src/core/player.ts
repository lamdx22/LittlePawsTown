// The player: walking, going somewhere to do something, and the moments their paws are full.
import * as THREE from 'three';
import { allActs, tapped, within } from './acts';
import type { Act } from './acts';
import { Actor } from './actors';
import { bonus } from './bonus';
import { currentMode, flow } from './flow';
import { miniOpen } from './mini';
import { findPath, follow } from './path';
import { panelOpen } from './ui';
import { SPAWN } from './world';

export let me: Actor;
export function createPlayer(): void { me = new Actor('cat', SPAWN.x, SPAWN.z, 1.02); }

/** Filled in by input.ts. */
export const control = { /** the action button is held down */ holding: false, steer: (): [number, number] => [0, 0] };

let busy = 0;
let later: (() => void) | null = null;
let path: THREE.Vector3[] = [];
let onArrive: string | null = null;
let stuck = 0;
export const isBusy = (): boolean => busy > 0;

/** Swing a tool for `seconds`; `done` happens as it lands. */
export function work(pose: 'dig' | 'water', tool: string, seconds: number, done: () => void): void {
  me.strike(pose);
  me.tool(tool);
  busy = seconds;
  later = done;
}
export function celebrate(): void { me.strike('cheer'); busy = 0.9; }
export function stopPlayer(): void {
  path = [];
  onArrive = later = null;
  busy = 0;
  control.holding = false;
  me.tool('');
  me.strike('none');
}

const idle = (): boolean => flow.playing && !panelOpen() && !miniOpen();
/** What the action button offers right now. */
export const reach = (): Act[] => (idle() && busy <= 0 && !currentMode() ? within(me.pos) : []);
/** The action button. */
export function primary(): void {
  const m = currentMode();
  if (m) m.press(); else reach()[0]?.run();
}

/** Walk to a spot, and nothing else. */
export function walkTo(x: number, z: number): void { onArrive = null; path = findPath(me.pos, x, z); }
/** Walk to a tapped spot; when it is something to use, use it on arrival. */
export function goTo(x: number, z: number, ray?: THREE.Ray): void {
  if (currentMode()) { walkTo(x, z); return; }
  const a = tapped(x, z, ray);
  onArrive = a?.key ?? null;
  if (!a) path = findPath(me.pos, x, z);
  else if (Math.hypot(a.at.x - me.pos.x, a.at.z - me.pos.z) < a.r * 0.85) { path = []; arrive(); }
  else path = a.tile ? findPath(me.pos, x, a.at.z + 0.72) : findPath(me.pos, a.at.x, a.at.z + 0.95);
}
/** The key of the act the player is walking to: a neighbour waits for someone who is coming to talk. */
export const awaited = (): string | null => onArrive;
function arrive(): void {
  const k = onArrive;
  onArrive = null;
  const a = k && allActs().find((q) => q.key === k);
  if (a && Math.hypot(a.at.x - me.pos.x, a.at.z - me.pos.z) < a.r) a.run();
}
/** Holding the button works tile after tile. */
function carryOn(): void {
  const a = reach()[0];
  if (a?.tile && !a.off) a.run();
}

export function tickPlayer(dt: number): void {
  me.speed = 0;
  if (!idle() || currentMode()?.still) path = [];
  else if (busy > 0) {
    busy -= dt;
    if (later && busy < 0.16) { const f = later; later = null; f(); }
    if (busy <= 0) {
      me.strike('none');
      me.tool('');
      if (control.holding) carryOn();
    }
  } else {
    walk(dt);
    if (control.holding) carryOn();
  }
  me.update(dt, flow.now);
}

function walk(dt: number): void {
  let [dx, dz] = control.steer();
  const top = bonus('walk', 3.9);
  let speed = top * Math.min(1, Math.max(0.45, Math.hypot(dx, dz)));
  if (dx || dz) { path = []; onArrive = null; }
  else if (path.length) {
    const d = follow(path, me.pos);
    // a long way is taken at a run
    if (d) { [dx, dz] = d; speed = top * (path.length > 2 || Math.hypot(d[0], d[1]) > 9 ? 1.5 : 1); } else arrive();
  }
  if (!dx && !dz) return;
  const { x, z } = me.pos;
  me.move(dx, dz, speed, dt);
  stuck = path.length && Math.hypot(me.pos.x - x, me.pos.z - z) < speed * dt * 0.25 ? stuck + dt : 0;
  if (stuck > 0.5) { path = []; stuck = 0; arrive(); }
  if (me.pose !== 'none') me.strike('none');
}

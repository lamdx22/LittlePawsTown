// The neighbours in the street: what they are busy with, where they stroll, and what floats over their heads.
// Modules borrow them: `sendOn` gives one something to do, `showBubble` and `say` speak for them, and the slot `pastimes` fills their day.
import { Actor } from '../core/actors';
import type { Pose } from '../core/actors';
import { flow } from '../core/flow';
import { STROLLS } from '../core/hub';
import { safely } from '../core/module';
import type { GameModule } from '../core/module';
import { findPath, follow, lengthOf } from '../core/path';
import { awaited, me } from '../core/player';
import { el, tag, untag } from '../core/ui';
import { tr } from '../core/words';
import type { Tag } from '../core/ui';
import { inSight, shot } from '../core/view';
import { hasModel } from '../core/assets';
import { NPCS, NPC_IDS } from './people';
import type { NpcId } from './people';
import { pastimes } from './slots';
import * as THREE from 'three';

/** Something a neighbour is busy with, called every frame until it returns true. */
export type Task = (f: Folk, dt: number) => boolean;
/** What a neighbour does while nobody needs them: some work, or a rest. Anybody may stop them for a chat, or call them away with `sendOn`. */
export interface Pastime {
  /** where, and which way they look */
  x: number; z: number; heading: number;
  /** how high the seat is, when it is one, and where they stand before and after */
  seat?: number; from?: [number, number];
  /** for so many seconds */
  time: number;
  pose?: Pose; tool?: string;
  /** strike the pose again after so many seconds */
  every?: number;
  /** what they might say about it */
  says?: string[];
  /** they have arrived; every frame while they are at it; it is over, whether they got there or not */
  begin?(f: Folk): void;
  during?(f: Folk, dt: number): void;
  end?(f: Folk): void;
}
export interface Folk {
  id: NpcId;
  a: Actor;
  /** someone is talking to them: they stand and listen */
  busy: boolean;
  task: Task | null;
  /** what they are busy with of their own accord, and whether they have arrived there */
  doing: Pastime | null;
  there: boolean;
  path: THREE.Vector3[];
  strolling: boolean;
  /** until they change their mind about where to go */
  t: number;
  bubble: Tag | null;
  sig: string;
  /** seconds their own words still hang there */
  said: number;
}
export const folk: Folk[] = [];
export const personOf = (id: NpcId): Folk => folk.find((f) => f.id === id)!;
/** The act of talking to someone is always called this, so that they wait for a player who is on the way. */
export const talkKey = (id: NpcId): string => `npc_${id}`;

/** The neighbour next to the player, close enough for a chat. */
export function beside(): Folk | undefined {
  const far = (f: Folk): number => Math.hypot(f.a.pos.x - me.pos.x, f.a.pos.z - me.pos.z);
  return folk.filter((f) => far(f) < 1.6).sort((a, b) => far(a) - far(b))[0];
}

/** Neighbours who have time: not keeping shop, not talking, not already sent somewhere. */
export const idlers = (): Folk[] => folk.filter((f) => !NPCS[f.id].home && !f.busy && !f.task);
export function sendOn(f: Folk, x: number, z: number, task: Task): void {
  leaveOff(f);
  f.path = findPath(f.a.pos, x, z, true);
  f.task = task;
  f.a.strike('none');
}
/** Somebody far away who is called for has been on the way for a while already: they come around the nearest of these corners that is out of sight. */
export function hurry(f: Folk, x: number, z: number, corners: readonly (readonly [number, number])[]): void {
  const far = (px: number, pz: number): number => Math.hypot(px - x, pz - z), { pos } = f.a;
  const from = corners.filter(([cx, cz]) => !inSight(cx, cz)).sort((a, b) => far(...a) - far(...b))[0];
  if (!from || far(pos.x, pos.z) < far(...from) + 8 || inSight(pos.x, pos.z) || awaited() === talkKey(f.id)) return;
  leaveOff(f);
  [pos.x, pos.z] = from;
}
/** As near as this they come to the player on their way. */
const ELBOW = 0.85;
/** One step along their path, around a player who stands in the way. With `wait` they stop for one who is that close. True once they are there. */
export function step(f: Folk, dt: number, speed: number, wait = 0): boolean {
  const { pos } = f.a, x = pos.x - me.pos.x, z = pos.z - me.pos.z, far = Math.hypot(x, z);
  // a corner of the way that the player stands on is left out
  while (far < ELBOW + 0.3 && f.path.length > 1 && Math.hypot(f.path[0].x - me.pos.x, f.path[0].z - me.pos.z) < ELBOW) f.path.shift();
  const d = follow(f.path, pos, 0.25);
  if (!d) return true;
  if (far < wait) return false;
  if (far < ELBOW && x * d[0] + z * d[1] < 0) {
    // to the side that is shorter, and a little away
    const k = x * d[1] - z * d[0] < 0 ? -1 : 1;
    f.a.move(x * 0.35 - z * k, z * 0.35 + x * k, speed, dt);
  } else f.a.move(d[0], d[1], speed, dt);
  return false;
}

const over = (f: Folk): THREE.Vector3 => f.a.pos.clone().setY(f.a.pos.y + f.a.top + 0.15);
/** Words over their head for a moment, or for as long as it takes to read a whole sentence. */
export function say(f: Folk, text: string, seconds = 1.4): void {
  untag(f.bubble);
  f.sig = 'say';
  f.said = seconds;
  f.bubble = tag(tr(text).length > 7 ? el('div', { class: 'bubble hi' }, el('p', {}, text)) : el('div', { class: 'bubble' }, el('p', { style: 'font-size:1em' }, text)), over(f), seconds + 0.1);
}
/** A lasting bubble. Call it every frame: it is drawn again only when `sig` changes, and an empty `sig` takes it away. */
export function showBubble(f: Folk, sig: string, draw: () => HTMLElement): void {
  if (f.said > 0 || sig === f.sig) return;
  untag(f.bubble);
  f.sig = sig;
  f.bubble = sig ? tag(draw(), over(f)) : null;
}

/** They put down what they were doing, and get up when they were sitting. */
function leaveOff(f: Folk): void {
  const p = f.doing;
  if (!p) return;
  if (f.there) {
    if (p.from) { f.a.pos.x = p.from[0]; f.a.pos.z = p.from[1]; }
    f.a.stand();
    f.a.tool('');
  }
  f.doing = null;
  f.there = false;
  p.end?.(f);
}
function arrive(f: Folk, p: Pastime): void {
  f.there = true;
  f.t = p.time;
  f.a.heading = p.heading;
  if (p.seat !== undefined) { f.a.pos.x = p.x; f.a.pos.z = p.z; f.a.sit(p.seat); }
  if (p.tool) f.a.tool(p.tool);
  if (p.pose) f.a.strike(p.pose);
  p.begin?.(f);
}
/** The next thing to do; null when they would rather have a stroll. */
const nextFor = (f: Folk): Pastime | null => { for (const ask of pastimes.all()) { const p = safely(folkService, 'pastimes', () => ask(f)); if (p) return p; } return null; };
function setOut(f: Folk, x: number, z: number): void {
  f.path = findPath(f.a.pos, x, z, true);
  f.t = lengthOf(f.path, f.a.pos) / PACE;
}
const PACE = 1.35;

function busyWith(f: Folk, p: Pastime, dt: number, far: number): void {
  const { a } = f;
  if (f.t < 0) { leaveOff(f); f.t = 0.5 + Math.random() * 2.5; return; }
  // whoever keeps shop looks up when somebody comes
  if (NPCS[f.id].home && far < 3) { if (a.pose === p.pose) a.strike('none'); a.face(me.pos.x, me.pos.z); return; }
  a.heading = p.heading;
  if (p.pose && (a.pose === a.gait || (p.every && a.pose === p.pose && a.t > p.every))) a.strike(p.pose);
  // the last step: right in front of it
  if (p.seat === undefined && Math.hypot(p.x - a.pos.x, p.z - a.pos.z) < 0.4) { const k = Math.min(1, dt * 5); a.pos.x += (p.x - a.pos.x) * k; a.pos.z += (p.z - a.pos.z) * k; }
  p.during?.(f, dt);
}
function idle(f: Folk, dt: number): void {
  const { a, doing } = f, home = NPCS[f.id].home;
  const far = a.pos.distanceTo(me.pos);
  if (a.pose === 'cheer' && (f.strolling || a.t > 0.9)) a.strike('none');
  if (doing && f.there) { busyWith(f, doing, dt, far); return; }
  if (doing || f.strolling) {
    // someone on the way stops for a player who stands next to them
    const here = step(f, dt, PACE, me.speed === 0 ? 1.6 : 0.75);
    if (here && doing) arrive(f, doing);
    else if (here || f.t < -14) { leaveOff(f); f.strolling = false; f.t = 3 + Math.random() * 6; }
    return;
  }
  if (home && far >= 3) a.heading = home[2]; else if (far < (home ? 3 : 1.8)) a.face(me.pos.x, me.pos.z);
  if (f.t > 0) return;
  f.doing = nextFor(f);
  if (f.doing) { setOut(f, ...(f.doing.from ?? [f.doing.x, f.doing.z])); return; }
  f.t = 3 + Math.random() * 6;
  if (home && Math.hypot(home[0] - a.pos.x, home[1] - a.pos.z) < 0.4) return;
  // mostly not too far: of two places the nearer one
  const [x, z] = home ?? [0, 0].map(() => STROLLS[(Math.random() * STROLLS.length) | 0]).sort((p, q) => Math.hypot(p[0] - a.pos.x, p[1] - a.pos.z) - Math.hypot(q[0] - a.pos.x, q[1] - a.pos.z))[0].map((v) => v + Math.random() - 0.5);
  setOut(f, x, z);
  f.strolling = true;
}

/** The town was awake before the player came: at the very beginning everybody is at it already. */
let dawn = true;
export const folkService: GameModule = {
  id: 'folk',
  icons() {
    for (const n of NPC_IDS) shot(`face_${n}`, ['head', 'eyes', 'body', 'armL', 'armR'].map((p) => `${n}_${p}`).filter(hasModel), 0.25, 0.08);
  },
  init() {
    for (const id of NPC_IDS) {
      const { home, start = [0, 0], size = 1 } = NPCS[id];
      const [x, z] = home ?? start;
      const a = new Actor(id, x, z, size);
      if (home) a.heading = a.g.rotation.y = home[2];
      folk.push({ id, a, busy: false, task: null, doing: null, there: false, path: [], strolling: false, t: Math.random() * 3, bubble: null, sig: '', said: 0 });
    }
  },
  reset() {
    for (const f of folk) {
      f.busy = f.strolling = false;
      f.task = null;
      if (!f.doing) f.t = Math.random() * 2;
      f.said = 0;
      f.a.strike('none');
      untag(f.bubble);
      f.bubble = null;
      f.sig = '';
    }
  },
  tick(dt) {
    const wanted = awaited();
    if (dawn) for (const f of folk) if ((f.doing = nextFor(f))) { f.a.pos.x = f.doing.x; f.a.pos.z = f.doing.z; arrive(f, f.doing); f.t *= Math.random(); f.a.g.rotation.y = f.a.heading; }
    dawn = false;
    for (const f of folk) {
      f.t -= dt;
      f.said -= dt;
      f.a.speed = 0;
      if (f.busy || wanted === talkKey(f.id)) {
        // they look up from their work; whoever sits stays seated
        if (f.there && f.a.pose === f.doing?.pose && !f.a.perch) f.a.strike('none');
        if (!f.a.perch) f.a.face(me.pos.x, me.pos.z);
      } else if (!f.task) idle(f, dt);
      else if (f.task(f, dt)) { f.task = null; f.strolling = false; f.t = 0.2; }
      f.a.update(dt, flow.now);
      f.bubble?.at.copy(over(f));
    }
  },
};

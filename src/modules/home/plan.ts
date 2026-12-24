// The room: where everything stands and where one can walk. x goes to the right, z towards the camera, the far wall is
// at z = -1.85 (tools/art/build_room.py). To add furniture, add a line here; to keep paws off it, shape FLOOR.
import type { Dye } from '../../core/assets';
import type { Frame } from '../../core/stage';
import type { RoomSpot } from '../../town/slots';

/** Model, x, y, z, turn, size. */
export const FURNITURE: [string, number, number, number, number?, number?][] = [
  ['room', 0, 0, 0], ['roomwindow', -1.62, 1, -1.85], ['roomframe', 0.42, 0, -1.85], ['roomlights', 0, 2.44, -1.66],
  ['roombed', -1.76, 0, -1.3], ['bookcase', -0.47, 0, -1.66, 0, 0.94], ['picture', -0.47, 1.78, -1.82], ['wallclock', 0.42, 2.17, -1.83],
  ['roomtable', -1.55, 0, 0.78], ['roomstool', -0.98, 0, 1.5], ['roomrug', 0.62, 0, 0.42], ['doormat', 0.42, 0, -1.45], ['roomplant', 2.22, 0, 1.36],
  ['roomtiles', 0.98, 0.88, -1.84], ['roomstove', 1.4, 0, -1.53], ['sideboard', 2.16, 0, -1.55], ['wallshelf', 1.79, 1.74, -1.73],
];
export const WALLPAPER: Dye = { wall: '#ffe7c9' };
export const BED = { x: -1.76, z: -1.3, /** whoever sleeps in it sits here, against the headboard */ sleeper: [-2.08, -1.32] as [number, number], turn: 1.05, seat: 0.47, quilt: 0.45, /** how much the quilt bulges when nobody is under it */ empty: 0.3 };
export const HINGE = { x: 0.825, z: -1.9, open: 1.62 };
export const CLOCK = { x: 0.42, y: 2.17, z: -1.79 };
export const KETTLE = { x: 1.23, y: 0.8, z: -1.5 };
/** Where the string of lamps, the sunbeam and the like need no names; where things of other modules go. */
export const SPOTS: Record<RoomSpot, { /** what one touches */ mid: [number, number, number]; r: number; /** where one stands for it */ stand: [number, number]; /** where its own models go, one after the other */ put: [number, number, number][] }> = {
  table: { mid: [-1.42, 0.68, 0.98], r: 0.27, stand: [-0.74, 0.86], put: [[-1.42, 0.607, 0.98]] },
  shelf: { mid: [-0.47, 0.98, -1.55], r: 0.36, stand: [-0.42, -0.95], put: [[-0.68, 1.246, -1.62], [-0.47, 1.246, -1.62], [-0.26, 1.246, -1.62], [-0.68, 0.79, -1.58], [-0.47, 0.79, -1.58], [-0.26, 0.79, -1.58]] },
  wall: { mid: [-0.47, 1.78, -1.8], r: 0.25, stand: [-0.3, -0.95], put: [[-0.47, 1.78, -1.795]] },
};
export const BY_BED: [number, number] = [-1.3, -0.45], BY_STOVE: [number, number] = [1.28, -0.88], BY_DOOR: [number, number] = [0.42, -1.12], THRESHOLD: [number, number] = [0.42, -2.3];

// ───────── the camera ─────────
/** Upright it walks along with the player, and shows a good half of the room. */
export const FRAME = (x: number): { tall: Frame; wide: Frame } => ({
  tall: { look: [Math.max(-0.95, Math.min(0.95, x)), 1.12, -0.35], pitch: 0.36, w: 1.62, h: 2.2 },
  wide: { look: [0, 0.86, -0.3], pitch: 0.34, w: 2.9, h: 1.86 },
});

// ───────── the free floor ─────────
/** From the door to the front, one behind the other: x0, x1, z0, z1. Each touches the next. */
const FLOOR = [[0.14, 0.7, -2.4, -1.12], [-0.72, 2.34, -1.12, -0.5], [-2.02, 2.34, -0.5, 0.2], [-0.74, 1.84, 0.2, 1.5]] as const;
const within = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const DOORWAY = 0;
/** The free spot nearest to (x, z); nobody walks out of the door by accident. */
export function nearest(x: number, z: number, out = false): [number, number] {
  let best: [number, number] = [0, 0], d = Infinity;
  FLOOR.forEach(([x0, x1, z0, z1], i) => {
    const p: [number, number] = [within(x, x0, x1), within(z, i === DOORWAY && !out ? -1.3 : z0, z1)], q = Math.hypot(p[0] - x, p[1] - z);
    if (q < d - 1e-6) { d = q; best = p; }
  });
  return best;
}
const room = (z: number): number => { const i = FLOOR.findIndex((f) => z <= f[3]); return i < 0 ? FLOOR.length - 1 : i; };
/** The way from one free spot to another, around the furniture. */
export function route(from: [number, number], to: [number, number]): [number, number][] {
  const way: [number, number][] = [], a = room(from[1]), b = room(to[1]), s = Math.sign(b - a);
  let [x, z] = from;
  for (let i = a; i !== b; i += s) {
    const p = FLOOR[i], q = FLOOR[i + s], edge = s > 0 ? p[3] : p[2], k = to[1] === z ? 1 : (edge - z) / (to[1] - z);
    x = within(x + (to[0] - x) * k, Math.max(p[0], q[0]), Math.min(p[1], q[1]));
    z = edge;
    way.push([x, z]);
  }
  return [...way, to];
}

// What a rocket draws in the sky: for every spark where it flies to, seen from the front, about one unit large.
type Point = [x: number, y: number, /** out of the picture */ z: number];
export interface Shape { /** the colours of its sparks */ tints: string[]; size: number; points: Point[]; /** it hangs down in long golden threads */ long?: true }

const ring = (n: number, r = 1, x = 0, y = 0, tall = 1): Point[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832; return [x + Math.cos(a) * r, y + Math.sin(a) * r * tall, 0]; });
/** Evenly over a whole ball. */
const ball = (n: number, r = 1): Point[] => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, k = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * k * r, y * r, Math.sin(a) * k * r]; });
const along = (n: number, f: (t: number) => [number, number]): Point[] => Array.from({ length: n }, (_, i) => [...f(i / n), 0] as Point);
const heart = (n: number, r: number): Point[] => along(n, (t) => { const a = t * 6.2832; return [(r * 16 * Math.sin(a) ** 3) / 16, (r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 16 + 0.1]; });
const star = (n: number, r: number): Point[] => along(n, (t) => { const k = t * 10, i = Math.floor(k), f = k - i, at = (j: number): [number, number] => { const a = (j * Math.PI) / 5 + Math.PI / 2, q = j % 2 ? r * 0.45 : r; return [Math.cos(a) * q, Math.sin(a) * q]; }, [ax, ay] = at(i), [bx, by] = at(i + 1); return [ax + (bx - ax) * f, ay + (by - ay) * f]; });
const flower = (n: number, r: number): Point[] => along(n, (t) => { const a = t * 6.2832, q = r * (0.62 + 0.38 * Math.cos(a * 6)); return [Math.cos(a) * q, Math.sin(a) * q]; });
/** A cushion, wider at the foot, and four toes over it. */
const paw = (): Point[] => [
  ...along(58, (t) => { const r = Math.sqrt(t), a = t * 58 * 2.39996, s = Math.sin(a) * r; return [Math.cos(a) * r * (0.54 - s * 0.1), -0.38 + s * 0.42]; }),
  ...([[-0.7, 0.16], [-0.26, 0.58], [0.26, 0.58], [0.7, 0.16]] as const).flatMap(([x, y]) => [...ring(12, 0.18, x, y, 1.3), ...ring(3, 0.07, x, y)]),
];

/** One after the other; the paw comes soon enough that everybody sees it. */
export const SHAPES: Shape[] = [
  { tints: ['#ffcf5a', '#ff9f4a'], size: 2.5, points: ball(110) },
  { tints: ['#ff6f8f', '#ff9ab0'], size: 2.1, points: [...heart(58, 1), ...heart(34, 0.66)] },
  { tints: ['#ffe08a'], size: 2.9, points: paw() },
  { tints: ['#ffc968', '#ffe2a0'], size: 2.7, points: ball(120), long: true },
  { tints: ['#7fd0ff', '#b9a5ff'], size: 2.4, points: [...ball(60, 0.6), ...ring(52, 1.15)] },
  { tints: ['#9cf09a', '#e8ffb0'], size: 2.3, points: [...flower(84, 1), ...ring(14, 0.18)] },
  { tints: ['#fff3c0', '#ffd24f'], size: 2.3, points: [...star(70, 1.1), ...star(36, 0.6)] },
  { tints: ['#ff8fd0', '#ffd24f', '#7fd0ff'], size: 2.9, points: ball(140) },
];

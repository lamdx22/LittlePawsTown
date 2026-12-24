// What the player can do in the world. Modules offer acts; this finds the ones within reach.
import * as THREE from 'three';
import { modules, safely } from './module';

/** More buttons over the action button. `sig` changes whenever it has to be drawn again. */
export interface Extra { sig: string; draw(): HTMLElement }

export interface Act {
  key: string;
  at: THREE.Vector3;
  /** how close the player has to be */
  r: number;
  img: string;
  text: string;
  /** shown, but nothing to do right now */
  off?: boolean;
  run(): void;
  /** One of many patches of ground, like garden beds: offered one at a time, and worked one after the other while the button is held. */
  tile?: true;
  /** Offered only when nothing else is within reach, and not by tapping on it. */
  low?: true;
  /** Goes first, with this other act as the only second choice. */
  pair?: string;
  /** How tall and how wide it is to a finger, for things tapped on their body and not on the ground they stand on. */
  body?: [number, number];
  extra?: Extra;
}

export const allActs = (): Act[] => modules().flatMap((m) => (m.acts && safely(m, 'acts', () => m.acts!())) ?? []);

/** The one or two things within reach of `pos`, nearest first. */
export function within(pos: THREE.Vector3): Act[] {
  const near = allActs().map((a) => ({ a, d: Math.hypot(a.at.x - pos.x, a.at.z - pos.z) / a.r })).filter((q) => q.d < 1).sort((p, q) => p.d - q.d);
  const real = near.filter((q) => !q.a.low);
  const list = (real.length ? real : near).map((q) => q.a);
  if (!list.length) return [];
  // something useful to do beats a tile that only has to wait
  if (list[0].tile) return [list.find((a) => a.tile && !a.off) ?? list[0]];
  const first = list.find((a) => a.pair);
  if (first) return [first, ...list.filter((a) => a.key === first.pair)];
  // friends passing through the garden never hide the bed underfoot
  const tile = list.find((a) => a.tile && !a.off);
  return [list[0], tile ?? list[1]].filter(Boolean);
}

const PAW: [number, number] = [0.3, 1.15];
/** What a tap at (x, z) on the ground, along `ray`, is meant for. */
export function tapped(x: number, z: number, ray?: THREE.Ray): Act | undefined {
  const foot = new THREE.Vector3(), top = new THREE.Vector3();
  return allActs().filter((a) => !a.low).map((a) => {
    const d = Math.hypot(a.at.x - x, a.at.z - z) / (a.tile ? 0.82 : 1.15);
    if (a.tile || !ray) return { a, d };
    const [h, w] = a.body ?? PAW;
    // an earlier share of the reach, so a neighbour standing on a bed wins over the bed
    return { a, d: Math.min(d, (Math.sqrt(ray.distanceSqToSegment(foot.copy(a.at), top.copy(a.at).setY(a.at.y + h))) / w) * 0.6) };
  }).filter((q) => q.d < 1).sort((p, q) => p.d - q.d)[0]?.a;
}

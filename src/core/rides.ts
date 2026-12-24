// Things on wheels. The body and the wheels are models of their own, so the wheels turn as far as the thing has rolled.
import * as THREE from 'three';
import { make, paint } from './assets';
import type { Dye } from './assets';

/** What turns on a vehicle: the model, its radius as built, how high and how far forward each axle sits, and how big it is there. */
interface Axle { model: string; r: number; y: number; z: number; size?: number }
/** The places agree with tools/art/build_rides.py; `z` is forward. */
const AXLES: Record<string, Axle[]> = {
  bike: [{ model: 'bikewheel', r: 0.335, y: 0.335, z: 0.52 }, { model: 'bikewheel', r: 0.335, y: 0.335, z: -0.5 }, { model: 'bikecrank', r: 0.476, y: 0.3, z: -0.05 }],
  van: [{ model: 'vanaxle', r: 0.3, y: 0.3, z: 0.82 }, { model: 'vanaxle', r: 0.3, y: 0.3, z: -0.82 }],
  loco: [{ model: 'locoaxle', r: 0.4, y: 0.3, z: 0.95, size: 0.75 }, { model: 'locoaxle', r: 0.4, y: 0.3, z: 0.2, size: 0.75 }, { model: 'locoaxle', r: 0.4, y: 0.4, z: -0.75 }],
};
const CAR: Axle[] = [{ model: 'caraxle', r: 0.32, y: 0.32, z: 0.65 }, { model: 'caraxle', r: 0.32, y: 0.32, z: -0.65 }];
for (const car of ['coach', 'flowerwagon', 'tubwagon', 'toycar']) AXLES[car] = CAR;

export interface Ride { g: THREE.Group; /** it has moved this many metres forward */ roll(metres: number): void }

export function ride(name: string, dye?: Dye, shadow = true): Ride {
  const g = make(name, paint, shadow, dye);
  const turning = (AXLES[name] ?? []).map((a) => {
    const w = make(a.model, paint, shadow), size = a.size ?? 1;
    w.position.set(0, a.y, a.z);
    w.scale.set(1, size, size);
    g.add(w);
    return { w, r: a.r * size };
  });
  return { g, roll(metres) { for (const t of turning) t.w.rotation.x = (t.w.rotation.x + metres / t.r) % (Math.PI * 2); } };
}

// A train on one of the railways of lines.ts: an engine, what it pulls, and whoever sits on it.
// Where it stops and who may ride along is up to the module it belongs to.
import * as THREE from 'three';
import { Actor } from './actors';
import { sfx } from './audio';
import { flow } from './flow';
import { burst } from './fx';
import type { Track } from './lines';
import { me } from './player';
import { ride } from './rides';
import type { Ride } from './rides';
import { moving, scene } from './world';

/** `back`: how far behind the middle of the engine its own middle is, on a railway of size 1. */
export interface Car { name: string; back: number; roof: string; wall: string }
/** Passengers: which car, and where on it. */
interface Guest { a: Actor; car: number; x: number; y: number; z: number }

const RAIL_TOP = 0.15;
/** Further away than this nobody sees it. */
const SIGHT = 60;

export class Train {
  /** metres along the track, and metres a second */
  at = 0;
  speed = 0;
  readonly cars: { back: number; g: THREE.Group; ride: Ride; roof: string }[];
  private guests: Guest[] = [];
  private puff = 0;
  private chime = 0;

  constructor(private id: string, readonly track: Track, cars: Car[]) {
    this.cars = cars.map((c) => {
      const g = new THREE.Group(), r = ride(c.name, c);
      g.add(r.g);
      g.scale.setScalar(track.size);
      scene.add(g);
      return { back: c.back * track.size, g, ride: r, roof: c.roof };
    });
  }
  wrap(s: number): number { const L = this.track.length; return ((s % L) + L) % L; }
  /** How far the engine has to go to a place on the track. */
  ahead(s: number): number { return this.wrap(s - this.at); }
  /** A place on a car, in the world. */
  spot(car: number, x: number, y: number, z: number, out = new THREE.Vector3()): THREE.Vector3 { return this.cars[car].g.localToWorld(out.set(x, y, z)); }
  near(r: number): boolean { const p = this.cars[0].g.position; return Math.hypot(p.x - me.pos.x, p.z - me.pos.z) < r; }

  /** Where its cars are, for a map. */
  onMap(): { x: number; z: number; heading: number; long: number; colour: string }[] { return this.cars.map(({ g, roof }) => ({ x: g.position.x, z: g.position.z, heading: g.rotation.y, long: 3.4 * this.track.size, colour: roof })); }

  /** Somebody who rides along all day; `seat` is as high as the bench, in the measures of the car. */
  invite(kind: string, size: number, turn: number, car: number, x: number, z: number, seat: number): void {
    const a = new Actor(kind, 0, 0, size, turn);
    a.sit(seat * this.track.size);
    this.guests.push({ a, car, x, y: a.perch / this.track.size, z });
  }
  place(): void {
    for (const c of this.cars) {
      const q = this.track.at(this.at - c.back);
      c.g.position.set(q.x, RAIL_TOP * this.track.size, q.z);
      c.g.rotation.y = q.heading;
      c.g.updateMatrixWorld();
    }
    for (const q of this.guests) {
      this.spot(q.car, q.x, q.y, q.z, q.a.pos);
      q.a.heading = q.a.g.rotation.y = this.cars[q.car].g.rotation.y;
    }
  }
  /** Somebody aboard throws up their arms. */
  cheer(): void { this.guests[Math.floor(Math.random() * this.guests.length)]?.a.strike('cheer'); }
  /** The player on a seat of a car. */
  carry(car: number, x: number, z: number, seat: number, out: THREE.Vector3): void {
    this.spot(car, x, seat, z, out);
    me.pos.copy(out);
    me.pos.y = out.y + me.perch;
    me.heading = me.g.rotation.y = this.cars[car].g.rotation.y;
  }
  /** Metres until somebody who stands on the track; far away when it is clear. */
  private inTheWay(aboard: boolean): number {
    const { size } = this.track;
    let best = 99;
    for (const a of Actor.all) {
      if (a.perch > 0 || !a.g.visible || this.guests.some((q) => q.a === a) || (aboard && a === me)) continue;
      const n = this.track.near(a.pos.x, a.pos.z);
      if (n.gap > 0.3 + size) continue;
      const d = this.ahead(n.s) - 1.7 * size;
      if (d > 0 && d < best) best = d;
    }
    return best;
  }
  /** Drives as fast as `want`, or slower when somebody stands on the track. How far it came. */
  drive(dt: number, want: number, brake: number, aboard: boolean): number {
    const gap = this.inTheWay(aboard), room = 2.4 * this.track.size;
    if (gap < 7 * this.track.size) {
      want = Math.min(want, gap < room ? 0 : Math.sqrt(2 * brake * (gap - room)));
      if ((this.chime -= dt) <= 0) { this.chime = 2.4; if (this.near(24)) sfx('bell'); }
    }
    this.speed += Math.min(1.6 * dt, want - this.speed);
    return Math.max(0, this.speed * dt);
  }
  /** Wheels, passengers, steam, and what one bumps into. */
  show(dt: number, aboard: boolean): void {
    const { size } = this.track, seen = this.near(SIGHT);
    this.place();
    for (const c of this.cars) { c.g.visible = seen; if (seen) c.ride.roll((this.speed * dt) / size); }
    for (const q of this.guests) { q.a.g.visible = seen; if (seen) q.a.update(dt, flow.now); }
    moving.set(this.id, aboard ? [] : this.cars.flatMap(({ g }) => [-0.7, 0.7].map((o) => ({ x: g.position.x + Math.sin(g.rotation.y) * o * size, z: g.position.z + Math.cos(g.rotation.y) * o * size, r: 0.62 * size }))));
    if ((this.puff -= dt) > 0 || !seen) return;
    this.puff = this.speed > 0.5 ? 0.9 / this.speed + 0.06 : 0.7;
    burst(this.spot(0, 0, 2.2, 1.0), ['#ffffff', '#fff4e4', '#f3ecf6'], 1, { up: 1.5 * size, out: 0.25 * size, size: (this.speed > 0.5 ? 0.22 : 0.13) * size, life: 1.7, g: -0.5, y: 0, spread: 0.03 });
  }
}

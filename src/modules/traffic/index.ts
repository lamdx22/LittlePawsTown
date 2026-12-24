// What moves by itself: bread vans and bicycles in the streets, sails in the bay, ducks on every water.
// Who may drive where and when is worked out in core/roads.ts; here it becomes something to see and to hear.
import * as THREE from 'three';
import { Actor } from '../../core/actors';
import { make, paint } from '../../core/assets';
import { sfx } from '../../core/audio';
import { flow } from '../../core/flow';
import { round } from '../../core/lines';
import type { Round } from '../../core/lines';
import type { GameModule } from '../../core/module';
import { me } from '../../core/player';
import { ride } from '../../core/rides';
import type { Ride } from '../../core/rides';
import { Traffic } from '../../core/roads';
import type { Thing, Vehicle } from '../../core/roads';
import { floor, moving, scene } from '../../core/world';
import { BOATS, FLOCKS, SIZES, VAN_SCALE, VEHICLES } from './data';

const SADDLE = 0.75;
/** Further from the player than this nobody sees them. */
const SIGHT = 74;
interface Mover { way: Round; s: number; top: number; g: THREE.Object3D; y: number }
interface Driver { it: Vehicle; g: THREE.Object3D; ride: Ride; van: boolean; who: Actor | null; rang: number; metres: number }
const roads = new Traffic();
const drivers: Driver[] = [];
const boats: Mover[] = [];
const flocks: { way: Round; s: number; top: number; y: number; birds: THREE.Object3D[]; quack: number }[] = [];
const far = (x: number, z: number): number => Math.hypot(x - me.pos.x, z - me.pos.z);

function drive(dt: number): void {
  const riders = new Set(drivers.map((d) => d.who)), walkers: Thing[] = [];
  for (const a of Actor.all) if (!riders.has(a) && a.g.visible && a.perch < 0.25) walkers.push({ x: a.pos.x, z: a.pos.z, r: 0.3 });
  roads.tick(dt, walkers);
  const bumpers: Thing[] = [];
  for (const d of drivers) {
    const p = roads.pose(d.it), near = far(p.x, p.z), rolled = d.it.v * dt;
    d.metres += rolled;
    if (d.it.stop === 'thing' && near < 9 && d.it.v < 0.2 && (d.rang -= dt) < 0) { d.rang = 4; sfx(d.van ? 'honk' : 'ring'); }
    d.g.visible = near < SIGHT;
    if (d.who) d.who.g.visible = d.g.visible;
    if (!d.g.visible) continue;
    d.ride.roll(rolled / d.g.scale.x);
    // over a bridge it goes up and down again
    const [sx, sz] = [Math.sin(p.heading) * 0.6, Math.cos(p.heading) * 0.6], fore = floor(p.x + sx, p.z + sz), aft = floor(p.x - sx, p.z - sz), y = (fore + aft) / 2;
    d.g.position.set(p.x, y + (d.van ? Math.abs(Math.sin(d.metres * 3)) * 0.02 : 0), p.z);
    d.g.rotation.set(-Math.atan2(fore - aft, 1.2), p.heading, 0);
    if (d.who) {
      d.who.pos.set(p.x - Math.sin(p.heading) * 0.3, y + d.who.perch, p.z - Math.cos(p.heading) * 0.3);
      d.who.heading = d.who.g.rotation.y = p.heading;
      d.who.speed = d.it.v;
      d.who.update(dt, flow.now);
    }
    for (const o of d.van ? [-0.62, 0, 0.62] : [-0.4, 0.4]) bumpers.push({ x: p.x + Math.sin(p.heading) * o, z: p.z + Math.cos(p.heading) * o, r: d.van ? 0.66 : 0.34 });
  }
  moving.set('traffic', bumpers);
}
function sail(dt: number): void {
  boats.forEach((b, i) => {
    b.s = (b.s + b.top * dt) % b.way.length;
    const q = b.way.at(b.s);
    b.g.position.set(q.x, b.y + Math.sin(flow.now * 1.1 + i) * 0.05, q.z);
    b.g.rotation.set(0, q.heading, Math.sin(flow.now * 0.9 + i * 2) * 0.05);
  });
  for (const f of flocks) {
    f.s = (f.s + f.top * dt) % f.way.length;
    const lead = f.way.at(f.s), d = far(lead.x, lead.z);
    f.birds.forEach((b, i) => {
      b.visible = d < 60;
      if (!b.visible) return;
      // the young keep in line, more or less
      const q = f.way.at(f.s - (i ? 0.35 + i * 0.55 : 0)), sway = Math.sin(flow.now * 1.6 + i * 1.9) * (i ? 0.1 : 0.03);
      b.position.set(q.x + Math.cos(q.heading) * sway, f.y + Math.sin(flow.now * 2.4 + i * 1.3) * 0.02, q.z - Math.sin(q.heading) * sway);
      b.rotation.set(0, q.heading + Math.sin(flow.now * 1.6 + i * 1.9 + 1) * 0.16, Math.sin(flow.now * 3 + i) * 0.05);
    });
    if ((f.quack -= dt) < 0) { f.quack = 5 + Math.random() * 9; if (d < 8 && f.birds.length > 2) sfx('quack'); }
  }
}

export const trafficModule: GameModule = {
  id: 'traffic',
  init() {
    for (const r of VEHICLES) {
      const [len, wide] = SIZES[r.by], van = r.by === 'van', it = ride(r.by, { roof: r.roof, wall: r.wall });
      if (van) it.g.scale.setScalar(VAN_SCALE);
      it.g.rotation.order = 'YXZ';
      scene.add(it.g);
      const who = r.who ? new Actor(r.who, 0, 0, 0.92, r.turn) : null;
      who?.sit(SADDLE, 'ride');
      drivers.push({ it: roads.add(r.lane, r.at, r.top, len, wide, r.beat), g: it.g, ride: it, van, who, rang: 0, metres: 0 });
    }
    for (const b of BOATS) {
      const g = make(b.model, paint, false, { roof: b.sail });
      scene.add(g);
      boats.push({ way: round(b.way), s: b.start, top: b.top, g, y: -0.75 });
    }
    for (const f of FLOCKS) {
      const birds = f.birds.map((n) => { const b = make(n, paint, false); scene.add(b); return b; });
      flocks.push({ way: round(f.way), s: f.start, top: f.top, y: f.y, birds, quack: 6 });
    }
  },
  tick(dt) { drive(dt); sail(dt); },
};

// Who lives on the farm: hens that scratch about and run from a hurried kitten, chicks that follow them, cows that graze, and bees.
import * as THREE from 'three';
import { make, model } from '../../core/assets';
import { HIVES, PADDOCK, YARD } from '../../core/farmland';
import { me } from '../../core/player';
import { scene } from '../../core/world';

interface Pen { x0: number; x1: number; z0: number; z1: number }
const within = (p: Pen): [number, number] => [p.x0 + Math.random() * (p.x1 - p.x0), p.z0 + Math.random() * (p.z1 - p.z0)];
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** Somebody on their own feet, inside a pen. */
abstract class Beast {
  readonly g = new THREE.Group();
  protected to: [number, number];
  protected wait = Math.random() * 3;
  protected t = Math.random() * 9;
  constructor(protected pen: Pen, protected pace: number) {
    const [x, z] = this.to = within(pen);
    this.g.position.set(x, 0, z);
    this.g.rotation.y = Math.random() * 6;
    scene.add(this.g);
  }
  /** Towards where they want to go; true while they walk. */
  protected step(dt: number, pace = this.pace): boolean {
    const { position: p, rotation: r } = this.g, dx = this.to[0] - p.x, dz = this.to[1] - p.z, d = Math.hypot(dx, dz);
    if (d < 0.08) return false;
    const a = Math.atan2(dx, dz), turn = Math.atan2(Math.sin(a - r.y), Math.cos(a - r.y));
    r.y += turn * Math.min(1, dt * 5);
    // they turn first, and walk where they look
    const go = Math.min(d, pace * dt * Math.max(0, Math.cos(turn)));
    p.x = clamp(p.x + Math.sin(r.y) * go, this.pen.x0, this.pen.x1);
    p.z = clamp(p.z + Math.cos(r.y) * go, this.pen.z0, this.pen.z1);
    return true;
  }
  abstract tick(dt: number): void;
  leave(): void { scene.remove(this.g); }
}

export class Hen extends Beast {
  private body: THREE.Group;
  constructor(feathers: string) {
    super(YARD, 0.55);
    this.body = make('hen', undefined, true, { roof: feathers });
    this.g.add(this.body);
  }
  tick(dt: number): void {
    this.t += dt;
    const { position: p } = this.g, near = Math.hypot(p.x - me.pos.x, p.z - me.pos.z), flee = near < 1 && me.speed > 0.5;
    if (flee) { const a = Math.atan2(p.x - me.pos.x, p.z - me.pos.z) + 0.5; this.to = [clamp(p.x + Math.sin(a) * 1.6, YARD.x0, YARD.x1), clamp(p.z + Math.cos(a) * 1.6, YARD.z0, YARD.z1)]; this.wait = 0; }
    if (this.wait > 0) {
      // two pecks, a look around, two pecks
      this.wait -= dt;
      const k = this.t % 2.2;
      this.body.rotation.x = k < 1 ? Math.max(0, Math.sin(k * Math.PI * 4)) * 0.75 : 0;
      this.body.position.y = 0;
      if (this.wait <= 0) this.to = within(YARD);
      return;
    }
    const walks = this.step(dt, flee ? 2.4 : this.pace);
    this.body.rotation.x = walks ? Math.sin(this.t * 13) * 0.08 : 0;
    this.body.position.y = walks ? Math.abs(Math.sin(this.t * (flee ? 16 : 9))) * (flee ? 0.09 : 0.025) : 0;
    if (!walks) this.wait = 1.5 + Math.random() * 4;
  }
}
export class Chick extends Beast {
  constructor(private mum: Hen, private n: number) {
    super(YARD, 0.8);
    this.g.add(make('chick'));
  }
  tick(dt: number): void {
    this.t += dt;
    const m = this.mum.g, a = m.rotation.y + Math.PI + (this.n - 1) * 0.7, r = 0.34 + this.n * 0.07;
    this.to = [clamp(m.position.x + Math.sin(a) * r, YARD.x0, YARD.x1), clamp(m.position.z + Math.cos(a) * r, YARD.z0, YARD.z1)];
    const far = Math.hypot(this.to[0] - this.g.position.x, this.to[1] - this.g.position.z), walks = far > 0.14 && this.step(dt, far > 0.6 ? 1.7 : this.pace);
    this.g.children[0].position.y = walks ? Math.abs(Math.sin(this.t * 15)) * 0.045 : 0;
  }
}
export class Cow extends Beast {
  private head = make('cow_head');
  private look = 0;
  constructor(size: number) {
    super(PADDOCK, 0.32);
    this.head.position.copy(model('cow_head').pivot);
    this.head.rotation.order = 'YXZ';
    this.g.add(make('cow_body'), this.head);
    this.g.scale.setScalar(size);
  }
  tick(dt: number): void {
    this.t += dt;
    const { position: p, rotation: r } = this.g, near = Math.hypot(p.x - me.pos.x, p.z - me.pos.z) < 3.4, h = this.head.rotation;
    if (this.wait > 0) {
      this.wait -= dt;
      const a = Math.atan2(me.pos.x - p.x, me.pos.z - p.z) - r.y, side = near ? clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.9, 0.9) : 0;
      // down in the grass, and up again now and then, or to see who comes
      const down = near || this.t % 9 > 6.5 ? 0.05 : 0.82;
      this.look += (side - this.look) * Math.min(1, dt * 3);
      h.x += (down - h.x) * Math.min(1, dt * 2.4);
      h.y = this.look;
      h.z = down > 0.5 ? Math.sin(this.t * 5) * 0.035 : 0;
      if (this.wait <= 0 && !near) this.to = within(PADDOCK); else this.wait = Math.max(this.wait, 0.01);
      return;
    }
    const walks = this.step(dt);
    h.x += (0.18 - h.x) * Math.min(1, dt * 3);
    h.y *= Math.max(0, 1 - dt * 3);
    h.z = 0;
    this.g.rotation.z = walks ? Math.sin(this.t * 4) * 0.022 : 0;
    if (!walks) this.wait = 5 + Math.random() * 8;
  }
}

/** Little golden dots around the hives. */
export class Bees {
  private m: THREE.InstancedMesh;
  private o = new THREE.Object3D();
  constructor(private hives: number) {
    this.m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffc43d' }), hives * 4);
    this.m.frustumCulled = false;
    scene.add(this.m);
  }
  tick(now: number): void {
    for (let i = 0; i < this.m.count; i++) {
      const [x, z] = HIVES[i % this.hives], a = now * (1.3 + (i % 5) * 0.23) * (i % 2 ? 1 : -1) + i * 1.9, r = 0.5 + Math.sin(now * 0.8 + i * 2.3) * 0.28;
      this.o.position.set(x + Math.cos(a) * r, 0.75 + Math.sin(now * 2.1 + i) * 0.32, z + 0.15 + Math.sin(a) * r);
      this.o.updateMatrix();
      this.m.setMatrixAt(i, this.o.matrix);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
  leave(): void { scene.remove(this.m); this.m.dispose(); }
}

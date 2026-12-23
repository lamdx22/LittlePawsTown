// The townsfolk: painted parts per animal, moved by hand-written motion (no skeleton needed).
import * as THREE from 'three';
import { hasModel, make, model } from './assets';
import { collide, floor, scene } from './world';

export type Pose = 'none' | 'dig' | 'water' | 'fish' | 'cheer' | 'talk' | 'stir';

export class Actor {
  readonly g = new THREE.Group();
  readonly pos = this.g.position;
  heading = 0;
  speed = 0;
  pose: Pose = 'none';
  /** seconds the pose has been held */
  t = 0;
  /** top of the head and hat above the ground, where a bubble may float */
  readonly top: number;
  private walk = 0;
  private blink = 1 + Math.random() * 4;
  private seed = Math.random() * 9;
  private part: Record<string, THREE.Group> = {};
  private rest: Record<string, THREE.Vector3> = {};
  private tools: Record<string, THREE.Group> = {};

  constructor(readonly kind: string, x: number, z: number, scale = 1) {
    for (const p of ['body', 'head', 'armL', 'armR', 'legL', 'legR']) {
      const o = make(`${kind}_${p}`);
      o.position.copy(model(`${kind}_${p}`).pivot);
      this.rest[p] = o.position.clone();
      this.part[p] = o;
      this.g.add(o);
    }
    this.top = new THREE.Box3().setFromObject(this.g).max.y * scale;
    // eyes ride on the head and the tail on the body; the first cast has neither as a part of its own
    for (const [p, on] of [['eyes', 'head'], ['tail', 'body']] as const) {
      const name = `${kind}_${p}`;
      if (!hasModel(name)) continue;
      const o = make(name, undefined, p === 'tail');
      o.position.copy(model(name).pivot).sub(this.rest[on]);
      this.part[p] = o;
      this.part[on].add(o);
    }
    this.g.scale.setScalar(scale);
    this.pos.set(x, 0, z);
    scene.add(this.g);
  }

  tool(name: string): void {
    for (const k of Object.keys(this.tools)) this.tools[k].visible = k === name;
    if (!name || this.tools[name]) return;
    const o = make(name);
    // the hand hangs 0.24 below the shoulder
    o.position.set(-0.06, -0.26, 0.05);
    if (name === 'can') { o.scale.setScalar(1.15); o.rotation.x = 1.4; }
    if (name === 'rod') o.rotation.x = 1.2;
    this.tools[name] = o;
    this.part.armR.add(o);
  }

  strike(pose: Pose): void { this.pose = pose; this.t = 0; }

  face(x: number, z: number): void { this.heading = Math.atan2(x - this.pos.x, z - this.pos.z); }

  /** Step along (dx, dz), sliding around whatever is in the way. */
  move(dx: number, dz: number, speed: number, dt: number): void {
    const l = Math.hypot(dx, dz);
    if (l < 1e-3) { this.speed = 0; return; }
    this.heading = Math.atan2(dx, dz);
    this.pos.x += (dx / l) * speed * dt;
    this.pos.z += (dz / l) * speed * dt;
    collide(this.pos, 0.3);
    this.speed = speed;
  }

  update(dt: number, now: number): void {
    const p = this.part, r = this.rest;
    this.t += dt;
    const d = Math.atan2(Math.sin(this.heading - this.g.rotation.y), Math.cos(this.heading - this.g.rotation.y));
    this.g.rotation.y += d * Math.min(1, dt * 11);
    this.pos.y += (floor(this.pos.x, this.pos.z) - this.pos.y) * Math.min(1, dt * 14);

    const go = Math.min(1, this.speed / 2.4);
    this.walk += dt * (5.2 + this.speed * 1.9) * (go > 0 ? 1 : 0);
    if (go === 0) this.walk *= Math.max(0, 1 - dt * 12);
    const s = Math.sin(this.walk), hop = Math.abs(Math.cos(this.walk)) * 0.07 * go;
    const breathe = Math.sin(now * 2.1 + this.seed) * 0.012;

    let armL = -s * 0.85 * go, armR = s * 0.85 * go, spreadL = 0.1, spreadR = 0.1;
    let bow = 0.07 * go, lift = hop, nod = Math.sin(now * 0.9 + this.seed) * 0.04, tilt = Math.sin(now * 0.63 + this.seed * 2) * 0.05;
    const q = this.t;
    switch (this.pose) {
      case 'dig': { const k = Math.sin(Math.min(1, q / 0.36) * Math.PI); armL = armR = -1.25 * k; bow = 0.55 * k; nod = 0.12 * k; break; }
      case 'water': { const k = Math.min(1, q / 0.14); armR = -1.35 * k; bow = 0.14 * k; spreadR = 0; nod = 0.18 * k; break; }
      case 'fish': { const cast = q < 0.45 ? Math.sin((q / 0.45) * Math.PI) * 1.3 : 0; armR = -1.0 - cast; armL = -0.8; spreadL = -0.35; break; }
      case 'cheer': { lift = Math.abs(Math.sin(q * 6.5)) * 0.24; armL = armR = -2.75 + Math.sin(q * 13) * 0.2; spreadL = spreadR = 0.35; nod = -0.14; break; }
      case 'talk': { armR = -0.55 + Math.sin(q * 6) * 0.25; nod = Math.sin(q * 7) * 0.06; break; }
      case 'stir': { armR = -1.25 + Math.sin(q * 7) * 0.2; spreadR = Math.cos(q * 7) * 0.3; bow = 0.12; break; }
    }
    p.body.position.y = r.body.y + lift;
    p.body.rotation.set(bow, 0, s * 0.05 * go);
    p.body.scale.set(1 - breathe, 1 + breathe * 1.6, 1 - breathe);
    const lean = Math.sin(bow) * 0.44, drop = (1 - Math.cos(bow)) * 0.44;
    p.head.position.set(0, r.head.y + lift + breathe - drop, r.head.z + lean);
    p.head.rotation.set(nod + bow * 0.5, 0, tilt + s * 0.05 * go);
    for (const [k, rot, spread, side] of [['armL', armL, spreadL, 1], ['armR', armR, spreadR, -1]] as const) {
      p[k].position.set(r[k].x, r[k].y + lift - drop * 0.8, r[k].z + lean * 0.85);
      p[k].rotation.set(rot, 0, side * spread);
    }
    if (p.eyes) {
      this.blink -= dt;
      if (this.blink < -0.14) this.blink = Math.random() < 0.2 ? 0.12 : 2 + Math.random() * 3.5;     // now and then twice
      const shut = this.blink < 0 ? Math.sin((-this.blink / 0.14) * Math.PI) : 0;
      p.eyes.scale.y = 1 - 0.92 * Math.min(1, shut * 1.4);
    }
    if (p.tail) {
      const glad = this.pose === 'cheer' ? 1 : this.pose === 'talk' ? 0.6 : 0;
      p.tail.rotation.set(Math.sin(now * 1.3 + this.seed) * 0.06, Math.sin(now * (glad ? 13 : 2.2 + go * 5) + this.seed) * (0.16 + 0.1 * go + 0.25 * glad), 0);
    }
    p.legL.rotation.x = s * 0.75 * go;
    p.legR.rotation.x = -s * 0.75 * go;
    p.legL.position.y = r.legL.y + Math.max(0, -s) * 0.05 * go + (this.pose === 'cheer' ? lift : 0);
    p.legR.position.y = r.legR.y + Math.max(0, s) * 0.05 * go + (this.pose === 'cheer' ? lift : 0);
  }
}

// The townsfolk: painted parts per animal, moved by hand-written motion (no skeleton needed).
import * as THREE from 'three';
import { clothed, hasModel, make, model } from './assets';
import { collide, floor, scene } from './world';

export type Pose = 'none' | 'dig' | 'water' | 'fish' | 'cheer' | 'talk' | 'stir' | 'sit' | 'ride' | 'sweep' | 'hammer' | 'paint' | 'knit' | 'skim' | 'post' | 'gaze' | 'carry' | 'kick' | 'net' | 'toast' | 'hide';
/** Hammer blows in a second: four of them, then two beats to look at it. */
export const BLOWS = { rate: 1.7, of: 6, hit: 4 };
/** Tools that point the same way whatever the arm does: how far each is tipped, how large it is for a paw, how far in front of it, and whether it is held by its other end. */
const STEADY: Record<string, { tip?: number; size?: number; reach?: number; turned?: true }> = { broom: { reach: 0.11 }, hammer: {}, brush: { tip: -0.25 }, knitting: { tip: -0.12 }, landingnet: { tip: -0.46, size: 0.9, reach: 0.72, turned: true }, letter: { tip: -0.2, size: 0.55 }, bugnet: { reach: 0.06 }, marshstick: { tip: -0.28, size: 1.3, reach: 0.05 } };
const GRIP = new THREE.Vector3(-0.06, -0.26, 0.05), hand = new THREE.Euler(), arm = new THREE.Quaternion(), out = new THREE.Vector3();

export class Actor {
  readonly g = new THREE.Group();
  readonly pos = this.g.position;
  heading = 0;
  speed = 0;
  pose: Pose = 'none';
  /** what they do when they do nothing: on a bicycle that is riding it */
  gait: Pose = 'none';
  /** how far their feet are above the ground */
  perch = 0;
  /** fast asleep, with closed eyes */
  asleep = false;
  /** `carry`: how far the can in their paw is tipped, from 0 to 1 */
  pour = 0;
  /** seconds the pose has been held */
  t = 0;
  /** which animal, and the colours of the clothes, as for `clothed` */
  kind = '';
  turn = 0;
  /** top of the head and hat above the ground, where a bubble may float */
  top = 0;
  private walk = 0;
  private pedal = 0;
  private blink = 1 + Math.random() * 4;
  private seed = Math.random() * 9;
  private part: Record<string, THREE.Group> = {};
  private rest: Record<string, THREE.Vector3> = {};
  private tools: Record<string, THREE.Group> = {};
  private held = '';

  /** `turn`: the colours of the clothes, as for `clothed`. `set`: a place outside the town, and how high its ground is. */
  constructor(kind: string, x: number, z: number, readonly scale = 1, turn = 0, private readonly set?: { on: THREE.Object3D; y: number }) {
    this.g.scale.setScalar(scale);
    this.pos.set(x, set?.y ?? 0, z);
    this.become(kind, turn);
    (set?.on ?? scene).add(this.g);
    if (!set) Actor.all.add(this);
  }
  /** Everybody there is, for whoever has to stop for them. */
  static readonly all = new Set<Actor>();
  leave(): void { this.g.removeFromParent(); Actor.all.delete(this); }
  /** Be somebody else from now on, on the same spot. `hat`: what they wear on the head takes the colours, too. */
  become(kind: string, turn = 0, hat = true): void {
    const { held } = this;
    this.g.clear();
    this.part = {};
    this.tools = {};
    this.kind = kind;
    this.turn = turn;
    const dress = (o: THREE.Group, p: string): void => { if (turn && (hat || p !== 'head')) (o.children[0] as THREE.Mesh).geometry = clothed(kind, p, turn)!; };
    for (const p of ['body', 'head', 'armL', 'armR', 'legL', 'legR']) {
      const o = make(`${kind}_${p}`);
      dress(o, p);
      o.position.copy(model(`${kind}_${p}`).pivot);
      this.rest[p] = o.position.clone();
      this.part[p] = o;
      this.g.add(o);
    }
    this.top = new THREE.Box3().setFromObject(this.g).max.y - this.pos.y;
    // eyes ride on the head and the tail on the body; the first cast has neither as a part of its own
    for (const [p, on] of [['eyes', 'head'], ['tail', 'body']] as const) {
      const name = `${kind}_${p}`;
      if (!hasModel(name)) continue;
      const o = make(name, undefined, p === 'tail');
      if (p === 'tail') dress(o, p);
      o.position.copy(model(name).pivot).sub(this.rest[on]);
      this.part[p] = o;
      this.part[on].add(o);
    }
    this.tool(held);
  }
  /** Sit down on something `seat` metres high; `pose` ride: on a saddle. */
  sit(seat: number, pose: 'sit' | 'ride' = 'sit'): void {
    this.perch = seat - this.rest.legL.y * this.scale + 0.03;
    this.gait = pose;
    this.strike('none');
  }
  stand(): void { this.perch = 0; this.gait = 'none'; this.strike('none'); }

  tool(name: string): void {
    this.held = name;
    for (const k of Object.keys(this.tools)) this.tools[k].visible = k === name;
    if (!name || this.tools[name]) return;
    const o = make(name);
    // the hand hangs 0.24 below the shoulder; every tool has its grip at its origin
    o.position.copy(GRIP);
    if (name.startsWith('can')) o.scale.setScalar(1.12);
    if (name === 'rod') o.rotation.x = 1.2;
    o.scale.multiplyScalar(STEADY[name]?.size ?? 1);
    this.tools[name] = o;
    this.part.armR.add(o);
  }

  /** Where a point of the tool in hand is in the world; null when the paws are empty. */
  toolPoint(x: number, y: number, z: number): THREE.Vector3 | null {
    return this.held ? this.tools[this.held].localToWorld(new THREE.Vector3(x, y, z)) : null;
  }

  strike(pose: Pose): void { this.pose = pose === 'none' ? this.gait : pose; this.t = 0; }

  face(x: number, z: number): void { this.heading = Math.atan2(x - this.pos.x, z - this.pos.z); }

  /** Step along (dx, dz), sliding around whatever is in the way. */
  move(dx: number, dz: number, speed: number, dt: number): void {
    const l = Math.hypot(dx, dz);
    if (l < 1e-3) { this.speed = 0; return; }
    this.heading = Math.atan2(dx, dz);
    this.pos.x += (dx / l) * speed * dt;
    this.pos.z += (dz / l) * speed * dt;
    if (!this.set) collide(this.pos, 0.3);
    this.speed = speed;
  }

  update(dt: number, now: number): void {
    const p = this.part, r = this.rest;
    this.t += dt;
    const d = Math.atan2(Math.sin(this.heading - this.g.rotation.y), Math.cos(this.heading - this.g.rotation.y));
    this.g.rotation.y += d * Math.min(1, dt * 11);
    this.pos.y += ((this.set?.y ?? floor(this.pos.x, this.pos.z)) + this.perch - this.pos.y) * Math.min(1, dt * 14);

    const seated = this.pose === 'sit' || this.pose === 'ride' || this.perch > 0.1;
    const go = seated ? 0 : Math.min(1, this.speed / 2.4);
    if (this.pose === 'ride') this.pedal += dt * this.speed * 2.1;
    this.walk += dt * (5.2 + this.speed * 1.9) * (go > 0 ? 1 : 0);
    if (go === 0) this.walk *= Math.max(0, 1 - dt * 12);
    const s = Math.sin(this.walk), hop = Math.abs(Math.cos(this.walk)) * 0.07 * go;
    const breathe = Math.sin(now * 2.1 + this.seed) * 0.012;

    let armL = -s * 0.85 * go, armR = s * 0.85 * go, spreadL = 0.1, spreadR = 0.1;
    let swing = 0, tip = 0, leg = 0;
    let bow = 0.07 * go, lift = hop, nod = Math.sin(now * 0.9 + this.seed) * 0.04, tilt = Math.sin(now * 0.63 + this.seed * 2) * 0.05;
    const q = this.t;
    switch (this.pose) {
      case 'dig': { const k = Math.sin(Math.min(1, q / 0.36) * Math.PI); armL = armR = -1.25 * k; bow = 0.55 * k; nod = 0.12 * k; break; }
      case 'water': { const k = Math.min(1, q / 0.14); armR = -1.35 * k; bow = 0.14 * k; spreadR = 0; nod = 0.18 * k; break; }
      // a can held out in front of them, whatever their feet do
      case 'carry': { armR = -0.92 - 0.42 * this.pour; armL *= 0.5; bow = 0.05 * go + 0.13 * this.pour; spreadR = 0; nod = 0.1 + 0.1 * this.pour; break; }
      case 'fish': { const cast = q < 0.45 ? Math.sin((q / 0.45) * Math.PI) * 1.3 : 0; armR = -1.0 - cast; armL = -0.8; spreadL = -0.35; break; }
      case 'cheer': { lift = Math.abs(Math.sin(q * 6.5)) * 0.24; armL = armR = -2.75 + Math.sin(q * 13) * 0.2; spreadL = spreadR = 0.35; nod = -0.14; break; }
      case 'talk': { armR = -0.55 + Math.sin(q * 6) * 0.25; nod = Math.sin(q * 7) * 0.06; break; }
      case 'sit': { armL = armR = -0.42; nod = Math.sin(now * 0.7 + this.seed) * 0.09; break; }
      case 'ride': { armL = armR = -1.18; bow = 0.2; spreadL = spreadR = 0.05; break; }
      // with both paws on the stick, from one side to the other
      case 'sweep': { const k = Math.sin(q * 3.1); armR = -1.2 + k * 0.1; armL = -1.35 - k * 0.1; spreadR = -0.3 + k * 0.12; spreadL = -0.62 - k * 0.12; swing = k * 0.42; tip = 0.2; bow = 0.12; tilt = -k * 0.05; nod = 0.12; break; }
      case 'hammer': {
        const beat = q * BLOWS.rate, u = beat % 1, up = Math.floor(beat) % BLOWS.of < BLOWS.hit ? (u < 0.62 ? Math.sin((u / 0.62) * Math.PI / 2) : 1 - ((u - 0.62) / 0.38) ** 2) : 0;
        armR = -1.36 - 0.72 * up; tip = -1.05 * up; spreadR = 0; armL = -1.05; spreadL = -0.3; bow = 0.14 - 0.06 * up; nod = 0.16; break;
      }
      case 'paint': { armR = -1.42 + Math.sin(q * 1.3) * 0.17; spreadR = 0.02 + Math.sin(q * 2.7) * 0.2 * (0.5 + 0.5 * Math.sin(q * 0.6)); armL = -0.35; nod = Math.sin(q * 0.8) * 0.07; tilt = Math.sin(q * 0.5) * 0.14; break; }
      case 'knit': { const k = Math.sin(q * 6.2); armR = -1.12 + k * 0.05; armL = -1.12 - k * 0.05; spreadL = spreadR = -0.06; swing = k * 0.05; nod = 0.17 + Math.sin(now * 0.7 + this.seed) * 0.05; break; }
      case 'skim': { armR = -1.25; armL = -1.35; spreadR = -0.2; spreadL = -0.45; swing = Math.sin(q * 1.2) * 0.45; bow = 0.14; nod = 0.12; break; }
      case 'post': { const k = Math.sin(Math.min(1, q / 1.5) * Math.PI); armR = -1.5 * k; spreadR = 0; bow = 0.16 * k; nod = 0.06 * k; break; }
      case 'gaze': { armL = armR = 0.28; nod = -0.3 + Math.sin(now * 0.8 + this.seed) * 0.04; tilt = Math.sin(now * 0.5 + this.seed) * 0.1; break; }
      case 'kick': { const k = Math.sin(Math.min(1, q / 0.36) * Math.PI); leg = -1.25 * k; bow = -0.12 * k; armL = -0.7 * k; armR = 0.6 * k; break; }
      // the net comes down from over the shoulder
      case 'net': { const k = Math.min(1, q / 0.24) ** 2; armR = -2.3 + 1.35 * k; tip = -1.25 + 1.6 * k; spreadR = 0; bow = 0.3 * k; nod = 0.14 * k; break; }
      case 'toast': { armR = -1.1 + Math.sin(now * 1.1 + this.seed) * 0.03; armL = -0.5; spreadR = 0; nod = 0.08 + Math.sin(now * 0.7 + this.seed) * 0.05; break; }
      // both paws over the eyes
      case 'hide': { armL = armR = -2.1; spreadL = spreadR = -0.55; bow = 0.16; nod = 0.16; break; }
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
      const shut = this.asleep ? 1 : this.blink < 0 ? Math.sin((-this.blink / 0.14) * Math.PI) : 0;
      p.eyes.scale.y = 1 - 0.92 * Math.min(1, shut * 1.4);
    }
    if (p.tail) {
      const glad = this.pose === 'cheer' ? 1 : this.pose === 'talk' ? 0.6 : 0;
      p.tail.rotation.set(Math.sin(now * 1.3 + this.seed) * 0.06, Math.sin(now * (glad ? 13 : 2.2 + go * 5) + this.seed) * (0.16 + 0.1 * go + 0.25 * glad), 0);
    }
    // a can hangs level until it is tipped, a spoon stands in the pot and ice cream stays in its cone, whatever the arm does
    const inHand = this.held && this.tools[this.held];
    if (inHand && this.held.startsWith('can')) inHand.rotation.x = -armR + 0.75 * (this.pose === 'carry' ? this.pour : this.pose === 'water' ? Math.min(1, Math.max(0, (q - 0.1) / 0.16)) : 0);
    if (inHand && (this.held === 'ladle' || this.held === 'icecream')) inHand.rotation.x = -armR;
    const steady = inHand && STEADY[this.held];
    if (steady) {
      // a broom swings like a pendulum, everything else from side to side
      hand.set((steady.tip ?? 0) + tip, this.held === 'broom' ? 0 : swing, this.held === 'broom' ? swing : 0);
      inHand.quaternion.setFromEuler(hand).premultiply(arm.copy(p.armR.quaternion).invert());
      if (steady.reach) inHand.position.copy(GRIP).add(out.set(0, 0, steady.reach).applyQuaternion(inHand.quaternion));
      if (steady.turned) inHand.rotateY(Math.PI);
    }
    const kick = this.pose === 'ride' ? Math.sin(this.pedal) * 0.5 : Math.sin(now * 1.7 + this.seed) * 0.08;
    p.legL.rotation.x = seated ? (this.pose === 'ride' ? -0.75 : -1.35) + kick : s * 0.75 * go;
    p.legR.rotation.x = seated ? (this.pose === 'ride' ? -0.75 : -1.35) - kick : -s * 0.75 * go + leg;
    p.legL.position.y = r.legL.y + Math.max(0, -s) * 0.05 * go + (this.pose === 'cheer' ? lift : 0);
    p.legR.position.y = r.legR.y + Math.max(0, s) * 0.05 * go + (this.pose === 'cheer' ? lift : 0);
  }
}

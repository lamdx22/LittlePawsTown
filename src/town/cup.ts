// A glass cup: layers of what was poured, what floats and lies in it, the lid and the straw. And the pots that pour into it.
import * as THREE from 'three';
import { make } from '../core/assets';

const H = 0.34, R0 = 0.098, R1 = 0.146, WALL = 0.9;
/** The whole cup is drawn this much larger. */
const SIZE = 1.2;
/** How high its rim is above the counter. */
export const RIM = H * SIZE;
const wide = (y: number): number => R0 + (R1 - R0) * (y / H);

export type Liquid = 'tea' | 'milk';
const COLOR = { tea: '#d07f37', milk: '#fff4e2', berry: '#f0476a', honey: '#f5ab2b' } as const;

interface Layer { kind: Liquid; n: number; m: THREE.Mesh; c: THREE.Color; drawn: number }
interface Bit { o: THREE.Object3D; kind: 'berry' | 'ice' | 'mint' | 'pearl' | 'honey'; x: number; z: number; y: number; v: number; spin: number }

const glass = new THREE.MeshPhysicalMaterial({ color: '#eefaff', transparent: true, opacity: 0.24, roughness: 0.08, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
const iceMat = new THREE.MeshPhysicalMaterial({ color: '#e6f8ff', transparent: true, opacity: 0.72, roughness: 0.15 });
const pearlMat = new THREE.MeshPhongMaterial({ color: '#4a2620', shininess: 90, specular: '#a98' });
const honeyMat = new THREE.MeshPhongMaterial({ color: COLOR.honey, shininess: 80, specular: '#fff2c0', transparent: true, opacity: 0.92 });
const iceGeo = new THREE.BoxGeometry(0.068, 0.068, 0.068), pearlGeo = new THREE.SphereGeometry(0.0155, 10, 8);

export class Cup {
  readonly g = new THREE.Group();
  private layers: Layer[] = [];
  private bits: Bit[] = [];
  /** 0: just poured, 1: all one colour */
  mixed = 0;
  lid = false;
  straw: 'none' | 'thin' | 'wide' = 'none';
  pearls = false;
  private lidO: THREE.Object3D;
  private strawO: Record<'thin' | 'wide', THREE.Object3D>;
  private line: THREE.Mesh;
  /** how the lid is on its way down, 1 to 0 */
  private lidFall = 0;
  private strawFall = 0;

  constructor() {
    const wallG = new THREE.LatheGeometry([[0.001, 0], [R0, 0], [R0, 0.004], [R1, H], [R1 + 0.006, H + 0.006], [R1 - 0.004, H + 0.006]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
    const wall = new THREE.Mesh(wallG, glass);
    wall.renderOrder = 6;
    wall.castShadow = true;
    // two soft streaks of light make it look like glass
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.02, H * 0.72), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.55, depthWrite: false }));
    streak.position.set(-0.083, H * 0.52, 0.1);
    streak.rotation.set(0.1, -0.6, 0.1);
    streak.renderOrder = 7;
    this.line = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: '#ff5a4a', transparent: true, depthTest: false }));
    this.line.rotation.x = Math.PI / 2;
    this.line.renderOrder = 8;
    this.line.scale.setScalar(0.1);
    this.g.scale.setScalar(SIZE);
    this.lidO = make('cuplid');
    this.strawO = { thin: make('thinstraw'), wide: make('widestraw') };
    for (const o of Object.values(this.strawO)) o.rotation.z = -0.1;
    this.g.add(wall, streak, this.line, this.lidO, this.strawO.thin, this.strawO.wide);
    this.tick(0, 0);
  }

  // ───────── what is in it ─────────
  amount(k: Liquid): number { return this.layers.reduce((n, l) => n + (l.kind === k ? l.n : 0), 0); }
  get full(): number { return this.layers.reduce((n, l) => n + l.n, 0); }
  many(k: Bit['kind']): number { return this.bits.filter((b) => b.kind === k).length; }
  get empty(): boolean { return !this.full && !this.bits.length; }

  pour(k: Liquid, n: number): void {
    n = Math.min(n, 0.96 - this.full);
    if (n <= 0) return;
    let l = this.layers[this.layers.length - 1];
    if (l?.kind !== k) {
      const c = new THREE.Color(COLOR[k]);
      const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhongMaterial({ color: c, shininess: 60, specular: '#443', transparent: true, opacity: k === 'tea' ? 0.86 : 0.96 }));
      m.renderOrder = this.layers.length;
      this.g.add(m);
      l = { kind: k, n: 0, m, c, drawn: -1 };
      this.layers.push(l);
      this.mixed = 0;
    }
    l.n += n;
  }
  /** Take some of it back, never more than there is. */
  sip(k: Liquid, n: number): void {
    for (let i = this.layers.length - 1; i >= 0 && n > 0; i--) {
      const l = this.layers[i];
      if (l.kind !== k) continue;
      const d = Math.min(n, l.n);
      l.n -= d;
      n -= d;
      if (l.n < 0.004) { l.m.removeFromParent(); this.layers.splice(i, 1); }
    }
  }
  /** Drop one in; one more than `most` takes them all out again. Returns how many there are now. */
  add(kind: 'berry' | 'ice' | 'mint' | 'honey', most: number): number {
    if (this.many(kind) >= most) { this.takeOut(kind); return 0; }
    const i = this.many(kind), a = i * 2.2 + (kind === 'ice' ? 0.6 : kind === 'mint' ? 1.4 : 2.6), r = kind === 'berry' ? 0.036 : i || kind === 'mint' ? 0.05 : 0.02;
    let o: THREE.Object3D;
    if (kind === 'ice') { o = new THREE.Mesh(iceGeo, iceMat); o.renderOrder = 5; }
    else if (kind === 'berry') { o = make('item_strawberry'); o.scale.setScalar(0.33); }
    else if (kind === 'mint') { o = make('mintleaf'); o.scale.setScalar(1.25); }
    else { o = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 12), honeyMat); o.scale.set(1.15, 0.36, 1.15); }
    this.drop(o, kind, Math.cos(a) * r, Math.sin(a) * r);
    return i + 1;
  }
  scoop(): void {
    this.pearls = !this.pearls;
    if (!this.pearls) { this.takeOut('pearl'); return; }
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, r = 0.0165 * Math.sqrt(i % 14);
      this.drop(new THREE.Mesh(pearlGeo, pearlMat), 'pearl', Math.cos(a) * r, Math.sin(a) * r, i * 0.012);
    }
  }
  private drop(o: THREE.Object3D, kind: Bit['kind'], x: number, z: number, late = 0): void {
    o.position.set(x, H + 0.22 + late * 4, z);
    o.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    if (kind === 'mint') o.rotation.set(0.2, Math.random() * 6, 0.15);
    if (kind === 'honey') o.rotation.set(0, 0, 0);
    this.g.add(o);
    this.bits.push({ o, kind, x, z, y: o.position.y, v: 0, spin: (Math.random() - 0.5) * 2 });
    this.mixed = 0;
  }
  private takeOut(kind: Bit['kind']): void {
    for (const b of this.bits) if (b.kind === kind) b.o.removeFromParent();
    this.bits = this.bits.filter((b) => b.kind !== kind);
  }
  close(on: boolean): void {
    if (on && !this.lid) this.lidFall = 1;
    this.lid = on;
    if (!on) this.straw = 'none';
  }
  put(s: 'thin' | 'wide'): void { this.straw = this.straw === s ? 'none' : s; this.strawFall = 1; }
  /** The colour it has, or would have, when everything is shaken together. */
  private blend(): THREE.Color {
    const c = new THREE.Color(0, 0, 0), q = new THREE.Color();
    let w = 0;
    const mix = (col: string, n: number): void => { q.set(col); c.r += q.r * n; c.g += q.g * n; c.b += q.b * n; w += n; };
    for (const l of this.layers) mix(COLOR[l.kind], l.n);
    mix(COLOR.berry, this.many('berry') * 0.3);
    mix(COLOR.honey, this.many('honey') * 0.22);
    return w ? c.multiplyScalar(1 / w) : c;
  }

  // ───────── how it looks ─────────
  /** `line`: where to pour to, out of 1; null for none. */
  tick(dt: number, now: number, line: number | null = null): void {
    let y = 0.006;
    const mix = this.blend(), top = this.full * H;
    for (const l of this.layers) {
      const h = l.n * H;
      if (Math.abs(l.drawn - (y + h)) > 1e-4 || l.m.userData.y !== y) {
        l.m.geometry.dispose();
        l.m.geometry = new THREE.CylinderGeometry(wide(y + h) * WALL, wide(y) * WALL, h, 36).translate(0, y + h / 2, 0);
        l.drawn = y + h;
        l.m.userData.y = y;
      }
      (l.m.material as THREE.MeshPhongMaterial).color.copy(l.c).lerp(mix, this.mixed);
      y += h;
    }
    for (const b of this.bits) {
      const rest = this.restOf(b, top);
      if (b.y > rest + 0.002) {
        b.v -= (b.y < top ? 0.5 : 3.4) * dt;
        if (b.y < top) b.v *= 1 - Math.min(1, dt * 6);
        b.y = Math.max(rest, b.y + b.v * dt);
        b.o.rotation.x += b.spin * dt * 3;
      } else { b.v = 0; b.y += (rest - b.y) * Math.min(1, dt * 6); }
      b.o.position.set(b.x, b.y + (b.kind === 'ice' || b.kind === 'mint' ? Math.sin(now * 2 + b.x * 60) * 0.003 : 0), b.z);
      b.o.visible = !(b.kind === 'honey' && this.mixed > 0.9);
      if (b.kind === 'honey') b.o.scale.setScalar(1.15 - this.mixed * 0.8).multiply(squash);
    }
    this.line.visible = line !== null;
    if (line !== null) {
      this.line.position.y = 0.006 + line * H;
      const r = wide(line * H) + 0.004;
      this.line.scale.set(r, r, 0.12);
      (this.line.material as THREE.MeshBasicMaterial).opacity = 0.7 + 0.3 * Math.sin(now * 6);
    }
    this.lidFall = Math.max(0, this.lidFall - dt * 4);
    this.strawFall = Math.max(0, this.strawFall - dt * 4);
    this.lidO.visible = this.lid;
    this.lidO.position.y = H + this.lidFall * 0.2;
    for (const k of ['thin', 'wide'] as const) {
      this.strawO[k].visible = this.straw === k;
      this.strawO[k].position.set(-0.03, 0.02 + this.strawFall * 0.3, 0);
    }
  }
  private restOf(b: Bit, top: number): number {
    const i = this.bits.filter((q) => q.kind === b.kind).indexOf(b);
    switch (b.kind) {
      case 'pearl': return 0.024 + Math.floor(i / 14) * 0.026;
      case 'honey': return 0.026 + i * 0.03;
      case 'berry': return Math.max(0.05 + (this.pearls ? 0.05 : 0), top > 0.12 ? Math.min(top - 0.03, 0.09 + i * 0.05) : 0.05);
      case 'mint': return Math.max(0.03, top + 0.004 + i * 0.006);
      case 'ice': return Math.max(0.045 + i * 0.03, top - 0.008 + (i === 2 ? 0.03 : 0));
    }
  }
}
const squash = new THREE.Vector3(1, 0.32, 1);

// ───────── the teapot and the milk jug ─────────
/** Where the tip of the spout is on each model, and how far it leans over to pour. */
const SPOUT: Record<Liquid, { tip: [number, number]; lean: number; side: number }> = { tea: { tip: [0.31, 0.245], lean: -0.62, side: 1 }, milk: { tip: [-0.12, 0.25], lean: 0.95, side: -1 } };
const Z = new THREE.Vector3(0, 0, 1), mouth = new THREE.Vector3(), over = new THREE.Vector3();
/** Tilts them over a cup and shows what runs out. All of it lies on `on`: the pots, the cup and the thin stream between them. */
export class Spouts {
  private readonly stream = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.008, 1, 10), new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.9, shininess: 60 }));
  private readonly tilt: Record<Liquid, number> = { tea: 0, milk: 0 };
  constructor(private readonly on: THREE.Object3D) { on.add(this.stream); this.stop(); }
  /** One moment of a pot. `held`: it is wanted over the cup at `cup`; `upright`: but nothing runs out of it. True once its spout is there. */
  lean(kind: Liquid, pot: THREE.Object3D, cup: THREE.Vector3, dt: number, held: boolean, upright = false): boolean {
    const { tip, lean, side } = SPOUT[kind], k = 1 - Math.exp(-dt * 11);
    this.tilt[kind] += ((held && !upright ? lean : 0) - this.tilt[kind]) * k;
    pot.rotation.z = this.tilt[kind];
    if (!held) return false;
    mouth.set(...tip, 0).applyAxisAngle(Z, this.tilt[kind]);
    over.set(cup.x - side * 0.02 - mouth.x, cup.y + RIM + 0.07 - mouth.y, cup.z);
    pot.position.lerp(over, k);
    return pot.position.distanceTo(over) < 0.09;
  }
  /** The stream from its spout down to what is in the cup already. */
  run(kind: Liquid, pot: THREE.Object3D, cup: Cup): void {
    const { tip, side } = SPOUT[kind], low = cup.g.position.y + 0.02 + cup.full * RIM;
    pot.updateMatrixWorld();
    const p = this.on.worldToLocal(pot.localToWorld(mouth.set(...tip, 0)));
    this.stream.visible = p.y > low + 0.01;
    this.stream.position.set(p.x + side * 0.012, (p.y + low) / 2, p.z);
    this.stream.scale.set(1, Math.max(0.01, p.y - low), 1);
    this.stream.material.color.set(COLOR[kind]);
  }
  stop(): void { this.stream.visible = false; }
}

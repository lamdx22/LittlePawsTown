// Little bits flying about: soil, drops, confetti, hearts of colour.
import * as THREE from 'three';
import { scene } from './world';

const N = 260;
const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial(), N);
mesh.frustumCulled = false;
interface Bit { p: THREE.Vector3; v: THREE.Vector3; life: number; max: number; s: number; g: number; flat: boolean }
const bits: Bit[] = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, max: 1, s: 0, g: 9, flat: false }));
let head = 0;
const o = new THREE.Object3D();
const c = new THREE.Color();
for (let i = 0; i < N; i++) mesh.setColorAt(i, c.set('#fff'));

export function initFx(): void { scene.add(mesh); }
/** Where they fly: in the town, or on a set of its own. */
export function fxIn(place: THREE.Object3D = scene): void { place.add(mesh); for (const b of bits) b.life = 0; }
export function burst(at: THREE.Vector3, colors: string[], n: number, k: { up?: number; out?: number; size?: number; life?: number; g?: number; y?: number; flat?: boolean; spread?: number } = {}): void {
  for (let i = 0; i < n; i++) {
    const b = bits[head], a = Math.random() * 6.28, r = (k.out ?? 1.2) * (0.3 + Math.random() * 0.7), w = k.spread ?? 0.15;
    b.p.set(at.x + (Math.random() - 0.5) * w * 2, at.y + (k.y ?? 0.2), at.z + (Math.random() - 0.5) * w * 2);
    b.v.set(Math.cos(a) * r, (k.up ?? 2.4) * (0.6 + Math.random() * 0.6), Math.sin(a) * r);
    b.life = b.max = (k.life ?? 0.7) * (0.7 + Math.random() * 0.5);
    b.s = (k.size ?? 0.06) * (0.6 + Math.random() * 0.7);
    b.g = k.g ?? 9;
    b.flat = !!k.flat;
    mesh.setColorAt(head, c.set(colors[(Math.random() * colors.length) | 0]));
    head = (head + 1) % N;
  }
  mesh.instanceColor!.needsUpdate = true;
}
export function tickFx(dt: number): void {
  for (let i = 0; i < N; i++) {
    const b = bits[i];
    if (b.life > 0) {
      b.life -= dt;
      b.v.y -= b.g * dt;
      if (b.flat) b.v.y = Math.max(b.v.y, -1.3);
      b.p.addScaledVector(b.v, dt);
      if (b.p.y < 0.03) { b.p.y = 0.03; b.v.set(0, 0, 0); }
    }
    const s = b.life > 0 ? b.s * Math.min(1, (b.life / b.max) * 2.5) : 0;
    o.position.copy(b.p);
    o.rotation.set(b.flat ? b.life * 7 : 0, b.life * 5, 0);
    o.scale.set(s, b.flat ? s * 0.15 : s, s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}
export const CONFETTI = ['#cf4a48', '#f0b83e', '#7a55a5', '#5a9bb5', '#86b444', '#f7ead0'];

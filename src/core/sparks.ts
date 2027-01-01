// Sparks: points of light that shine by themselves, over a fire and in the sky when a rocket bursts. All of them are one thing to draw.
import * as THREE from 'three';
import { scene } from './world';

const N = 1500, spots = new Float32Array(N * 3), tints = new Float32Array(N * 3), sizes = new Float32Array(N);
interface Spark { vx: number; vy: number; vz: number; life: number; max: number; size: number; fall: number; drag: number; blink: number }
const list: Spark[] = Array.from({ length: N }, () => ({ vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 0, fall: 0, drag: 0, blink: 0 }));
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(spots, 3).setUsage(THREE.DynamicDrawUsage));
geo.setAttribute('tint', new THREE.BufferAttribute(tints, 3).setUsage(THREE.DynamicDrawUsage));
geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1).setUsage(THREE.DynamicDrawUsage));
const high = { value: 800 };
const points = new THREE.Points(geo, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uHigh: high },
  vertexShader: `attribute vec3 tint; attribute float size; uniform float uHigh; varying vec3 c;
    void main() { c = tint; vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = max(1.5, size * projectionMatrix[1][1] * uHigh / -p.z); }`,
  // a white heart, and the colour around it
  fragmentShader: 'varying vec3 c; void main() { float d = max(0., 1. - 2. * length(gl_PointCoord - .5)); gl_FragColor = vec4(c * (d * d * 1.3) + vec3(1., .96, .86) * max(c.r, max(c.g, c.b)) * pow(d, 6.) * .8, 1.); }',
}));
points.frustumCulled = false;
points.visible = false;

let n = 0;
/** One spark at (x, y, z), flying with (vx, vy, vz). `size` in metres. `drag`: how soon it comes to a stop. `blink`: how wildly it twinkles, 0 to 1. */
export function spark(at: THREE.Vector3, vx: number, vy: number, vz: number, tint: THREE.Color, size: number, life: number, k: { fall?: number; drag?: number; blink?: number } = {}): void {
  // when there are too many the oldest one goes
  const i = n < N ? n++ : (Math.random() * N) | 0, s = list[i];
  spots.set([at.x, at.y, at.z], i * 3);
  tints.set([tint.r, tint.g, tint.b], i * 3);
  s.vx = vx; s.vy = vy; s.vz = vz; s.life = s.max = life; s.size = size; s.fall = k.fall ?? 0; s.drag = k.drag ?? 0; s.blink = k.blink ?? 0;
}
export function initSparks(): void { scene.add(points); }
export function tickSparks(dt: number, canvasHeight: number): void {
  points.visible = n > 0;
  if (!n) return;
  high.value = canvasHeight;
  for (let i = 0; i < n; i++) {
    const s = list[i], j = i * 3;
    if ((s.life -= dt) <= 0) {
      // the last one takes its place
      n--;
      list[i] = list[n]; list[n] = s;
      spots.copyWithin(j, n * 3, n * 3 + 3); tints.copyWithin(j, n * 3, n * 3 + 3);
      i--;
      continue;
    }
    const slow = Math.exp(-s.drag * dt);
    s.vx *= slow; s.vz *= slow; s.vy = s.vy * slow - s.fall * dt;
    spots[j] += s.vx * dt; spots[j + 1] = Math.max(0.03, spots[j + 1] + s.vy * dt); spots[j + 2] += s.vz * dt;
    const k = s.life / s.max;
    sizes[i] = s.size * Math.min(1, k * 2.2) * (1 - s.blink * Math.random() * (1 - k * 0.6));
  }
  for (const a of Object.values(geo.attributes)) (a as THREE.BufferAttribute).needsUpdate = true;
  geo.setDrawRange(0, n);
}

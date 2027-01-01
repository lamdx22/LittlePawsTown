// Light after dark: every lamp, lit window and fire in the town lays a warm pool around itself, and the player carries a little of it along.
// It is one small picture of the whole town from above that every painted surface looks itself up in, so a hundred lamps cost as much as one.
import * as THREE from 'three';
import { GROUND } from './map';

const STEP = 0.5, W = GROUND.w / STEP, D = GROUND.d / STEP, X0 = GROUND.x - GROUND.w / 2, Z0 = GROUND.z - GROUND.d / 2;
const pool = new Uint8Array(W * D), picture = new THREE.DataTexture(pool, W, D, THREE.RedFormat);
picture.magFilter = picture.minFilter = THREE.LinearFilter;
picture.unpackAlignment = 1;
picture.needsUpdate = true;

/** How dark it is, 0 to 1: at 0 nobody sees that a lamp is on. */
export const dark = { value: 0 };
/** Where the player is, seen from the camera. */
export const hero = { value: new THREE.Vector3(0, 0, -20) };
export const lampUniforms = { uLamps: { value: picture }, uDark: dark, uHero: hero };
const f = (n: number): string => n.toFixed(1);
/** Shader code: what it needs, and `lamplight(where on the ground, how high, seen from the camera)`. */
export const LAMPLIGHT = `
  uniform sampler2D uLamps; uniform float uDark; uniform vec3 uHero;
  float lamplight(vec2 at, float high, vec3 eye) {
    return uDark > 0. ? uDark * (texture2D(uLamps, (at - vec2(${f(X0)}, ${f(Z0)})) / vec2(${f(GROUND.w)}, ${f(GROUND.d)})).r * smoothstep(7., 1.8, high) + .2 * smoothstep(4.4, .4, distance(eye, uHero))) : 0.;
  }`;
/** The colour of it on a white wall. */
export const WARM = 'vec3(1.5, .98, .5)';

// ───────── halos around what shines ─────────
const MOST = 900;
const halo = new THREE.InstancedBufferGeometry();
halo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
halo.setIndex([0, 1, 2, 0, 2, 3]);
const spots = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
halo.setAttribute('spot', spots);
halo.instanceCount = 0;
/** They belong into the scene once; by day nobody draws them. */
export const halos = new THREE.Mesh(halo, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uDark: dark },
  vertexShader: `attribute vec4 spot; uniform float uDark; varying vec2 v; varying float k;
    void main() {
      vec4 p = viewMatrix * vec4(spot.xyz, 1.);
      v = position.xy; k = uDark * smoothstep(74., 40., -p.z);
      // a little towards the eye, or the lamp itself cuts through it
      p.xyz *= 1. - .35 / max(1., -p.z);
      p.xy += position.xy * spot.w;
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: 'varying vec2 v; varying float k; void main() { float d = max(0., 1. - length(v)); gl_FragColor = vec4(vec3(1., .74, .36) * (d * d * .55 + pow(d, 7.) * .5) * k, 1.); }',
}));
halos.frustumCulled = false;
halos.visible = false;

/** Something shines at (x, z), `reach` metres far; `strong` from 0 to 1. */
export function lightPool(x: number, z: number, reach: number, strong = 1): void {
  for (let j = Math.max(0, Math.ceil((z - reach - Z0) / STEP)); j < Math.min(D, (z + reach - Z0) / STEP); j++) for (let i = Math.max(0, Math.ceil((x - reach - X0) / STEP)); i < Math.min(W, (x + reach - X0) / STEP); i++) {
    const d = Math.hypot(X0 + (i + 0.5) * STEP - x, Z0 + (j + 0.5) * STEP - z) / reach;
    if (d >= 1) continue;
    // where two of them meet it gets lighter, but never glaring
    const k = j * W + i, was = pool[k] / 255, add = strong * (1 - d * d) ** 2;
    pool[k] = Math.round(255 * (1 - (1 - was) * (1 - add * 0.96)));
  }
  picture.needsUpdate = true;
}
export function addHalo(x: number, y: number, z: number, size: number): void {
  if (halo.instanceCount >= MOST) return;
  spots.setXYZW(halo.instanceCount++, x, y, z, size);
  spots.needsUpdate = true;
}

/** How far the light of these reaches, how strong it is, and how large the halo around the lamp. Houses are not here: what falls out of their windows follows from their size. */
const LAMPS: Record<string, [reach: number, strong: number, halo: number]> = {
  streetlamp: [5.6, 1, 1.15], lantern: [4.6, 0.95, 1.1], stonelantern: [3, 0.8, 0.8], lights: [3.4, 0.7, 0.5], farmgate: [4, 0.85, 0.7], seedstand: [3.4, 0.85, 0.55], station: [5.4, 0.9, 0.9], bridge: [6, 0.75, 0.7],
  campfire: [5.6, 1, 1.9], firering: [5.8, 0.72, 0], tent: [2.6, 0.7, 0.7], carousel: [6, 1, 0], wish3: [3, 0.8, 0], wish4: [3.6, 0.9, 0],
};
/** Stalls have a little lamp under the awning that is not a part of the model: how far up and to the front. */
const BULBS: Record<string, [up: number, front: number]> = { stall: [1.72, 0.3], stall2: [1.6, 0.3], stall3: [1.6, 0.3], teastand: [1.78, 0.3], flowercart: [1.66, 0.4], notice: [2, 0.5], caketable: [1.5, 0.3], bigfountain: [1.3, 0] };
export function bulb(name: string, x: number, y: number, z: number, turn: number): void {
  const b = BULBS[name];
  if (!b) return;
  const [up, front] = b, wide = name === 'bigfountain' ? 7 : 3.8, px = x + Math.sin(turn) * (front + 0.5), pz = z + Math.cos(turn) * (front + 0.5);
  lightPool(px, pz, wide, name === 'bigfountain' ? 0.5 : 0.8);
  for (const o of name === 'bigfountain' ? [] : [-0.75, 0.75]) addHalo(x + Math.sin(turn) * front + Math.cos(turn) * o, y + up, z + Math.cos(turn) * front - Math.sin(turn) * o, 0.6);
}
/** A model with something that glows was put up here: `glow` is the box around the part that does. */
export function lit(name: string, glow: THREE.BufferGeometry, x: number, y: number, z: number, turn: number, size: number): void {
  const lamp = LAMPS[name], box = (glow.computeBoundingBox(), glow.boundingBox!), mid = box.getCenter(new THREE.Vector3()), half = (box.max.x - box.min.x) / 2;
  const at = (lx: number, lz: number): [number, number] => [x + (lx * Math.cos(turn) + lz * Math.sin(turn)) * size, z + (lz * Math.cos(turn) - lx * Math.sin(turn)) * size];
  if (lamp) {
    const [reach, strong, round] = lamp;
    lightPool(...at(mid.x, mid.z), reach, strong);
    if (round) for (const o of half > 0.4 ? [-half, half] : [0]) { const [hx, hz] = at(mid.x + o * 0.86, mid.z); addHalo(hx, y + mid.y * size, hz, round); }
  } else if (half > 1) lightPool(...at(mid.x, box.max.z + 0.9), half + 2, 0.5);
}

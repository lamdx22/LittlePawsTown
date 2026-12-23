// The window on the town: renderer, camera, and pictures of the models for the UI.
import * as THREE from 'three';
import { hero, make, model } from './assets';
import { BOUNDS } from './map';
import { icons } from './ui';
import { SPAWN, scene, sun, thinMeadow } from './world';

const canvas = document.getElementById('game') as HTMLCanvasElement;
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.02;
export const camera = new THREE.PerspectiveCamera(34, 1, 1, 220);

let dpr = Math.min(window.devicePixelRatio || 1, 2);
const look = new THREE.Vector3().copy(SPAWN);
let dist = 20;
let intro = 0;
const SUN = new THREE.Vector3(-0.7, 0.92, 0.62).normalize();

export function resize(): void {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // keep about the same width of town in view whichever way the screen is held
  camera.fov = w >= h ? 34 : Math.min(50, 34 + (h / w - 1) * 18);
  dist = w >= h ? 17.5 : 19.5;
  camera.updateProjectionMatrix();
}
export function useShadows(): void {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
}
/** Start above the player and glide down. */
export function flyIn(): void { look.copy(SPAWN); intro = 1; }

export function moveCamera(dt: number, t: THREE.Vector3): void {
  const k = Math.min(1, dt * 4.5);
  look.x += (THREE.MathUtils.clamp(t.x, BOUNDS.x0 + 4.5, BOUNDS.x1 - 4.5) - look.x) * k;
  look.z += (THREE.MathUtils.clamp(t.z, BOUNDS.z0 + 3, BOUNDS.z1 - 2.5) - look.z) * k;
  intro = Math.max(0, intro - dt / 1.8);
  const e = intro * intro * (3 - 2 * intro);
  const d = dist * (1 + 0.45 * e), pitch = 0.6 - 0.13 * e;
  camera.position.set(look.x, 0.7 + Math.sin(pitch) * d, look.z + Math.cos(pitch) * d);
  camera.lookAt(look.x, 0.9 + e * 1.5, look.z - 0.6);
  camera.updateMatrixWorld();
  hero.value.set(t.x, 0.75, t.z).applyMatrix4(camera.matrixWorldInverse);
  // the shadow map moves in whole texels, so edges do not crawl
  const s = 38 / 2048 * 8;
  sun.target.position.set(Math.round(look.x / s) * s, 0, Math.round((look.z - 3) / s) * s);
  sun.position.copy(sun.target.position).addScaledVector(SUN, 34);
}

let shade = false;
let slow = 0;
let frames = 0;
/** How long a frame takes, on average. */
let pace = 0;
/** The pace before pixels were last taken away; 0: never. */
let before = 0;
const sharp = dpr;
let givenUp = false;
/** `raw`: seconds since the last frame. */
export function render(raw: number): void {
  // shadows are redrawn every other frame: nobody sees it, and it halves their cost
  if ((shade = !shade)) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  // a phone that cannot keep up gets fewer pixels and thinner grass
  if (givenUp || raw >= 0.25) return;
  pace = pace ? pace + (raw - pace) * 0.05 : raw;
  if (++frames <= 40) return;
  slow = Math.max(0, slow + (raw > 0.027 ? 1 : -0.6));
  if (slow <= 45) return;
  if (before && pace > before * 0.93) {
    // it did not help: the screen itself runs at 30 a second (battery saver), so have the full picture back
    givenUp = true;
    dpr = sharp;
    thinMeadow(1);
  } else if (dpr > 0.9 || !before) {
    before = pace;
    dpr = Math.max(Math.min(0.9, sharp), dpr * 0.82);
    thinMeadow(0.67);
  } else return;
  slow = frames = 0;
  resize();
}

// ───────── pictures for the UI ─────────
const studio = new THREE.Scene();
studio.add(new THREE.HemisphereLight('#ffffff', '#b8a888', 2.1));
const lamp = new THREE.DirectionalLight('#fff3d8', 2.6);
lamp.position.set(-2, 4, 5);
studio.add(lamp);
const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);

/** The whole town from straight above, `w` pixels wide; `hide` stays out of the picture. */
export function aerial(w: number, hide: THREE.Object3D[]): string {
  const bw = BOUNDS.x1 - BOUNDS.x0 + 4, bd = BOUNDS.z1 - BOUNDS.z0 + 6;
  const cx = (BOUNDS.x0 + BOUNDS.x1) / 2, cz = (BOUNDS.z0 + BOUNDS.z1) / 2 - 1;
  const cam = new THREE.OrthographicCamera(-bw / 2, bw / 2, bd / 2, -bd / 2, 1, 120);
  cam.position.set(cx, 60, cz);
  cam.up.set(0, 0, -1);
  cam.lookAt(cx, 0, cz);
  const fog = scene.fog, seen = hide.map((o) => o.visible);
  scene.fog = null;
  for (const o of hide) o.visible = false;
  const shadows = renderer.shadowMap.enabled, h = hero.value.clone();
  hero.value.set(0, 0, 1e4);
  renderer.setPixelRatio(1);
  renderer.setSize(w, Math.round((w * bd) / bw), false);
  renderer.shadowMap.enabled = false;
  renderer.render(scene, cam);
  const url = canvas.toDataURL('image/jpeg', 0.86);
  renderer.shadowMap.enabled = shadows;
  hero.value.copy(h);
  hide.forEach((o, i) => { o.visible = seen[i]; });
  scene.fog = fog;
  resize();
  return url;
}
/** Where (x, z) is on that picture, from 0 to 1 across and down; and back. */
const PIC = { x: BOUNDS.x0 - 2, z: BOUNDS.z0 - 4, w: BOUNDS.x1 - BOUNDS.x0 + 4, d: BOUNDS.z1 - BOUNDS.z0 + 6 };
export const toMap = (x: number, z: number): [number, number] => [(x - PIC.x) / PIC.w, (z - PIC.z) / PIC.d];
export const fromMap = (u: number, v: number): [number, number] => [PIC.x + u * PIC.w, PIC.z + v * PIC.d];

/** Draw some models into `icons[id]`, seen from the angle (yaw, pitch). For use in a module's `icons`. */
export function shot(id: string, parts: string[], yaw = 0.5, pitch = 0.45): void {
  renderer.setPixelRatio(1);
  renderer.setSize(160, 160, false);
  renderer.setClearColor(0, 0);
  const g = new THREE.Group();
  for (const p of parts) { const m = make(p); m.position.copy(model(p).pivot); g.add(m); }
  studio.add(g);
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3());
  const d = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  eye.position.copy(c).addScaledVector(d, 20);
  eye.lookAt(c);
  eye.updateMatrixWorld();
  // fit the eight corners of the box
  let r = 0;
  for (let i = 0; i < 8; i++) {
    const q = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(eye.matrixWorldInverse);
    r = Math.max(r, Math.abs(q.x), Math.abs(q.y));
  }
  r *= 0.97;
  eye.left = eye.bottom = -r;
  eye.right = eye.top = r;
  eye.updateProjectionMatrix();
  renderer.render(studio, eye);
  icons[id] = canvas.toDataURL('image/png');
  studio.remove(g);
}

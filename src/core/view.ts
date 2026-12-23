// The window on the town: renderer, camera, and pictures of the models for the UI.
import * as THREE from 'three';
import { make, model } from './assets';
import { icons } from './ui';
import { SPAWN, scene, sun } from './world';

const canvas = document.getElementById('game') as HTMLCanvasElement;
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.02;
export const camera = new THREE.PerspectiveCamera(34, 1, 1, 220);

let dpr = Math.min(window.devicePixelRatio || 1, 2);
const look = new THREE.Vector3().copy(SPAWN);
let dist = 20;
let intro = 0;
const SUN = new THREE.Vector3(-0.62, 1.05, 0.72).normalize();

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
  look.x += (THREE.MathUtils.clamp(t.x, -17.5, 17.5) - look.x) * k;
  look.z += (THREE.MathUtils.clamp(t.z, -7.5, 12) - look.z) * k;
  intro = Math.max(0, intro - dt / 1.8);
  const e = intro * intro * (3 - 2 * intro);
  const d = dist * (1 + 0.45 * e), pitch = 0.6 - 0.13 * e;
  camera.position.set(look.x, 0.7 + Math.sin(pitch) * d, look.z + Math.cos(pitch) * d);
  camera.lookAt(look.x, 0.9 + e * 1.5, look.z - 0.6);
  // the shadow map moves in whole texels, so edges do not crawl
  const s = 38 / 2048 * 8;
  sun.target.position.set(Math.round(look.x / s) * s, 0, Math.round((look.z - 3) / s) * s);
  sun.position.copy(sun.target.position).addScaledVector(SUN, 34);
}

let shade = false;
let slow = 0;
let frames = 0;
/** `raw`: seconds since the last frame. */
export function render(raw: number): void {
  // shadows are redrawn every other frame: nobody sees it, and it halves their cost
  if ((shade = !shade)) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  // a phone that cannot keep up gets fewer pixels
  if (raw >= 0.25 || ++frames <= 40) return;
  slow = Math.max(0, slow + (raw > 0.027 ? 1 : -0.6));
  if (slow > 45 && dpr > 0.9) { dpr = Math.max(0.9, dpr * 0.82); slow = frames = 0; resize(); }
}

// ───────── pictures for the UI ─────────
const studio = new THREE.Scene();
studio.add(new THREE.HemisphereLight('#ffffff', '#b8a888', 2.1));
const lamp = new THREE.DirectionalLight('#fff3d8', 2.6);
lamp.position.set(-2, 4, 5);
studio.add(lamp);
const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);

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

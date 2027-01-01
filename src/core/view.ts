// The window on the town: renderer, camera, and pictures of the models for the UI.
import * as THREE from 'three';
import { hero, make, model } from './assets';
import { BOUNDS } from './map';
import './palette';
import { icons } from './ui';
import { SPAWN, byDaylight, cullAround, floor, scene, sun, thinMeadow } from './world';

const canvas = document.getElementById('game') as HTMLCanvasElement;
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
// the tones of palette.ts
renderer.toneMapping = THREE.CustomToneMapping;
renderer.toneMappingExposure = 1.02;
export const camera = new THREE.PerspectiveCamera(34, 1, 1, 220);

let dpr = Math.min(window.devicePixelRatio || 1, 2);
const look = new THREE.Vector3().copy(SPAWN);
let dist = 20;
let intro = 0;
/** How long it takes to glide down, and where the camera looks before that, seen from the player. */
let glide = 1.8;
const first = new THREE.Vector3();
/** How high the ground is under what the camera follows. */
let ground = 0;
const SUN = new THREE.Vector3(-0.7, 0.92, 0.62).normalize();
/** The shadow map as the sun sees it: to the right, and up. */
const SUN_X = new THREE.Vector3(0, 1, 0).cross(SUN).normalize(), SUN_Y = new THREE.Vector3().crossVectors(SUN, SUN_X);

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
/** What lies over the foot of the screen, in pixels. Held flat there is little height: what the camera follows moves up into the middle of the rest. */
let covered = 0;
export function keepClear(px: number): void { covered = px; }
/** How far the picture has moved up by now, and for which size of the window. */
let lift = 0, lifted = '';
function makeWay(dt: number): void {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
  lift += ((w >= h ? covered / 2 : 0) - lift) * Math.min(1, dt * 3);
  if (Math.abs(lift) < 0.5) lift = 0;
  const now = `${w} ${h} ${lift.toFixed(1)}`;
  if (now === lifted) return;
  lifted = now;
  camera.setViewOffset(w, h, 0, lift, w, h);
}
const seen = new THREE.Frustum(), eyes = new THREE.Matrix4(), ball = new THREE.Sphere();
/** Is somebody on this spot in the picture, or within `room` metres of it? Further off than `FAINT` nobody makes out who it is. */
const FAINT = 42;
export function inSight(x: number, z: number, room = 2): boolean {
  if (Math.hypot(x - look.x, z - look.z) > FAINT) return false;
  seen.setFromProjectionMatrix(eyes.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  return seen.intersectsSphere(ball.set(new THREE.Vector3(x, 0.8, z), room));
}
/** Start above the player, or first look at `from`, and glide down. */
export function flyIn(seconds = 1.8, from: THREE.Vector3 = SPAWN): void { look.copy(SPAWN); first.subVectors(from, SPAWN); glide = seconds; intro = 1; }

let zoom = 1;
export function moveCamera(dt: number, t: THREE.Vector3, away = 1): void {
  zoom += (away - zoom) * Math.min(1, dt * 1.6);
  makeWay(dt);
  const k = Math.min(1, dt * 4.5);
  look.x += (THREE.MathUtils.clamp(t.x, BOUNDS.x0 + 4.5, BOUNDS.x1 - 4.5) - look.x) * k;
  look.z += (THREE.MathUtils.clamp(t.z, BOUNDS.z0 + 3, BOUNDS.z1 - 2.5) - look.z) * k;
  intro = Math.max(0, intro - dt / glide);
  const e = intro * intro * (3 - 2 * intro);
  const d = dist * zoom * (1 + 0.45 * e), pitch = 0.6 - 0.13 * e;
  ground += (Math.max(t.y, floor(t.x, t.z)) - ground) * Math.min(1, dt * 3);
  const x = look.x + first.x * e, z = look.z + first.z * e;
  camera.position.set(x, ground + 0.7 + Math.sin(pitch) * d, z + Math.cos(pitch) * d);
  camera.lookAt(x, ground + 0.9 + e * 1.5, z - 0.6);
  camera.updateMatrixWorld();
  cullAround(x, z - 8);
  hero.value.set(t.x, ground + 0.75, t.z).applyMatrix4(camera.matrixWorldInverse);
  // the shadow map moves in whole texels of its own, which lie aslant to the streets, so edges do not crawl
  const s = (sun.shadow.camera.right - sun.shadow.camera.left) / sun.shadow.mapSize.x, to = sun.target.position.set(look.x, 0, look.z - 3);
  const right = to.dot(SUN_X), up = to.dot(SUN_Y);
  to.addScaledVector(SUN_X, Math.round(right / s) * s - right).addScaledVector(SUN_Y, Math.round(up / s) * s - up);
  sun.position.copy(sun.target.position).addScaledVector(SUN, 34);
}

/** Shadows are drawn anew once in so many frames. */
let every = 2, turn = 0;
let slow = 0;
let frames = 0;
/** How long a frame takes, on average. */
let pace = 0;
/** The pace before pixels were last taken away; 0: never. */
let before = 0;
const sharp = dpr;
let givenUp = false;
/** Another sharpness, from the next picture on: a new size wipes the canvas, so never after drawing. */
let stale = false;
/** `raw`: seconds since the last frame. */
export function render(raw: number): void {
  if (stale) { stale = false; resize(); }
  // shadows are redrawn every other frame: nobody sees it, and it halves their cost
  if (++turn % every === 0) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  // a phone that cannot keep up gets fewer pixels, thinner grass and calmer shadows
  if (givenUp || raw >= 0.25) return;
  pace = pace ? pace + (raw - pace) * 0.05 : raw;
  if (++frames <= 40) return;
  slow = Math.max(0, slow + (raw > 0.027 ? 1 : -0.6));
  if (slow <= 45) return;
  if (before && pace > before * 0.93) {
    // it did not help: the screen itself runs at 30 a second (battery saver), so have the full picture back
    givenUp = true;
    dpr = sharp;
    every = 2;
    thinMeadow(1);
  } else if (dpr > 0.9 || !before) {
    before = pace;
    dpr = Math.max(Math.min(0.9, sharp), dpr * 0.82);
    thinMeadow(0.67);
    every = 3;
  } else return;
  slow = frames = 0;
  stale = true;
}

/** Something else instead of the town: a small scene that takes no such care. */
export function renderSet(set: THREE.Scene, eyes: THREE.Camera): void {
  renderer.shadowMap.needsUpdate = true;
  byDaylight(() => renderer.render(set, eyes));
}

/** What `eyes` see of a set inside a part of the screen, as a photograph `w` pixels wide. */
export function photograph(set: THREE.Scene, eyes: THREE.PerspectiveCamera, part: DOMRect, w: number): string {
  const h = Math.round((w * part.height) / part.width);
  eyes.setViewOffset(innerWidth, innerHeight, part.x, part.y, part.width, part.height);
  // twice as large, then made smaller: no jagged edges
  renderer.setPixelRatio(1);
  renderer.setSize(w * 2, h * 2, false);
  renderSet(set, eyes);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d')!.drawImage(canvas, 0, 0, w, h);
  eyes.clearViewOffset();
  resize();
  return c.toDataURL('image/jpeg', 0.82);
}

// ───────── pictures for the UI ─────────
const studio = new THREE.Scene();
studio.add(new THREE.HemisphereLight('#ffffff', '#b8a888', 2.1));
const lamp = new THREE.DirectionalLight('#fff3d8', 2.6);
lamp.position.set(-2, 4, 5);
studio.add(lamp);
const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);

/** Goes up whenever a building appears or goes, so that whoever keeps a picture of the city knows it is an old one. */
export const skyline = { v: 0 };
/** The whole city from straight above, `w` pixels wide; `hide` stays out of the picture. */
export function aerial(w: number, hide: THREE.Object3D[]): string {
  const bw = BOUNDS.x1 - BOUNDS.x0 + 4, bd = BOUNDS.z1 - BOUNDS.z0 + 6;
  const cx = (BOUNDS.x0 + BOUNDS.x1) / 2, cz = (BOUNDS.z0 + BOUNDS.z1) / 2 - 1;
  const cam = new THREE.OrthographicCamera(-bw / 2, bw / 2, bd / 2, -bd / 2, 1, 120);
  cam.position.set(cx, 60, cz);
  cam.up.set(0, 0, -1);
  cam.lookAt(cx, 0, cz);
  const seen = hide.map((o) => o.visible);
  cullAround(0, 0, true);
  for (const o of hide) o.visible = false;
  const shadows = renderer.shadowMap.enabled, h = hero.value.clone();
  hero.value.set(0, 0, 1e4);
  renderer.setPixelRatio(1);
  renderer.setSize(w, Math.round((w * bd) / bw), false);
  renderer.shadowMap.enabled = false;
  // from so high up the haze would hide everything; only the picture goes without, for the light of an hour colours it
  byDaylight(() => { const fog = scene.fog; scene.fog = null; renderer.render(scene, cam); scene.fog = fog; });
  const url = canvas.toDataURL('image/jpeg', 0.86);
  renderer.shadowMap.enabled = shadows;
  hero.value.copy(h);
  hide.forEach((o, i) => { o.visible = seen[i]; });
  resize();
  return url;
}
/** Where (x, z) is on that picture, from 0 to 1 across and down; and back. */
const PIC = { x: BOUNDS.x0 - 2, z: BOUNDS.z0 - 4, w: BOUNDS.x1 - BOUNDS.x0 + 4, d: BOUNDS.z1 - BOUNDS.z0 + 6 };
export const toMap = (x: number, z: number): [number, number] => [(x - PIC.x) / PIC.w, (z - PIC.z) / PIC.d];
export const fromMap = (u: number, v: number): [number, number] => [PIC.x + u * PIC.w, PIC.z + v * PIC.d];

/** Draw some models into `icons[id]`, seen from the angle (yaw, pitch). For use in a module's `icons`; `build` makes them in other colours. */
export function shot(id: string, parts: string[], yaw = 0.5, pitch = 0.45, build: (part: string) => THREE.Object3D = make): void {
  const g = new THREE.Group();
  for (const p of parts) { const m = build(p); m.position.copy(model(p).pivot); g.add(m); }
  snap(id, g, yaw, pitch);
}
/** The same for something that was put together by hand. */
export function snap(id: string, g: THREE.Object3D, yaw = 0.5, pitch = 0.45): void {
  renderer.setPixelRatio(1);
  renderer.setSize(256, 256, false);
  renderer.setClearColor(0, 0);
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
  // on a button or a page a picture is what one looks at: in full colour, without the tones of the town
  const tones = renderer.toneMapping;
  renderer.toneMapping = THREE.NeutralToneMapping;
  byDaylight(() => renderer.render(studio, eye));
  renderer.toneMapping = tones;
  icons[id] = canvas.toDataURL('image/png');
  studio.remove(g);
}
/** The same while the game is running. */
export function shotNow(...about: Parameters<typeof shot>): void { shot(...about); resize(); }
export function snapNow(...about: Parameters<typeof snap>): void { snap(...about); resize(); }

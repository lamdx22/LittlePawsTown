// Fingers, mouse and keys: drag to walk, tap to go somewhere, one button to act.
import * as THREE from 'three';
import { unlock } from './audio';
import { currentMode, flow, leaveMode } from './flow';
import { miniOpen, pressMini } from './mini';
import { control, goTo, primary } from './player';
import { closePanel, el, hudLayer, panelOpen } from './ui';
import { camera, renderer } from './view';
import { floor } from './world';

const canvas = renderer.domElement;
const keys = new Set<string>();
let stick: { id: number; x: number; y: number; dx: number; dy: number; t: number; e: HTMLElement | null } | null = null;

control.steer = () => {
  let dx = 0, dz = 0;
  if (stick?.e && Math.hypot(stick.dx, stick.dy) >= 0.18) { dx = stick.dx; dz = stick.dy; }
  if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) dz -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) dz += 1;
  return [dx, dz];
};
export function releaseKeys(): void { keys.clear(); control.holding = false; }

canvas.addEventListener('pointerdown', (e) => {
  unlock();
  if (!flow.playing || flow.paused || stick) return;
  const m = currentMode();
  if (m?.still) { m.press(); return; }
  if (m?.ride) return;
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: performance.now(), e: null };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!stick || e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.x, dy = e.clientY - stick.y;
  const l = Math.hypot(dx, dy);
  if (!stick.e && l > 12) {
    stick.e = el('div', { class: 'stick', style: `left:${stick.x}px;top:${stick.y}px` }, el('b'));
    hudLayer.prepend(stick.e);
  }
  if (!stick.e) return;
  const m = 46;
  if (l > m) { dx *= m / l; dy *= m / l; }
  stick.dx = dx / m;
  stick.dy = dy / m;
  (stick.e.firstChild as HTMLElement).style.transform = `translate(${dx}px, ${dy}px)`;
});
const ray = new THREE.Raycaster();
const hit = new THREE.Vector3();
const flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.25);
function lift(e: PointerEvent): void {
  if (!stick || e.pointerId !== stick.id) return;
  const tapped = !stick.e && e.type === 'pointerup' && performance.now() - stick.t < 450;
  stick.e?.remove();
  stick = null;
  if (!tapped || !flow.playing || flow.paused) return;
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
  if (!ray.ray.intersectPlane(flat, hit)) return;
  // the ground is not level everywhere: look again at the height one has hit
  for (let i = 0; i < 3; i++) ray.ray.at((floor(hit.x, hit.z) + 0.25 - ray.ray.origin.y) / ray.ray.direction.y, hit);
  goTo(hit.x, hit.z, ray.ray);
}
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);

const ACT = ['Space', 'KeyE', 'Enter'];
window.addEventListener('keydown', (e) => {
  if (e.repeat && e.code !== 'Space') return;
  unlock();
  if (e.code === 'Escape') { if (miniOpen()) return; if (currentMode()) leaveMode(); else if (flow.playing) closePanel(); return; }
  keys.add(e.code);
  if (!ACT.includes(e.code) || e.target instanceof HTMLButtonElement) return;
  e.preventDefault();
  if (e.repeat || flow.paused || pressMini(true) || !flow.playing || panelOpen()) return;
  control.holding = true;
  primary();
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (ACT.includes(e.code)) { control.holding = false; pressMini(false); }
});
window.addEventListener('blur', releaseKeys);
window.addEventListener('pointerup', () => { control.holding = false; });

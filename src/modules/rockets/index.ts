// A crate of rockets at the pond of the farm. After dark one lights them, one after the other, and whoever is about comes to look.
import * as THREE from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { between } from '../../core/clock';
import { FARM_POND, ROCKETS } from '../../core/farmland';
import { enterMode, flow, leaveMode } from '../../core/flow';
import { quick } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { me } from '../../core/player';
import { spark } from '../../core/sparks';
import { el } from '../../core/ui';
import { shot } from '../../core/view';
import { hemi, put, scene } from '../../core/world';
import { folk, hurry, idlers, say, sendOn, step } from '../../town/folk';
import type { Folk } from '../../town/folk';
import { befriend } from '../../town/friends';
import { happenings, mapPins } from '../../town/slots';
import { count } from '../../town/stats';
import { SHAPES } from './shapes';
import type { Shape } from './shapes';
import { vi } from './vi';

const HOURS: [number, number] = [19.5, 2];
/** Where a rocket is stuck into the ground, between the crate and the water. */
const PEG = { x: ROCKETS.x - 1.35, z: ROCKETS.z + 0.35 };
/** Seconds: the fuse, the way up, and until the next one can be lit. So many are in the air at a time. */
const FUSE = 0.85, UP = 1.05, PAUSE = 0.7, MOST = 4;
interface Rocket { o: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; t: number; shape: Shape }
const flying: Rocket[] = [], GOLD = new THREE.Color('#ffcf7a'), tint = new THREE.Color();
let turn = 0, flash = 0, wait = 0, showing = false;
const glare = new THREE.Color();

function lightOne(): void {
  if (wait > 0 || flying.length >= MOST) return;
  wait = PAUSE;
  const o = make('rocket', undefined, false), k = turn % 3;
  o.position.set(PEG.x - k * 0.34, 0, PEG.z + (k % 2) * 0.4);
  scene.add(o);
  flying.push({ o, from: o.position.clone(), to: new THREE.Vector3(FARM_POND.x + 3.5 + (Math.random() - 0.5) * 4.2, 6.1 + Math.random() * 1.5, FARM_POND.z - 1.2 + Math.random() * 1.6), t: 0, shape: SHAPES[turn++ % SHAPES.length] });
  me.face(o.position.x, o.position.z);
  me.strike('dig');
  sfx('fizz');
  count('rockets');
}
function open({ to, shape }: Rocket): void {
  // drawn so that it looks at us: the camera looks down at 0.6
  const DRAG = 2.3, tilt = 0.6, size = shape.size * DRAG;
  for (const [x, y, z] of shape.points) {
    tint.set(shape.tints[(Math.random() * shape.tints.length) | 0]);
    const k = size * (0.97 + Math.random() * 0.06), up = y * Math.cos(tilt) + z * Math.sin(tilt), out = z * Math.cos(tilt) - y * Math.sin(tilt);
    spark(to, x * k, up * k, out * k, tint, shape.long ? 0.3 : 0.36, (shape.long ? 2.3 : 1.5) + Math.random() * 0.5, { drag: DRAG, fall: shape.long ? 2 : 0.55, blink: shape.long ? 0.5 : 0.35 });
  }
  glare.set(shape.tints[0]);
  flash = 1;
  sfx('boom');
  const paw = shape === SHAPES[2];
  watchers.forEach((f, i) => { if (i === turn % watchers.length || paw) say(f, paw ? 'A paw!' : (['Ooooh!', 'Aaaah!', 'Again!'] as const)[(Math.random() * 3) | 0]); if (paw) { f.a.strike('cheer'); befriend(f.id, 1); } });
}
function rise(r: Rocket, dt: number): void {
  const { o, from, to } = r, was = r.t;
  r.t += dt;
  if (r.t < FUSE) { if (Math.random() < 0.7) spark(from.clone().setY(0.28), (Math.random() - 0.5) * 1.3, Math.random() * 1.1, (Math.random() - 0.5) * 1.3, GOLD, 0.12, 0.35, { fall: 3, blink: 0.6 }); o.rotation.z = Math.sin(r.t * 60) * 0.03; return; }
  if (was < FUSE) sfx('whoosh');
  const k = Math.min(1, (r.t - FUSE) / UP), e = 1 - (1 - k) ** 1.7;
  o.position.lerpVectors(from, to, e);
  o.position.x = from.x + (to.x - from.x) * k ** 1.5;
  o.rotation.z = Math.atan2(from.x - to.x, to.y) * k;
  for (let i = 0; i < 2; i++) spark(o.position, (Math.random() - 0.5) * 0.6, -1.4 - Math.random(), (Math.random() - 0.5) * 0.6, GOLD, 0.19, 0.55, { blink: 0.5 });
  if (k < 1) return;
  o.removeFromParent();
  flying.splice(flying.indexOf(r), 1);
  open(r);
}

// ───────── whoever comes to look ─────────
const watchers: Folk[] = [], STANDS: [number, number][] = [[47.6, 89.4], [46.6, 91.3], [48.9, 88.2]];
function invite(): void {
  const far = (f: Folk): number => Math.hypot(f.a.pos.x - PEG.x, f.a.pos.z - PEG.z);
  for (const [i, f] of idlers().sort((a, b) => far(a) - far(b)).slice(0, STANDS.length).entries()) {
    const [x, z] = STANDS[i];
    hurry(f, x, z, [[51, 84], [62.4, 82], [50.5, 80], [71, 79]]);
    sendOn(f, x, z, (q, dt) => {
      if (!showing) { const k = watchers.indexOf(q); if (k >= 0) watchers.splice(k, 1); return true; }
      if (!step(q, dt, 2.8)) return false;
      if (!watchers.includes(q)) { watchers.push(q); q.a.strike('gaze'); }
      q.a.face(FARM_POND.x, FARM_POND.z);
      if (q.a.pose === 'cheer' && q.a.t > 1.6) q.a.strike('gaze');
      return false;
    });
  }
}
function start(): void {
  showing = true;
  wait = 0;
  invite();
  const enough = el('div', { class: 'row' }, quick('btn plain', 'Enough', leaveMode, 'Enough'));
  enterMode({
    id: 'rockets', still: true, zoom: 1.22,
    press: lightOne,
    button: () => ({ img: 'rocket', text: 'Light one', off: wait > 0, extra: { sig: 'rockets', draw: () => enough } }),
    focus: () => new THREE.Vector3((PEG.x + FARM_POND.x) / 2 + 0.6, 2.4, ROCKETS.z + 0.6),
    tick() { if (me.pose === 'dig' && me.t > 0.4) { me.face(FARM_POND.x + 2, FARM_POND.z - 1); me.strike('gaze'); } },
    end() { showing = false; me.strike('none'); },
  });
  lightOne();
}

const AT = new THREE.Vector3(ROCKETS.x, 0, ROCKETS.z), dark = (): boolean => between(...HOURS);
export const rocketsModule: GameModule = {
  id: 'rockets',
  words: { vi },
  places: { rockets: { at: () => AT, front: 1.1, arrow: 1.7 } },
  icons() { shot('rocket', ['rocket'], 0.5, 0.2, (p) => { const g = new THREE.Group(), o = make(p, undefined, false); o.rotation.z = -0.5; g.add(o); return g; }); },
  init() {
    put('rocketbox', ROCKETS.x, ROCKETS.z, 0.25);
    setObstacles('rockets', [{ x: ROCKETS.x, z: ROCKETS.z, r: 0.55 }]);
    happenings.add({ name: 'Rockets over the pond', text: 'One after the other, as many as you like. One of them draws a paw', img: 'rocket', hours: HOURS, at: 'rockets' }, 11);
    mapPins.add(() => (dark() ? [{ x: ROCKETS.x, z: ROCKETS.z, img: 'rocket', name: 'Rockets over the pond' }] : []));
  },
  reset() { for (const r of flying) r.o.removeFromParent(); flying.length = watchers.length = 0; },
  tick(dt) {
    wait -= dt;
    for (const r of [...flying]) rise(r, dt);
    if (flash > 0) { flash = Math.max(0, flash - dt * 1.9); hemi.intensity += flash * 1.1; hemi.color.lerp(glare, flash * 0.5); }
    // whoever passes by looks up, too
    if (flash > 0.97 && flow.playing) for (const f of folk) if (!f.task && !f.busy && !f.a.perch && f.a.pose === 'none' && Math.hypot(f.a.pos.x - PEG.x, f.a.pos.z - PEG.z) < 16) f.a.strike('cheer');
  },
  acts: () => [dark() ? { key: 'rockets', at: AT, r: 1.7, img: 'rocket', text: 'Light the rockets', body: [0.9, 0.9] as [number, number], run: start } : { key: 'rockets', at: AT, r: 1.5, img: 'rocket', text: 'The rockets wait until dark', off: true, run() {} }],
};

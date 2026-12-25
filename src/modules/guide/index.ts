// Teaches the game while it is played: one tip at a time, with paw prints on the ground that lead to where it happens.
// A tip goes away once the thing is done, whoever thought of it.
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { currentMode, flow } from '../../core/flow';
import type { GameModule, Place } from '../../core/module';
import { place } from '../../core/module';
import { findPath } from '../../core/path';
import { me } from '../../core/player';
import { slice, touch } from '../../core/save';
import { hint, talking } from '../../core/talk';
import { button, closePanel, el, icon, openPanel, root } from '../../core/ui';

import { SPAWN, floor, scene } from '../../core/world';
import { has } from '../../town/bag';
import { lead } from '../../town/lead';
import { chapter } from '../../town/progress';
import { menuParts, prologue } from '../../town/slots';
import { count, stat } from '../../town/stats';
import { PAGES, STEPS, nameOf } from './data';
import type { Step } from './data';
import './style.css';

const guide = slice('guide', () => ({ on: true, /** steps that are done or were waved away */ past: [] as string[] }), { keep: true });

/** Learned, too old to matter, or impossible right now. */
const isPast = (s: Step): boolean => guide.past.includes(s.id) || chapter() > s.in + 1;
const fits = (s: Step): boolean => s.in <= chapter() && (!s.at || !!place(s.at));
function wave(s: Step): void { guide.past.push(s.id); touch(); }

/** The next thing to learn; what was done meanwhile is ticked off on the way. */
function nextStep(): Step | null {
  for (const s of STEPS) {
    if (isPast(s) || !fits(s)) continue;
    if (!s.done()) return s;
    if (s.id === shown) sfx('good');
    wave(s);
  }
  return null;
}

// ───────── paw prints ─────────
const PRINTS = 24, GAP = 0.68;
const print = ((): THREE.Texture => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  x.scale(2, 2);
  // a dark rim, so that they stand out on pale stones as well as on grass
  for (const [color, rim] of [['#8a5420', 3.6], ['#fff', 0]] as const) {
    const dot = (px: number, py: number, rx: number, ry: number): void => { x.beginPath(); x.ellipse(px, py, rx + rim, ry + rim, 0, 0, 7); x.fill(); };
    x.fillStyle = color;
    dot(32, 42, 15, 12); dot(12, 27, 6, 8); dot(25, 15, 6.5, 9); dot(39, 15, 6.5, 9); dot(52, 27, 6, 8);
  }
  return new THREE.CanvasTexture(c);
})();
const plane = new THREE.PlaneGeometry(0.58, 0.58).rotateX(-Math.PI / 2);
const trail = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ map: print, transparent: true, depthWrite: false, opacity: 1, color: '#ffffff' }), PRINTS);
trail.frustumCulled = false;
trail.renderOrder = 2;
const one = new THREE.Object3D(), tone = new THREE.Color(), GOLD = new THREE.Color('#ffe45c'), PALE = new THREE.Color('#fffbe6');
let spots: { x: number; z: number; a: number }[] = [];
let from = new THREE.Vector3(1e6, 0, 0);
let to = '';

function layTrail(p: Place | null): void {
  const at = p?.at();
  const far = at ? Math.hypot(at.x - me.pos.x, at.z + (p!.front ?? 1) - me.pos.z) : 0;
  if (!at || far < 2 || currentMode()) { spots = []; to = ''; return; }
  const key = `${at.x.toFixed(1)},${at.z.toFixed(1)}`;
  if (key === to && from.distanceTo(me.pos) < 0.7) return;
  to = key;
  from = me.pos.clone();
  spots = [];
  let x = me.pos.x, z = me.pos.z, left = 0.9;
  for (const q of findPath(me.pos, at.x, at.z + (p!.front ?? 1))) {
    const d = Math.hypot(q.x - x, q.z - z);
    if (d < 1e-3) continue;
    const ux = (q.x - x) / d, uz = (q.z - z) / d;
    for (let s = left; s < d && spots.length < PRINTS; s += GAP) {
      const side = spots.length % 2 ? 0.13 : -0.13;
      spots.push({ x: x + ux * s - uz * side, z: z + uz * s + ux * side, a: Math.atan2(-ux, -uz) });
      left = s + GAP - d;
    }
    if (d <= left) left -= d;
    x = q.x; z = q.z;
  }
}
function drawTrail(): void {
  trail.visible = spots.length > 0;
  if (!trail.visible) return;
  for (let i = 0; i < PRINTS; i++) {
    const s = spots[i];
    // a wave of light runs along them, towards the goal
    const lit = Math.max(0, Math.sin(flow.now * 4.5 - i * 0.55));
    const k = s ? (1 - (i / PRINTS) * 0.45) * (0.86 + lit * 0.3) : 0;
    if (s) { one.position.set(s.x, floor(s.x, s.z) + 0.2, s.z); one.rotation.y = s.a; }
    one.scale.set(k, 1, k);
    one.updateMatrix();
    trail.setMatrixAt(i, one.matrix);
    trail.setColorAt(i, tone.lerpColors(PALE, GOLD, lit));
  }
  trail.instanceMatrix.needsUpdate = true;
  trail.instanceColor!.needsUpdate = true;
}

// ───────── tips ─────────
let shown = '';
let look = 0;
let walked = 0;
let since = 0;
const was = SPAWN.clone();

function update(): void {
  // the title of the chapter and its opening go first
  const s = guide.on && flow.playing && since > 3 && !prologue.all().some((f) => f()) && !currentMode()?.ride ? nextStep() : null;
  shown = s?.id ?? '';
  root.dataset.guide = talking() ? '' : shown;
  lead.at = (s?.at && place(s.at)) || null;
  if (!s) { hint(null); return; }
  const mine = STEPS.filter((q) => q.in === s.in && (!q.at || place(q.at)));
  hint({ id: s.id, img: s.img, name: nameOf(s), text: s.text, step: [mine.indexOf(s) + 1, mine.length], skip: () => { wave(s); look = 0; } });
}

function openHelp(): void {
  openPanel('How to play', (b) => {
    const all = PAGES.filter((p) => !p.needs || place(p.needs)).map((p) => el('details', {}, el('summary', { class: 'item link' }, icon(p.img), el('b', {}, p.title), el('span', { class: 'row' })), el('p', {}, p.text)));
    // one at a time
    for (const d of all) d.addEventListener('toggle', () => { if (d.open) for (const q of all) if (q !== d) q.open = false; });
    b.append(el('div', { class: 'list help' }, ...all));
  }, { img: 'up_boots', tone: 'var(--leaf)', sub: 'Touch a line to read more', foot: () => [button('Keep playing', closePanel, 'main')] });
}

export const guideModule: GameModule = {
  id: 'guide',
  init() {
    scene.add(trail);
    menuParts.add(() => ({
      pages: [{ img: 'up_boots', name: 'How to play', open: openHelp }],
      switches: [{ name: 'Tips', on: () => guide.on, flip: () => { guide.on = !guide.on; touch(); look = 0; } }],
    }));
  },
  reset() { was.copy(me?.pos ?? SPAWN); walked = since = 0; look = 0; to = ''; },
  tick(dt) {
    if (flow.playing) since += dt;
    if (!stat('strolled')) {
      walked += Math.min(1, Math.hypot(me.pos.x - was.x, me.pos.z - was.z));
      was.copy(me.pos);
      if (walked > 2.2) count('strolled');
    }
    if (!stat('got_sugar') && has('sugar')) count('got_sugar');
    if ((look -= dt) <= 0) { look = 0.2; update(); layTrail(lead.at); }
    drawTrail();
  },
};

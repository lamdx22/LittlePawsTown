// Teaches the game while it is played: one tip at a time, with paw prints on the ground that lead to where it happens.
// A tip goes away once the thing is done, whoever thought of it.
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { currentMode, flow } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import type { GameModule, Place } from '../../core/module';
import { place } from '../../core/module';
import { findPath } from '../../core/path';
import { me } from '../../core/player';
import { slice, touch } from '../../core/save';
import { hint, talking } from '../../core/talk';
import { button, closePanel, coin, el, fly, icon, openPanel, root, toast } from '../../core/ui';
import { SPAWN, floor, scene } from '../../core/world';
import { addCoins, give, has } from '../../town/bag';
import { row, tick } from '../../town/cells';
import { lead } from '../../town/lead';
import { chapter } from '../../town/progress';
import { role } from '../../town/role';
import { menuParts, prologue } from '../../town/slots';
import { count, stat } from '../../town/stats';
import { PAGES, STEPS, nameOf } from './data';
import type { Step } from './data';
import { MISSIONS, SETTLED } from './missions';
import type { Mission } from './missions';
import { vi } from './vi';
import './style.css';
import { phrase } from '../../core/words';

const guide = slice('guide', () => ({ on: true, /** steps that are done or were waved away */ past: [] as string[], /** first days that brought a prize */ won: [] as string[], settled: false }), { keep: true });

/** Learned, too old to matter, or impossible right now. */
const isPast = (s: Step): boolean => guide.past.includes(s.id) || chapter() > s.in + 1;
const fits = (s: Step): boolean => s.in <= chapter() && (!s.at || !!place(s.at));
function wave(s: Step): void { guide.past.push(s.id); touch(); }

const missions = (): Mission[] => (MISSIONS[role.id] ?? Object.values(MISSIONS)[0]).filter((m) => (!m.at || place(m.at)) && (!m.needs || place(m.needs)));
const isMission = (s: Step): s is Mission => 'prize' in s;
/** What has just been done, while everybody is glad about it, and how long that takes. */
let glad: Mission | null = null, joy = 0;
const JOY = 1.7;

/** The next thing to learn; what was done meanwhile is ticked off on the way. */
function nextStep(): Step | null {
  for (const s of [...missions(), ...STEPS]) {
    // the first days end before the tips of a later chapter begin
    if (!isMission(s) && !guide.settled) settle();
    if (isPast(s) || !fits(s)) continue;
    if (!s.done()) return s;
    if (s.id === shown) sfx('good');
    wave(s);
    if (isMission(s)) { reward(s); if (s.id === shown) { glad = s; joy = JOY; return s; } }
  }
  return null;
}
function hand(id: string, n: number): void { if (id === 'coins') addCoins(n); else give(id, n); }
function reward(m: Mission): void {
  const [id, n] = m.prize;
  guide.won.push(m.id);
  hand(id, n);
  fly(`+${n}`, me.pos, id === 'coins' ? coin() : id);
}
/** All of them are over. Whoever had left them behind before there were any gets nothing for it. */
function settle(): void {
  guide.settled = true;
  touch();
  if (guide.won.length < missions().length / 2) return;
  hand('coins', SETTLED.coins);
  for (const [id, n] of SETTLED.gifts) hand(id, n);
  toast(SETTLED.text, 5200);
  sfx('win');
  burst(me.pos, CONFETTI, 60, { y: 1.5, up: 5, out: 2.8, size: 0.09, life: 2, g: 7, flat: true });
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
  const s = guide.on && flow.playing && since > 3 && !prologue.all().some((f) => f()) && !currentMode()?.ride ? (joy > 0 ? glad : null) ?? nextStep() : null;
  shown = s?.id ?? '';
  root.dataset.guide = talking() ? '' : shown;
  lead.at = (s?.at && place(s.at)) || null;
  lead.taken = guide.on && (joy > 0 || missions().some((m) => !isPast(m)));
  if (!s) { hint(null); return; }
  if (isMission(s)) {
    const all = missions(), won = s === glad && joy > 0;
    if (won) lead.at = null;
    hint({ id: s.id, img: s.img, name: nameOf(s), text: won ? 'Well done!' : s.text, step: [all.indexOf(s) + 1, all.length], job: { title: s.name, have: have(s), prize: s.prize[0], amount: s.prize[1], won, open: openMissions } });
    return;
  }
  const mine = STEPS.filter((q) => q.in === s.in && (!q.at || place(q.at)));
  hint({ id: s.id, img: s.img, name: nameOf(s), text: s.text, step: [mine.indexOf(s) + 1, mine.length], skip: () => { wave(s); look = 0; } });
}

const have = ({ of: [name, n] }: Mission): [number, number] => [Math.min(n, stat(name)), n];
/** All of the first days on one page. */
function openMissions(): void {
  openPanel('Your first days', (b) => {
    const all = missions(), now = all.find((m) => !isPast(m));
    b.append(el('div', { class: 'list first-days' }, ...all.map((m) => {
      const [id, n] = m.prize, [v, of] = have(m), over = isPast(m);
      const e = row(m.img, m.name, over ? null : of > 1 ? phrase`${v} of ${of}` : m === now ? 'That is next' : null, over ? tick() : el('span', { class: 'prize-tag' }, `+${n}`, id === 'coins' ? coin() : icon(id)));
      e.classList.toggle('over', over);
      e.classList.toggle('now', m === now);
      return e;
    })));
  }, {
    img: 'giftbox', tone: 'var(--gold)', sub: () => phrase`${missions().filter(isPast).length} of ${missions().length} done. There is something for whoever does them all.`,
    foot: () => [button('I know all this', () => { for (const m of missions()) if (!isPast(m)) wave(m); guide.settled = true; look = 0; closePanel(); }, 'plain'), button('Keep playing', closePanel, 'main')],
  });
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
  words: { vi },
  init() {
    scene.add(trail);
    menuParts.add(() => ({
      pages: [...(guide.settled || chapter() > 1 ? [] : [{ img: 'giftbox', name: 'Your first days', open: openMissions }]), { img: 'up_boots', name: 'How to play', open: openHelp }],
      switches: [{ name: 'Hints', on: () => guide.on, flip: () => { guide.on = !guide.on; touch(); look = 0; } }],
    }));
  },
  reset() { was.copy(me?.pos ?? SPAWN); walked = since = 0; look = joy = 0; glad = null; to = ''; },
  tick(dt) {
    if (flow.playing) since += dt;
    if (joy > 0) joy -= dt;
    if (!stat('strolled')) {
      walked += Math.min(1, Math.hypot(me.pos.x - was.x, me.pos.z - was.z));
      was.copy(me.pos);
      if (walked > 2.2) count('strolled');
    }
    if (!stat('got_sugar') && has('sugar')) count('got_sugar');
    if (!stat('got_flour') && has('sugar') && has('wheat')) count('got_flour');
    if ((look -= dt) <= 0) { look = 0.2; update(); layTrail(lead.at); }
    drawTrail();
  },
};

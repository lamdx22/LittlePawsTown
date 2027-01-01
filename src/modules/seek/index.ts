// Hide and seek on Daisy Green: the player counts with both paws over the eyes, three children hide, and whoever listens hears them giggle.
import * as THREE from 'three';
import { Actor } from '../../core/actors';
import { sfx } from '../../core/audio';
import { between, clock } from '../../core/clock';
import { enterMode, flow, leaveMode } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import { quick } from '../../core/hud';
import { GREEN } from '../../core/map';
import type { GameModule } from '../../core/module';
import { findPath, follow } from '../../core/path';
import { me } from '../../core/player';
import { slice, touch } from '../../core/save';
import { coin, el, fly, hudLayer, tag, untag } from '../../core/ui';
import type { Tag } from '../../core/ui';
import { inSight, snap } from '../../core/view';
import { phrase } from '../../core/words';
import { addCoins } from '../../town/bag';
import { happenings, mapPins } from '../../town/slots';
import { count } from '../../town/stats';
import { vi } from './vi';
import './style.css';

const HOURS: [number, number] = [9, 19];
const save = slice('seek', () => ({ /** the day in town they were last paid for */ day: -1 }), { keep: true });
const PRIZE = 5;
/** Where they play, before the swings. */
const HOME = { x: GREEN.x - 7.3, z: GREEN.z + 1.7 };
/** Behind what stands on the green: the slide, clipped trees, the fountain, parasols, flower beds. Seen from here each of them hides somebody, more or less. */
const NOOKS: [number, number][] = ([[-10.2, -1.15], [-1.7, -2.45], [1.7, -2.45], [0, -1.75], [-1.7, 0.95], [1.7, 0.95], [5.35, -2], [5.3, 0.3], [-3.5, -2.55], [-3.5, 0.95]] as const).map(([x, z]) => [GREEN.x + x, GREEN.z + z]);

interface Child { a: Actor; home: [number, number]; path: THREE.Vector3[]; /** where they hide; null while they do not */ nook: [number, number] | null; found: boolean; bubble: Tag | null; laugh: number }
const KINDS: [string, number][] = [['bunny', 0.35], ['duck', 0.6], ['fox', 0.48]];
let kids: Child[] = [];
type Game = { found: number; stop(): void };
let game: Game | null = null;
const far = (c: Child): number => Math.hypot(c.a.pos.x - me.pos.x, c.a.pos.z - me.pos.z);

function come(): void {
  kids = KINDS.map(([kind, turn], i) => {
    const a = (i * 6.28) / 3, home: [number, number] = [HOME.x + Math.sin(a) * 0.75, HOME.z + Math.cos(a) * 0.6];
    return { a: new Actor(kind, ...home, 0.68, turn), home, path: [], nook: null, found: false, bubble: null, laugh: 3 + i * 2 };
  });
}
function go(): void { for (const c of kids) { untag(c.bubble); c.a.leave(); } kids = []; }
function call(c: Child, text: string, seconds = 1.5): void {
  untag(c.bubble);
  c.bubble = tag(el('div', { class: 'bubble hi' }, el('p', {}, text)), c.a.pos.clone().setY(c.a.pos.y + c.a.top + 0.1), seconds);
}
function giggle(c: Child, text = 'Hihi!'): void {
  call(c, text);
  sfx('giggle');
  c.laugh = 6 + Math.random() * 4;
  burst(c.a.pos, ['#8cc63e', '#b3d567', '#fff3c9'], 5, { y: 0.35, up: 1.5, out: 0.9, size: 0.04, life: 0.6 });
}

// ───────── one round ─────────
function play(): void {
  const veil = el('div', { class: 'eyes-shut' }), stop = (): void => leaveMode();
  let t = 0, n = 0;
  kids.forEach((c, i) => { c.found = false; c.nook = null; c.a.strike('none'); call(c, i ? 'No peeking!' : 'You count!'); });
  me.heading = 0;
  me.strike('hide');
  sfx('giggle');
  const hide = (): void => {
    const free = [...NOOKS];
    for (const c of kids) {
      const nook = free.splice((Math.random() * free.length) | 0, 1)[0];
      c.nook = nook; c.path = [];
      c.a.pos.x = nook[0]; c.a.pos.z = nook[1];
      c.a.heading = c.a.g.rotation.y = Math.random() - 0.5;
      c.a.sit(0.02);
      c.laugh = 4 + Math.random() * 5;
    }
  };
  enterMode({
    id: 'count', still: true, zoom: 0.72,
    press() {}, button: () => ({ img: 'hideseek', text: 'No peeking!', off: true }),
    tick(dt) {
      t += dt;
      // a second to see them run, then the eyes are shut: one, two, three, four, five
      if (t < 1) { for (const c of kids) c.a.move(c.a.pos.x - me.pos.x, c.a.pos.z - me.pos.z - 0.3, 2.9, dt); return; }
      if (!n) hudLayer.append(veil);
      const now = Math.min(5, 1 + Math.floor((t - 1) / 0.62));
      if (now !== n) { n = now; veil.replaceChildren(el('b', {}, `${n}`)); sfx('tap'); if (n === 3) hide(); }
      if (t > 4.3) { seek(); }
    },
    end() { veil.classList.add('open'); setTimeout(() => veil.remove(), 500); me.strike('none'); if (!game) home(); },
  });
  const seek = (): void => {
    const g: Game = { found: 0, stop };
    game = g;
    const tally = el('span'), board = el('div', { class: 'tally' }, tally), box = el('div', { class: 'row' }, board, quick('btn plain', 'Stop', stop, 'Stop'));
    const draw = (): void => { tally.textContent = phrase`${g.found} of 3 found`; };
    draw();
    enterMode({
      id: 'seek', zoom: 1,
      // whoever listens hears the one that is nearest
      press() { const c = kids.filter((q) => !q.found).sort((p, q) => far(p) - far(q))[0]; if (c && !c.bubble) giggle(c, 'Psst!'); },
      button: () => ({ img: 'hideseek', text: 'Listen', extra: { sig: 'seek', draw: () => box } }),
      tick(dt) {
        for (const c of kids) if (!c.found) {
          const d = far(c);
          if ((c.laugh -= dt) < 0) { if (d < 8) giggle(c); else c.laugh = 1; }
          if (d > 1.25) continue;
          c.found = true; c.nook = null;
          g.found++;
          c.a.stand();
          c.a.face(me.pos.x, me.pos.z);
          c.a.strike('cheer');
          call(c, (['Found me!', 'Oh no!', 'How did you know?'] as const)[g.found - 1], 1.9);
          sfx('good');
          burst(c.a.pos, CONFETTI, 14, { y: 0.9, up: 2.4, out: 1.4, size: 0.05, life: 1, flat: true });
          draw();
          if (g.found === 3) { won(); return; }
        }
        if (Math.hypot(me.pos.x - GREEN.x, me.pos.z - GREEN.z) > 24) leaveMode();
      },
      end() { game = null; home(); },
    });
  };
}
function won(): void {
  leaveMode();
  count('seek');
  me.strike('cheer');
  sfx('win');
  if (save.day !== clock.day) { save.day = clock.day; touch(); addCoins(PRIZE); fly(`+${PRIZE}`, me.pos, coin()); }
  kids.forEach((c, i) => { c.a.strike('cheer'); if (i === 1) setTimeout(() => call(c, 'Again, again!', 2), 1200); });
}
/** Back to the swings. */
function home(): void { for (const c of kids) { c.nook = null; c.a.stand(); c.path = findPath(c.a.pos, ...c.home, true); c.laugh = 5; } }

function live(c: Child, dt: number): void {
  const { a } = c;
  a.speed = 0;
  if (c.bubble) { c.bubble.at.copy(a.pos).setY(a.pos.y + a.top + 0.1); if (c.bubble.life <= 0) c.bubble = null; }
  if (c.nook) return;
  if (game && c.found) {
    // whoever was found comes along
    if (far(c) > 1.6 && a.t > 0.8) { const p = c.path.length ? c.path : (c.path = findPath(a.pos, me.pos.x, me.pos.z, true)), d = follow(p, a.pos, 0.4); if (d) a.move(...d, 3.4, dt); if (a.pose === 'cheer') a.strike('none'); } else c.path = [];
    return;
  }
  const d = c.path.length ? follow(c.path, a.pos, 0.25) : null;
  if (d && a.t > 0.9) { if (a.pose !== 'none') a.strike('none'); a.move(...d, 2.4, dt); return; }
  if (game || d) return;
  // around and around, until somebody comes
  if (far(c) < 4) a.face(me.pos.x, me.pos.z); else a.face(HOME.x, HOME.z);
  if (a.pose === 'cheer' && a.t > 1.2) a.strike('none');
  if ((c.laugh -= dt) < 0) { c.laugh = 7 + Math.random() * 8; a.strike('cheer'); if (far(c) < 9 && flow.playing) call(c, Math.random() < 0.5 ? 'Play with us!' : 'Count us in!', 1.8); }
}

const AT = new THREE.Vector3(HOME.x, 0, HOME.z);
export const seekModule: GameModule = {
  id: 'seek',
  words: { vi },
  places: { seek: { at: () => AT, front: 1.4, arrow: 1.9 } },
  icons() {
    const g = new THREE.Group(), a = new Actor('bunny', 0, 0, 1, 0.35, { on: g, y: 0 });
    a.strike('hide');
    a.update(0.05, 1);
    snap('hideseek', g, 0.3, 0.1);
  },
  init() {
    happenings.add({ name: 'Hide and seek', text: 'Three children by the swings on Daisy Green. You count, they hide', img: 'hideseek', hours: HOURS, at: 'seek' }, 6);
    mapPins.add(() => (between(...HOURS) ? [{ x: HOME.x, z: HOME.z, img: 'hideseek', name: 'Hide and seek' }] : []));
  },
  reset() { game = null; go(); },
  tick(dt) {
    // they are there by day, as long as somebody is near enough to see them; they come and go when nobody looks
    const d = Math.hypot(me.pos.x - HOME.x, me.pos.z - HOME.z), want = between(...HOURS) && d < 34, seen = inSight(HOME.x, HOME.z, 3);
    if (want && !kids.length) come();
    if (kids.length && !game && ((!want && !seen) || d > 40)) go();
    for (const c of kids) { live(c, dt); c.a.update(dt, flow.now); }
  },
  acts: () => (kids.length && !game && between(...HOURS) && kids.every((c) => !c.path.length) ? [{ key: 'seek', at: AT, r: 1.9, img: 'hideseek', text: 'Hide and seek', body: [1, 1.1] as [number, number], run: play }] : []),
};

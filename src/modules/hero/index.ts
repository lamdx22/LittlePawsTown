// Who the player is. A new player chooses right after the welcome; everybody else finds the same page in the menu.
// All of them stand on a slow round table in front of the farm, and whoever is chosen is turned to the front.
import * as THREE from 'three';
import type { Actor } from '../../core/actors';
import { make, model, paint, paintOf, recolour } from '../../core/assets';
import { sfx, unlock } from '../../core/audio';
import { currentMode, flow } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import { miniOpen } from '../../core/mini';
import type { GameModule } from '../../core/module';
import { me } from '../../core/player';
import { slice, touch } from '../../core/save';
import type { Frame, Prop } from '../../core/stage';
import { button, closePanel, el, icon, panelOpen } from '../../core/ui';
import { flyIn } from '../../core/view';
import { names, phrase } from '../../core/words';
import { portrait } from '../../town/hero';
import { chapter } from '../../town/progress';
import { Play } from '../../town/scene';
import { menuParts, prologue } from '../../town/slots';
import { stat } from '../../town/stats';
import { HEROES, NAMES, TURNS } from './data';
import { vi } from './vi';
import './style.css';

const hero = slice('hero', () => ({ kind: HEROES[0].kind, turn: 0, chosen: false }), { keep: true });
/** Nobody has ever played here. */
const isNew = (): boolean => !hero.chosen && chapter() === 0 && !['strolled', 'planted', 'harvest', 'sold'].some(stat);
const wear = (): void => { if (me.kind !== hero.kind || me.turn !== hero.turn) me.become(hero.kind, hero.turn, false); };

const SIZE = 1.02, STEP = (Math.PI * 2) / HEROES.length;
/** The round table is wider than it is deep, so that the next ones look in from both sides. */
const RX = 1.42, RZ = 1.7;
const FRAME: { tall: Frame; wide: Frame } = {
  tall: { look: [0, 0.9, 0], pitch: 0.13, w: 0.98, h: 1.08, clear: true },
  // the page lies on the right
  wide: { look: [1.12, 0.76, 0], pitch: 0.13, w: 2.7, h: 1.12 },
};

/** The farm on a fine day, and the round table everybody stands on. Gives back the sails of the mill. */
function scenery(s: THREE.Scene): THREE.Object3D {
  const put = (name: string, x: number, z: number, r = 0, k = 1): THREE.Object3D => {
    const o = make(name, paint, false);
    o.position.set(x, -0.2, z);
    o.rotation.y = r;
    o.scale.setScalar(k);
    s.add(o);
    return o;
  };
  const meadow = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({ color: '#a5cf68' }));
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.set(0, -0.2, -30);
  meadow.receiveShadow = true;
  s.add(meadow);
  put('barn', -3.4, -10.5, 0.3);
  const blades = make('windmill_blades', paint, false), mill = put('windmill_body', 4.4, -13.5, -0.2, 1);
  blades.position.copy(model('windmill_blades').pivot);
  mill.add(blades);
  for (let i = 0; i < 11; i++) put('picket', -10.5 + i * 2.05, -6.6);
  for (const [n, x, z, k] of [['tree0', -8, -9.5, 0.9], ['appletree', 0.8, -9.8, 0.95], ['tree1', 8.6, -10.5, 0.95], ['blossom', -11.5, -12, 1], ['cypress', 1.9, -14, 1], ['blossom', 12, -13, 1]] as const) put(n, x, z, x, k);
  for (const [n, x, z, r, k] of [['haystack', -5.4, -5.4, 0.3, 0.9], ['haybale', 4.4, -5.2, 0.5, 0.9], ['haybale', 5.7, -5.7, 1.4, 0.8], ['sunflowers', -2.6, -5.9, 0, 0.95], ['sunflowers', 1.9, -5.9, 0, 0.95], ['flowerbush', -3.9, -4.2, 1, 0.85], ['flowerbush', 3.5, -4.1, 2, 0.8], ['barrel', -4.7, -4.4, 0, 0.8]] as const) put(n, x, z, r, k);
  const ring = (r: number, high: number, y: number, color: string): void => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.03, high, 64), new THREE.MeshLambertMaterial({ color }));
    m.position.set(0, y - high / 2, -RZ);
    m.scale.z = RZ / RX;
    m.receiveShadow = true;
    s.add(m);
  };
  ring(RX + 0.86, 0.2, -0.07, '#c58a55');
  ring(RX + 0.74, 0.1, -0.005, '#f1d6a6');
  ring(RX - 0.75, 0.02, 0.0, '#e7c48b');
  // grass and flowers around its foot
  const many = (name: string, n: number, k: number, out: number, wide: number): void => {
    const geo = paintOf(name);
    if (!geo) return;
    const m = new THREE.InstancedMesh(geo, paint, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, r = RX + out + ((i * 0.754878) % 1) * wide;
      o.position.set(Math.sin(a) * r, -0.2, -RZ + (Math.cos(a) * r * RZ) / RX);
      o.rotation.y = i;
      o.scale.setScalar(k * (0.8 + ((i * 0.37) % 1) * 0.5));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.frustumCulled = false;
    m.receiveShadow = true;
    s.add(m);
  };
  many('grass', 420, 1, 0.98, 4.6);
  for (let i = 0; i < 5; i++) many(`flower${i}`, 26, 0.75, 1 + i * 0.05, 2.6);
  return blades;
}

function open(first: boolean): void {
  let at = Math.max(0, HEROES.findIndex((h) => h.kind === hero.kind)), angle = at * STEP, over = false;
  const things: Prop[] = [], turns = HEROES.map((h) => (h.kind === hero.kind ? hero.turn : 0));
  const play = new Play({
    frame: FRAME,
    haze: [11, 44],
    leave: () => { if (!over) { over = true; stage.close(); } },
    tick(dt) {
      // somebody else has chosen meanwhile: the robots of tests/ do
      if (first && hero.chosen && !over) { over = true; stage.close(); return; }
      // the short way around
      const d = Math.atan2(Math.sin(at * STEP - angle), Math.cos(at * STEP - angle));
      angle += d * (1 - Math.exp(-dt * 6));
      sails.rotation.z -= dt * 0.5;
      cast.forEach((a, i) => {
        const w = i * STEP - angle;
        // whoever stands at the back looks past the one in front, not over their head like a second hat
        a.pos.x = Math.sin(w) * RX + (1 - Math.cos(w)) * 0.3;
        a.pos.z = (Math.cos(w) - 1) * RZ;
        a.heading = Math.sin(w) * -0.35;
        // whoever stands behind the others must not catch the finger that is meant for them
        if (things[i]) things[i].shown = Math.cos(w) > 0.2;
      });
    },
    end: () => window.removeEventListener('keydown', key),
  });
  const { stage } = play, cast: Actor[] = HEROES.map((h, i) => { const a = play.actor(h.kind, 0, 0, SIZE); if (turns[i]) a.become(h.kind, turns[i], false); return a; });
  const sails = scenery(stage.scene);
  stage.view.classList.add('who');
  stage.view.classList.toggle('first', first);
  stage.shade(0, -0.8, 3);

  // ───────── the page ─────────
  const faces = el('div', { class: 'faces', role: 'radiogroup', 'aria-label': 'Characters' }), about = el('div', { class: 'about' }), dyes = el('div', { class: 'dyes', role: 'radiogroup', 'aria-label': 'Colour of the clothes' });
  const draw = (): void => {
    const h = HEROES[at];
    faces.replaceChildren(...HEROES.map((q, i) => el('button', { role: 'radio', 'aria-checked': `${i === at}`, 'aria-label': NAMES[i], onclick: () => choose(i) }, icon(portrait(q.kind, turns[i])))));
    about.replaceChildren(el('h2', {}, NAMES[at], el('small', {}, h.what)), el('p', {}, h.line));
    dyes.replaceChildren(...TURNS.map((t, i) => el('button', { role: 'radio', 'aria-checked': `${t === turns[at]}`, 'aria-label': phrase`Clothes ${i + 1}`, style: `--dye:#${recolour(new THREE.Color(h.cloth), t).getHexString()}`, onclick: () => { sfx('tap'); turns[at] = t; cast[at].become(h.kind, t, false); cast[at].strike('talk'); draw(); } })));
  };
  const choose = (i: number): void => {
    unlock();
    if (i === at) { cast[at].strike('cheer'); sfx('tap'); return; }
    at = i;
    sfx('page');
    cast[at].strike('cheer');
    draw();
  };
  const step = (by: number): void => choose((at + by + HEROES.length) % HEROES.length);
  const key = (e: KeyboardEvent): void => { if (e.code === 'ArrowRight' || e.code === 'KeyD') step(1); else if (e.code === 'ArrowLeft' || e.code === 'KeyA') step(-1); };
  window.addEventListener('keydown', key);
  const card = el('div', { class: 'card' }, faces, about, dyes, button('That is me!', () => {
    if (over) return;
    over = true;
    Object.assign(hero, { kind: HEROES[at].kind, turn: turns[at], chosen: true });
    touch();
    stage.close();
    wear();
    if (first) flyIn(2.2);
    sfx('good');
    me.strike('cheer');
    burst(me.pos, CONFETTI, 46, { y: 1.4, up: 4.4, out: 2.4, size: 0.08, life: 1.8, g: 7, flat: true });
  }, 'main'));
  stage.view.append(el('h1', {}, 'Who are you?'), card);
  // the picture stays above the page; when the page lies beside it there is nothing to make way for
  new ResizeObserver(() => { stage.covered = card.offsetHeight; }).observe(card);
  // a finger that goes across turns the table
  let from: number | null = null;
  const swipe = (dx: number): boolean => { if (Math.abs(dx) < 34) return false; step(dx < 0 ? 1 : -1); return true; };
  stage.view.addEventListener('pointerdown', (e) => { from = (e.target as HTMLElement).closest('.card, .thing') ? null : e.clientX; });
  stage.view.addEventListener('pointerup', (e) => { if (from !== null) swipe(e.clientX - from); from = null; });
  cast.forEach((a, i) => {
    let down = 0;
    things[i] = stage.prop(a.g, { name: NAMES[i], label: '', r: 0.5, mid: [0, 0.72, 0], down: (t) => { down = t.px; }, up: (_, t) => { if (!swipe(t.px - down)) choose(i); } });
  });
  draw();
}

export const heroModule: GameModule = {
  id: 'hero',
  words: { vi },
  init() {
    names(NAMES);
    prologue.add(() => isNew());
    menuParts.add(() => ({ pages: [{ img: portrait(), name: 'Your character', open: () => { closePanel(); open(false); } }] }));
  },
  reset() {
    if (!HEROES.some((h) => h.kind === hero.kind)) Object.assign(hero, { kind: HEROES[0].kind, turn: 0 });
    // whoever has played before is the cat, until they say otherwise
    if (!hero.chosen && !isNew()) hero.chosen = true;
    wear();
  },
  tick() { if (isNew() && flow.playing && !currentMode() && !miniOpen() && !panelOpen()) open(true); },
};

// The very first thing a new player sees: the town at work, its name, and one button. It comes once.
import { sfx, unlock } from '../../core/audio';
import { enterMode, flow, leaveMode } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import { HOME_LOT } from '../../core/map';
import type { GameModule } from '../../core/module';
import { me } from '../../core/player';
import { slice, touch } from '../../core/save';
import { GARLAND, button, el, icon, root, tongues } from '../../core/ui';
import { flyIn } from '../../core/view';
import { Vector3 } from 'three';
import { portrait } from '../../town/hero';
import { chapter } from '../../town/progress';
import { prologue } from '../../town/slots';
import { stat } from '../../town/stats';
import { vi } from './vi';
import './style.css';

const HELLO = 'Welcome home!';
const TEXT = 'Grandpa left you his house, his farm, and a little stall by the square. The whole street has been looking out for you.';

const welcome = slice('welcome', () => ({ seen: false }), { keep: true });
/** Nobody has ever played here. */
const isNew = (): boolean => !welcome.seen && chapter() === 0 && !['strolled', 'planted', 'harvest', 'sold'].some(stat);

/** The name of the game, in two layers: the thick edge of the letters lies behind all of them. */
function logo(): HTMLElement {
  const letters = (): HTMLElement[] => ['Little', 'Paws'].map((w, k) => el('span', { class: `w${k}` }, ...[...w].map((c, i, all) => {
    const at = i - (all.length - 1) / 2;
    return el('i', { style: `--r:${(at * 2.2).toFixed(1)}deg;--y:${(at * at * 0.018).toFixed(3)}em` }, c);
  })));
  const vine = el('div', { class: 'garland' });
  vine.innerHTML = GARLAND;
  return el('h1', { class: 'logo', 'aria-label': 'Little Paws Town' },
    el('div', { class: 'name', 'aria-hidden': 'true' }, el('div', { class: 'edge' }, ...letters()), el('div', { class: 'face' }, ...letters())),
    el('div', { class: 'ribbon', translate: 'no', 'aria-hidden': 'true' }, 'Town'), vine);
}

let page: HTMLElement | null = null;
let t = 0;
/** Where the camera hangs just now: it drifts to and fro between the garden gate and the market. */
const eye = (): Vector3 => new Vector3(HOME_LOT.x - 0.4 + Math.sin(t * 0.16) * 5, 0, HOME_LOT.front + 3 - (1 - Math.cos(t * 0.11)) * 5);

function begin(): void {
  if (!page) return;
  unlock();
  welcome.seen = true;
  touch();
  const from = eye();
  leaveMode();
  flyIn(3, from);
  sfx('good');
  me.strike('cheer');
  burst(me.pos, CONFETTI, 46, { y: 1.4, up: 4.4, out: 2.4, size: 0.08, life: 1.8, g: 7, flat: true });
}
function open(): void {
  t = 0;
  page = el('section', { class: 'welcome' }, logo(),
    el('div', { class: 'card' }, icon(portrait()), el('div', {}, el('h2', {}, HELLO), el('p', {}, TEXT)), button('Start', begin, 'main')), tongues(() => sfx('tap')));
  root.append(page);
  root.toggleAttribute('data-welcome', true);
  enterMode({
    id: 'welcome',
    still: true,
    press: begin,
    button: () => ({ img: portrait(), text: 'Start' }),
    tick(dt) { t += dt; if (welcome.seen) begin(); else flyIn(1e6, eye()); },
    end() {
      const old = page;
      page = null;
      root.toggleAttribute('data-welcome', false);
      old?.classList.add('off');
      setTimeout(() => old?.remove(), 450);
    },
  });
}

export const welcomeModule: GameModule = {
  id: 'welcome',
  words: { vi },
  init() { prologue.add(() => !!page); },
  reset() { if (isNew()) open(); else if (!welcome.seen) { welcome.seen = true; if (flow.playing) touch(); } },
};

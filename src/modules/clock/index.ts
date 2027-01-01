// The little clock under the map, its page "A day in town" (what is going on now, and what comes later), and a rest until it does.
// The time itself runs in core/clock.ts. What goes on belongs to other modules: they plug it into `happenings`.
import { DAWN, between, byNight, clock, clockFace, clockStops, passUntil, quarter, stopRush, until } from '../../core/clock';
import { sfx } from '../../core/audio';
import { currentMode, enterMode, flow, leaveMode } from '../../core/flow';
import { dial, openFromHud } from '../../core/hud';
import { miniOpen } from '../../core/mini';
import { place } from '../../core/module';
import type { GameModule } from '../../core/module';
import { celebrate, me, stopPlayer } from '../../core/player';
import { slice, touch } from '../../core/save';
import { speak, talking } from '../../core/talk';
import { button, closePanel, el, fly, icons, openPanel, panelOpen } from '../../core/ui';
import { phrase, tr } from '../../core/words';
import { link } from '../../town/cells';
import { goThere } from '../../town/lead';
import { happenings, prologue, todayCards } from '../../town/slots';
import type { Happening } from '../../town/slots';
import { vi } from './vi';
import './style.css';

/** The first evening is pointed out, once. */
const evening = slice('evening', () => ({ told: false }), { keep: true });
const MORNING = 7, EVENING = 18.5;
/** So many seconds a rest takes, however long it is for the town. */
const REST = 3.6;
const PARTS = ['Morning', 'Noon', 'Afternoon', 'Evening'] as const;
const part = (): string => (byNight() && (clock.h > 21 || clock.h < DAWN) ? 'Night' : PARTS[quarter()]);

// ───────── resting ─────────
/** The cat sits down where it is and dozes until `h` o'clock; `then` comes when it was not woken before. */
export function rest(h: number, then: () => void = () => {}): void {
  stopPlayer();
  me.sit(0.02);
  me.asleep = true;
  let z = 0.5, slept = false;
  enterMode({
    id: 'rest', still: true, zoom: 0.86,
    press: leaveMode,
    button: () => ({ img: byNight() ? 'moon' : 'sun', text: 'Wake up' }),
    tick(dt) { if ((z -= dt) <= 0) { z = 0.8; fly('z', me.pos); } },
    end() {
      stopRush();
      me.asleep = false;
      me.stand();
      if (slept) celebrate();
    },
  });
  passUntil(h, REST, () => { slept = true; leaveMode(); sfx('heart'); then(); });
}

// ───────── the page ─────────
const isOn = (h: Happening): boolean => !h.hours || between(...h.hours);
const known = (): Happening[] => happenings.all().filter((h) => place(h.at) && (h.shown?.() ?? true));
/** The day as a ribbon, from one dawn to the next, and where the sun or the moon is on it. */
const START = 5;
const across = (h: number): string => `${(((h - START + 24) % 24) / 24) * 100}%`;
const ribbon = (): HTMLElement => el('div', { class: 'daybar', role: 'img', 'aria-label': clockFace() },
  el('i', { class: 'strip-of-day' }), ...[6, 12, 18, 0].map((h) => el('small', { style: `left:${across(h)}` }, `${h}:00`)),
  el('span', { style: `left:${across(clock.h)}` }, el('img', { src: icons[byNight() ? 'moon' : 'sun'], alt: '' })));

function openDay(): void {
  openPanel('A day in town', (b) => {
    const all = known(), now = all.filter(isOn), later = all.filter((h) => !isOn(h)).sort((p, q) => until(p.hours![0]) - until(q.hours![0]));
    b.append(ribbon());
    if (now.length) b.append(el('h3', {}, 'Going on now'), el('div', { class: 'list' }, ...now.map((h) => link(h.img, h.name, h.text, () => { closePanel(); goThere(place(h.at)); }))));
    if (later.length) b.append(el('h3', {}, 'Later: touch it to rest until then'), el('div', { class: 'list' }, ...later.map((h) => link(h.img, h.name, h.text, () => { closePanel(); rest(h.hours![0] + 0.1, () => goThere(place(h.at))); }, el('span', { class: 'at-hour' }, clockFace(h.hours![0]))))));
  }, {
    img: () => (byNight() ? 'moon' : 'sun'), tone: byNight() ? '#8f9be0' : 'var(--gold)',
    sub: () => phrase`${part()}, ${clockFace()}`,
    foot: () => [byNight() || clock.h >= EVENING ? button('Sleep until morning', () => { closePanel(); rest(MORNING); }, 'main') : button('Rest until evening', () => { closePanel(); rest(EVENING); }, 'main')],
  });
}

// ───────── in the corner ─────────
const face = el('span'), lamp = el('i'), pill = el('button', { class: 'hour', 'aria-label': 'A day in town', onclick: () => openFromHud(openDay) }, lamp, face);
let shown = '';
function drawPill(): void {
  const text = clockFace(), dark = byNight();
  if (shown === text + dark) return;
  shown = text + dark;
  face.textContent = text;
  lamp.className = dark ? 'moon' : 'sun';
}

function drawIcons(): void {
  const draw = (id: string, f: (c: CanvasRenderingContext2D) => void): void => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 160;
    f(cv.getContext('2d')!);
    icons[id] = cv.toDataURL('image/png');
  };
  const ball = (c: CanvasRenderingContext2D, r: number, light: string, mid: string, edge: string): void => {
    const g = c.createRadialGradient(66, 62, 4, 80, 80, r);
    g.addColorStop(0, light); g.addColorStop(0.62, mid); g.addColorStop(1, edge);
    c.fillStyle = g; c.beginPath(); c.arc(80, 80, r, 0, 7); c.fill();
  };
  draw('sun', (c) => {
    c.fillStyle = '#ffcf5c';
    for (let i = 0; i < 10; i++) { c.save(); c.translate(80, 80); c.rotate((i * Math.PI) / 5); c.beginPath(); c.roundRect(-7, -76, 14, 26, 7); c.fill(); c.restore(); }
    ball(c, 44, '#fff3b8', '#ffd562', '#f2a93a');
  });
  draw('moon', (c) => {
    ball(c, 58, '#fffbe0', '#f6e7ac', '#d9c27e');
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(112, 62, 48, 0, 7); c.fill();
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#ffe9a0';
    for (const [x, y, r] of [[116, 56, 11], [138, 92, 7], [104, 96, 6]]) { c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(x + Math.cos((i * Math.PI) / 4) * (i % 2 ? r * 0.42 : r), y + Math.sin((i * Math.PI) / 4) * (i % 2 ? r * 0.42 : r)); c.fill(); }
  });
}

export const clockModule: GameModule = {
  id: 'clock',
  words: { vi },
  icons: drawIcons,
  init() {
    dial.append(pill);
    todayCards.add(() => ({ img: byNight() ? 'moon' : 'sun', name: 'Play outdoors', text: known().filter(isOn).slice(0, 3).map((h) => tr(h.name)).join(', '), run: openDay }));
    clockStops.add(() => prologue.all().some((f) => f()) || miniOpen());
  },
  // whoever comes back another day comes back to a fresh morning
  away(seconds) { if (seconds > 3 * 3600) clock.h = 8; },
  tick() {
    pill.hidden = !flow.playing;
    drawPill();
    if (evening.told || !byNight() || clock.h < DAWN || !flow.playing || panelOpen() || miniOpen() || currentMode() || talking()) return;
    evening.told = true;
    touch();
    speak([{ img: 'face_mouse', name: 'Pip', text: 'Did you hear the bell? Evening! Now the lamps are on, and the town is up to other things. Press the little clock to see what.' }]);
  },
};

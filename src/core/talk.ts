// The strip at the bottom of the screen: somebody speaks, line after line, or a tip stays there until it is followed.
// It never stops the game: one can walk and work while it is up, and a line moves on by itself after a while.
import { sfx, unlock } from './audio';
import { currentMode, flow } from './flow';
import { miniOpen } from './mini';
import { coin, el, hudLayer, icon, panelOpen } from './ui';
import { onTongue, phrase, tr } from './words';

export interface Line { img: string; name: string; text: string }
/** What to do next. `step`: this one, of how many first days. `skip`: the player knows it already. */
export interface Hint { id: string; img: string; name: string; text: string; step?: [number, number]; skip?(): void; /** what there is to do, over the words that tell how */ job?: Job }
/** `have`: so many, of how many. `prize`: what it brings, and how much of it. `won`: it is done, and there is a moment to be glad. `open`: what a touch does. */
export interface Job { title: string; have?: [number, number]; prize?: [string, number]; won?: boolean; open(): void }
interface Speech { lines: Line[]; begin?(l: Line): void; done?(): void }

const LETTERS_A_SECOND = 46;
const queue: Speech[] = [];
let line: Line | null = null;
/** what the line says, in the language of the player, and how many letters of it are there */
let full = '';
let shown = 0;
/** seconds until the next line comes without a tap */
let rest = 0;
let tip: Hint | null = null;
let sig = '';

const said = el('span'), unsaid = el('span', { class: 'unsaid', 'aria-hidden': 'true' });
const face = el('div', { class: 'face' });
const name = el('b');
const more = el('i', { class: 'more' });
const job = el('div', { class: 'job' });
const words = el('button', { class: 'words', onclick: () => { unlock(); if (line) next(); else if (tip?.job) { sfx('tap'); tip.job.open(); } } }, face, el('div', {}, name, job, el('p', {}, said, unsaid)), more);
const side = el('button', { class: 'aside', onclick: () => { unlock(); sfx('tap'); if (line) drop(); else tip?.skip?.(); } });
const strip = el('div', { class: 'strip', role: 'status', hidden: true }, words, side);
hudLayer.append(strip);
/** How many pixels at the foot of the screen the strip needs; whatever sits there moves up by as much. */
export let stripHeight = 0;
new ResizeObserver(() => { stripHeight = strip.offsetHeight ? strip.offsetHeight + 16 : 0; hudLayer.style.setProperty('--strip', `${stripHeight}px`); }).observe(strip);

/** Somebody is speaking, or is about to. */
export const talking = (): boolean => queue.length > 0;
export function speak(lines: Line[], on: { begin?(l: Line): void; done?(): void } = {}): void {
  if (lines.length) queue.push({ lines: [...lines], ...on });
}
/** The tip that stays up while nobody speaks; null takes it away. */
export function hint(h: Hint | null): void { tip = h; }
/** End everything that is being said: what waits behind it is not said either. */
export function hush(): void { queue.length = 0; line = null; }
onTongue.add(() => { sig = ''; if (line) { full = tr(line.text); shown = full.length; } });

function drop(): void {
  const s = queue.shift();
  line = null;
  s?.done?.();
}
function next(): void {
  // the first tap shows the whole line, the second goes on
  if (line && shown < full.length) { shown = full.length; return; }
  const s = queue[0];
  sfx('page');
  s.lines.shift();
  line = null;
  if (!s.lines.length) drop();
}

export function tickTalk(dt: number): void {
  const away = !flow.playing || panelOpen() || miniOpen();
  // nobody talks into somebody's fishing, but a tip about it may stay
  if (!away && currentMode()?.still) { if (line) { line = null; } }
  else if (!away && !line && queue.length) {
    line = queue[0].lines[0];
    full = tr(line.text);
    shown = 0;
    rest = 3.4 + full.length * 0.045;
    queue[0].begin?.(line);
  }
  const now = away ? '' : line ? `say ${line.text}` : tip ? `tip ${tip.id} ${tip.text} ${tip.step} ${tip.job?.have} ${tip.job?.won}` : '';
  if (now !== sig) {
    // another count is no reason to come in again
    const same = !line && now.split(' ')[1] === sig.split(' ')[1];
    sig = now;
    strip.hidden = !now;
    const q = line ?? tip;
    if (now && q) {
      strip.classList.toggle('tip', !line);
      if (!same) { strip.style.animation = 'none'; void strip.offsetWidth; strip.style.animation = ''; }
      const j = line ? undefined : tip!.job;
      strip.classList.toggle('won', !!j?.won);
      job.hidden = !j;
      if (j) job.replaceChildren(el('strong', {}, j.title), el('span', { class: 'won-mark' }, j.have && j.have[1] > 1 && !j.won ? `${j.have[0]}/${j.have[1]}` : ''), ...(j.prize ? [el('span', { class: 'prize-tag' }, '+', `${j.prize[1]}`, j.prize[0] === 'coins' ? coin() : icon(j.prize[0]))] : []));
      face.replaceChildren(icon(q.img));
      name.textContent = !line && tip!.step ? phrase`First days · ${tip!.step[0]} of ${tip!.step[1]}` : tr(q.name);
      said.textContent = line ? '' : tr(q.text);
      unsaid.textContent = line ? full : '';
      side.textContent = tr(line ? 'Skip' : 'Got it');
      side.hidden = line ? false : !tip!.skip;
      words.disabled = !line && !j;
    }
  }
  if (away || !line) { more.hidden = true; return; }
  const before = Math.floor(shown);
  if (shown < full.length) {
    shown = Math.min(full.length, shown + dt * LETTERS_A_SECOND);
    const n = Math.floor(shown);
    if (n !== before && n % 4 === 0) sfx('voice');
  } else if ((rest -= dt) <= 0) { next(); return; }
  if (Math.floor(shown) !== said.textContent!.length) { said.textContent = full.slice(0, shown); unsaid.textContent = full.slice(shown); }
  more.hidden = shown < full.length;
}

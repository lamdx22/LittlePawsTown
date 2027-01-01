// The story: goals, the way to the next one, finishing a chapter and starting it over.
import * as THREE from 'three';
import { beginPlay, stopEverything } from '../../core/app';
import { sfx, unlock } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import { currentMode, flow } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import { corner } from '../../core/hud';
import { miniOpen } from '../../core/mini';
import { place } from '../../core/module';
import type { GameModule, Place } from '../../core/module';
import { isBusy, me } from '../../core/player';
import { flush, restoreSnapshot, snapshot, touch } from '../../core/save';
import { talking } from '../../core/talk';
import { button, closePanel, coin, el, openPanel, panelOpen, title } from '../../core/ui';
import { floor, scene } from '../../core/world';
import { createFalconEvents } from '../../falcon-game';
import { addCoins, give } from '../../town/bag';
import { goThere, lead } from '../../town/lead';
import { portrait } from '../../town/hero';
import { progress } from '../../town/progress';
import { role } from '../../town/role';
import { endNotes, gauges, menuParts, prologue } from '../../town/slots';
import type { MenuPart } from '../../town/slots';
import { allStats, stat } from '../../town/stats';
import { CHAPTERS } from './data';
import type { Chapter, Goal } from './data';
import { vi } from './vi';
import './style.css';
import { phrase } from '../../core/words';

export const events = createFalconEvents();
export const chapterCount = (): number => CHAPTERS.length;
/** A chapter, as it is for somebody of the player's trade. */
const chapterOf = (i: number): Chapter | undefined => CHAPTERS[i] && { ...CHAPTERS[i], ...CHAPTERS[i].as?.[role.id] };
const now = (): Chapter => chapterOf(Math.max(0, progress.chapter))!;

// ───────── goals ─────────
const goals = (): Goal[] => now().goals.filter((g) => place(g.at) && (!g.needs || place(g.needs)));
const gauge = (g: Goal) => gauges.all().find((q) => q.stat === g.stat);
const value = (g: Goal): number => gauge(g)?.now?.() ?? Math.max(0, stat(g.stat) - (progress.base[g.stat] ?? 0));
const isDone = (g: Goal): boolean => value(g) >= g.n || !!gauge(g)?.done?.();
/** How far the chapter is, 0 to 100. */
export const percent = (): number => { const g = goals(); return g.length ? Math.round((100 * g.reduce((s, q) => s + (isDone(q) ? 1 : value(q) / q.n), 0)) / g.length) : 100; };
/** The first goal that is not reached yet, and where to go for it. */
function goalNow(): { goal: Goal; at: Place } | null {
  const goal = goals().find((g) => !isDone(g));
  return goal ? { goal, at: place(goal.at)! } : null;
}

/** Every goal of the chapter. The corner of the screen shows only the one that comes next; the menu shows them all. */
const rows = (): HTMLElement[] => {
  const l = goalNow()?.goal;
  return goals().map((g) => {
    const done = isDone(g), v = Math.min(value(g), g.n);
    return el('div', { class: `goal${done ? ' done' : ''}${l === g ? ' lead' : ''}` }, el('i', { style: `--p:${done ? 1 : v / g.n}` }), el('span', {}, g.text), el('b', {}, done ? '' : `${v}/${g.n}`));
  });
};
const box = el('button', { class: 'goals', 'aria-label': 'Go to the next goal', onclick: () => {
  unlock();
  goThere(goalNow()?.at);
} });
let sig = '';
function drawGoals(): void {
  const all = goals(), l = goalNow();
  // another goal waits for one picture: whoever tells how it is reached takes it over before it is seen here
  box.hidden = lead.taken || l?.goal.stat !== lead.goal?.stat;
  const s = `${progress.chapter}|${role.id}|${all.map((g) => `${value(g)}${isDone(g)}`).join()}|${l?.goal.stat}`;
  if (s === sig) return;
  sig = s;
  lead.goal = l && { stat: l.goal.stat, text: l.goal.text, have: [Math.min(value(l.goal), l.goal.n), l.goal.n], at: l.at };
  box.replaceChildren(...rows());
}

// a bobbing arrow over the place of the next goal
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 4), new THREE.MeshLambertMaterial({ color: '#f0b83e', emissive: '#8a4b10' }));
arrow.rotation.x = Math.PI;
function drawArrow(): void {
  const l = flow.playing && !currentMode() ? lead.at ?? (lead.taken ? undefined : goalNow()?.at) : undefined, p = l?.at();
  lead.now = l ?? null;
  arrow.visible = !!p && Math.hypot(p.x - me.pos.x, p.z - me.pos.z) > 2.6;
  if (!l || !p) return;
  arrow.position.set(p.x, floor(p.x, p.z) + (l.arrow ?? 2.75) + Math.sin(flow.now * 4) * 0.14, p.z);
  arrow.rotation.y = flow.now * 1.6;
}

// ───────── from one to the next ─────────
/** Seconds until the "chapter complete" page, while the confetti falls. */
let page = 0;
let check = 0;
/** Seconds that a finished chapter has waited for somebody to stop talking, and how long it does at most. */
let waited = 0;
const MANNERS = 12;

export function winChapter(): void {
  if (!flow.playing) return;
  flow.playing = false;
  addCoins(now().coins);
  progress.done = progress.chapter + 1;
  touch();
  stopEverything();
  me.strike('cheer');
  sfx('win');
  burst(me.pos, CONFETTI, 90, { y: 1.6, up: 6, out: 3.2, size: 0.1, life: 2.2, g: 7, flat: true });
  flush();
  events.emit('win');
  page = 1.5;
}
function openEnd(): void {
  const next = chapterOf(progress.chapter + 1);
  openPanel(next ? 'Chapter complete' : 'A town full of friends!', (b) => {
    b.append(el('div', { class: 'end' },
      ...endNotes.all().map((f) => f(progress.chapter)),
      el('div', { class: 'prize' }, coin(), `+${now().coins}`),
      el('p', {}, next ? phrase`Next: ${next.title}. ${next.intro}` : 'The story is told, life goes on. There are eggs to collect, plots to fill, and a gift for every day you come by.')));
  }, { fixed: true, img: portrait(), tone: 'var(--gold)', sub: now().title, foot: () => [button(next ? 'Next chapter' : 'Another season', () => startChapter(progress.chapter + 1), 'main')] });
}

/** Starting a chapter over is this game's only way to lose one: there is no failing otherwise. */
export function startOver(): void {
  if (!flow.playing) return;
  flow.playing = false;
  events.emit('lose', { canRevive: false });
  restoreSnapshot((all) => (all.progress as typeof progress | undefined)?.chapter === progress.chapter);
  startChapter(progress.chapter);
}

/** The chapter has begun without its name: a new player is welcomed first, and hears it when they start to work. */
let untold = false;
function announce(): void {
  untold = prologue.all().some((f) => f());
  if (!untold) title(phrase`Chapter ${progress.chapter + 1}`, now().title, now().intro);
}

export function startChapter(index: number): void {
  index = Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor(index) || 0));
  page = waited = 0;
  stopEverything();
  if (progress.chapter !== index || progress.done === index + 1) {
    progress.chapter = index;
    progress.done = 0;
    progress.base = allStats();
    if (!progress.gifts.includes(index)) {
      progress.gifts.push(index);
      for (const [k, n] of Object.entries(now().gift ?? {})) give(k, n);
    }
    touch();
    snapshot();
  }
  beginPlay();
  announce();
  events.emit('levelStart', { index, difficulty: 'normal' });
}
/** Where to go on: past a chapter that was finished before the game was closed. */
export const resumeAt = (index: number): number => (progress.chapter === index && progress.done === index + 1 && index < CHAPTERS.length - 1 ? index + 1 : index);

function menuPart(): MenuPart {
  let sure = false;
  return {
    text: () => phrase`Chapter ${progress.chapter + 1}: ${now().title}`,
    top: () => el('div', { class: 'list todo' }, ...rows()),
    buttons: (redraw) => [button(sure ? 'Yes, start it over' : 'Start chapter over', () => { if (sure) { closePanel(); startOver(); } else { sure = true; redraw(); } }, sure ? '' : 'plain')],
    note: () => (sure ? 'Everything since this chapter began will be undone.' : null),
  };
}

export const chaptersModule: GameModule = {
  id: 'chapters',
  words: { vi },
  init() {
    corner.append(box);
    scene.add(arrow);
    addBonus('customers', (v) => v * (now().crowd ?? 1));
    menuParts.add(menuPart);
  },
  tick(dt) {
    drawGoals();
    drawArrow();
    if (untold && flow.playing && !currentMode() && !miniOpen() && !panelOpen()) announce();
    if (page > 0 && (page -= dt) <= 0) openEnd();
    if ((check -= dt) > 0) return;
    check = 0.25;
    // nobody is thrown off the train for it, or out of the balloon
    if (!flow.playing || miniOpen() || panelOpen() || isBusy() || currentMode()?.ride || !goals().every(isDone)) return;
    // whoever is speaking may finish, but nobody begins anew: until then it looks every frame, and before the storyteller does
    if (talking() && (waited += dt) < MANNERS) check = 0; else winChapter();
  },
};

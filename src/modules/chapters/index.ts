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
import { isBusy, me, walkTo } from '../../core/player';
import { flush, restoreSnapshot, snapshot, touch } from '../../core/save';
import { button, closePanel, coin, el, openPanel, panelOpen, title } from '../../core/ui';
import { scene } from '../../core/world';
import { createFalconEvents } from '../../falcon-game';
import { addCoins, give } from '../../town/bag';
import { progress } from '../../town/progress';
import { gauges, menuParts } from '../../town/slots';
import { allStats, stat } from '../../town/stats';
import { CHAPTERS } from './data';
import type { Chapter, Goal } from './data';
import './style.css';

export const events = createFalconEvents();
export const chapterCount = (): number => CHAPTERS.length;
const now = (): Chapter => CHAPTERS[Math.max(0, progress.chapter)];

// ───────── goals ─────────
const goals = (): Goal[] => now().goals.filter((g) => place(g.at) && (!g.needs || place(g.needs)));
const gauge = (g: Goal) => gauges.all().find((q) => q.stat === g.stat);
const value = (g: Goal): number => gauge(g)?.now?.() ?? Math.max(0, stat(g.stat) - (progress.base[g.stat] ?? 0));
const isDone = (g: Goal): boolean => value(g) >= g.n || !!gauge(g)?.done?.();
/** How far the chapter is, 0 to 100. */
export const percent = (): number => { const g = goals(); return g.length ? Math.round((100 * g.reduce((s, q) => s + (isDone(q) ? 1 : value(q) / q.n), 0)) / g.length) : 100; };
/** The first goal that is not reached yet, and where to go for it. */
function lead(): { goal: Goal; at: Place } | null {
  const goal = goals().find((g) => !isDone(g));
  return goal ? { goal, at: place(goal.at)! } : null;
}

const box = el('button', { class: 'goals', 'aria-label': 'Go to the next goal', onclick: () => {
  unlock();
  const l = lead();
  if (!l || !flow.playing || flow.paused || panelOpen() || miniOpen() || currentMode()?.still) return;
  const p = l.at.at();
  walkTo(p.x, p.z + (l.at.front ?? 1));
} });
let sig = '';
function drawGoals(): void {
  const all = goals(), l = lead()?.goal;
  const s = `${progress.chapter}|${all.map((g) => `${value(g)}${isDone(g)}`).join()}|${l?.stat}`;
  if (s === sig) return;
  sig = s;
  box.replaceChildren(el('h2', {}, `${progress.chapter + 1}. ${now().title}`), ...all.map((g) => {
    const done = isDone(g), v = Math.min(value(g), g.n);
    return el('div', { class: `goal${done ? ' done' : ''}${l === g ? ' lead' : ''}` }, el('span', {}, g.text), el('b', {}, done ? '✓' : `${v}/${g.n}`), el('i', { style: `--p:${done ? 1 : v / g.n}` }));
  }));
}

// a bobbing arrow over the place of the next goal
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 4), new THREE.MeshLambertMaterial({ color: '#f0b83e', emissive: '#8a4b10' }));
arrow.rotation.x = Math.PI;
function drawArrow(): void {
  const l = flow.playing && !currentMode() ? lead()?.at : undefined, p = l?.at();
  arrow.visible = !!p && Math.hypot(p.x - me.pos.x, p.z - me.pos.z) > 2.6;
  if (!l || !p) return;
  arrow.position.set(p.x, (l.arrow ?? 2.75) + Math.sin(flow.now * 4) * 0.14, p.z);
  arrow.rotation.y = flow.now * 1.6;
}

// ───────── from one to the next ─────────
/** Seconds until the "chapter complete" page, while the confetti falls. */
let page = 0;
let check = 0;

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
  const next = CHAPTERS[progress.chapter + 1];
  openPanel(next ? 'Chapter complete' : 'The whole town came!', (b) => {
    b.append(el('div', { class: 'end' },
      el('p', {}, now().title),
      el('div', { class: 'prize' }, coin(), `+${now().coins}`),
      el('p', {}, next ? `Next: ${next.title}. ${next.intro}` : 'Your stall is the talk of the valley, and next season is already being planned.'),
      el('div', { class: 'foot' }, button(next ? 'Next chapter' : 'Another fair season', () => startChapter(progress.chapter + 1), 'red big'))));
  }, { fixed: true });
}

/** Starting a chapter over is this game's only way to lose one: there is no failing otherwise. */
export function startOver(): void {
  if (!flow.playing) return;
  flow.playing = false;
  events.emit('lose', { canRevive: false });
  restoreSnapshot((all) => (all.progress as typeof progress | undefined)?.chapter === progress.chapter);
  startChapter(progress.chapter);
}

export function startChapter(index: number): void {
  index = Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor(index) || 0));
  page = 0;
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
  title(`Chapter ${index + 1}`, now().title, now().intro);
  events.emit('levelStart', { index, difficulty: 'normal' });
}
/** Where to go on: past a chapter that was finished before the game was closed. */
export const resumeAt = (index: number): number => (progress.chapter === index && progress.done === index + 1 && index < CHAPTERS.length - 1 ? index + 1 : index);

function menuPart(): { text(): string; buttons(redraw: () => void): HTMLElement[]; note(): string | null } {
  let sure = false;
  return {
    text: () => `Chapter ${progress.chapter + 1}: ${now().title}. ${now().intro}`,
    buttons: (redraw) => [button(sure ? 'Yes, start it over' : 'Start chapter over', () => { if (sure) { closePanel(); startOver(); } else { sure = true; redraw(); } }, sure ? 'red' : 'plain')],
    note: () => (sure ? 'Everything since this chapter began will be undone.' : null),
  };
}

export const chaptersModule: GameModule = {
  id: 'chapters',
  init() {
    corner.append(box);
    scene.add(arrow);
    addBonus('customers', (v) => v * (now().crowd ?? 1));
    menuParts.add(menuPart);
  },
  tick(dt) {
    drawGoals();
    drawArrow();
    if (page > 0 && (page -= dt) <= 0) openEnd();
    if ((check -= dt) > 0) return;
    check = 0.25;
    if (flow.playing && !miniOpen() && !panelOpen() && !isBusy() && goals().every(isDone)) winChapter();
  },
};

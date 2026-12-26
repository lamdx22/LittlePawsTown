// Lending a paw in somebody's shop: which shifts there are, how good the player has become at each, and the page after one.
// A new job is a module that plugs a `Shift` in here; the counter it stands behind is in shop.ts.
import { sfx } from '../core/audio';
import { slice, touch } from '../core/save';
import { slot } from '../core/slot';
import { button, closePanel, el, openPanel } from '../core/ui';
import { bonus } from '../core/bonus';
import { addCoins } from './bag';
import { coins, row } from './cells';
import type { NpcId } from './people';
import { chapter } from './progress';
import { role } from './role';
import { count } from './stats';
import { today } from './today';
import { plan } from './week';
import { phrase } from '../core/words';

export interface Shift {
  id: string;
  /** what one does there, as an invitation: "Serve tea" */
  name: string;
  host: NpcId;
  img: string;
  /** the first chapter (0-based) that has it */
  from: number;
  /** whoever has this trade works there from the first day on */
  trade?: string;
  /** what the player is called from level 1, 6, 11 and 21 on */
  titles: [string, string, string, string];
  /** what a level brings, besides coins */
  unlocks?: { level: number; text: string; img: string }[];
  /** who or what is waiting there now, in a few words */
  news(): string;
  /** somebody asked for the player, or a shift was left half done: it is shown first */
  waiting?(): boolean;
  /** faces of who is coming */
  faces?(): string[];
  start(): void;
}
export const shifts = slot<Shift>();
/** Whether the player may work there yet. */
export const isOpen = (s: Shift): boolean => s.from <= chapter() || (!!s.trade && s.trade === role.id);
export const openShifts = (): Shift[] => shifts.all().filter(isOpen);

const work = slice('work', () => ({
  /** what was learned at each shop */
  xp: {} as Record<string, number>,
  /** shifts worked since the start, and on `day` */
  all: {} as Record<string, number>, day: 0, now: {} as Record<string, number>,
}), { keep: true });

const TOP = 30;
const need = (level: number): number => 4 + 2 * level;
/** The level, and how far it is to the next one, from 0 to 1. */
export function skill(id: string): { level: number; part: number } {
  let xp = work.xp[id] ?? 0, level = 1;
  while (level < TOP && xp >= need(level)) xp -= need(level++);
  return { level, part: level === TOP ? 1 : xp / need(level) };
}
export const titleOf = (s: Shift, level = skill(s.id).level): string => s.titles[level >= 21 ? 3 : level >= 11 ? 2 : level >= 6 ? 1 : 0];
export const workedToday = (id: string): number => (work.day === today.day ? work.now[id] ?? 0 : 0);
export const worked = (id: string): number => work.all[id] ?? 0;

/** What a piece of work is worth to somebody who is this good at it, in a town that has grown this far. */
export const wage = (id: string, base: number): number => Math.round(base * (1 + 0.03 * (skill(id).level - 1)) * (1 + 0.16 * Math.max(0, chapter() - 1)));
/** Tips are doubled on the day of the week that belongs to this shop. */
export const tip = (id: string, base: number): number => wage(id, bonus('tips', base, id)) * (plan().shift === id ? 2 : 1);

export interface Sums { pay: number; tips: number; before: number }
/** One customer is happy: money and experience at once, so that nothing is lost when the player leaves. */
export function paid(id: string, sums: Sums, pay: number, tips: number, xp: number): void {
  sums.pay += pay;
  sums.tips += tips;
  addCoins(pay + tips);
  count('served');
  count(`served_${id}`);
  work.xp[id] = (work.xp[id] ?? 0) + xp;
  touch();
}
export const newSums = (id: string): Sums => ({ pay: 0, tips: 0, before: skill(id).level });

/** The page after a shift. `learned`: what the player knows now that they did not know before. */
export function finishShift(id: string, sums: Sums, learned: { img: string; name: string; text: string }[], after?: () => void): void {
  const s = shifts.all().find((q) => q.id === id)!, now = skill(id);
  if (work.day !== today.day) { work.day = today.day; work.now = {}; }
  work.now[id] = (work.now[id] ?? 0) + 1;
  work.all[id] = (work.all[id] ?? 0) + 1;
  count('shifts');
  count(`shifts_${id}`);
  const up = now.level > sums.before, gift = up ? 15 + 5 * now.level : 0;
  if (gift) addCoins(gift);
  const news = (s.unlocks ?? []).filter((u) => u.level > sums.before && u.level <= now.level);
  touch();
  sfx(up ? 'win' : 'good');
  let again = false;
  openPanel(up ? phrase`Level ${now.level}: ${titleOf(s)}` : 'What a good shift!', (b) => {
    b.append(el('div', { class: 'till' },
      el('div', {}, el('small', {}, 'Sold'), el('b', {}, coins(sums.pay))),
      el('div', {}, el('small', {}, plan().shift === id ? 'Tips, doubled today' : 'Tips'), el('b', {}, coins(sums.tips))),
      gift > 0 && el('div', {}, el('small', {}, 'New level'), el('b', {}, coins(gift)))));
    b.append(el('div', { class: 'list' },
      row(s.img, phrase`${titleOf(s)}, level ${now.level}`, el('i', { class: 'bar', style: `--p:${now.part}` })),
      ...news.map((u) => row(u.img, 'New', u.text)),
      ...learned.map((l) => row(l.img, l.name, l.text))));
  }, {
    img: s.img, tone: up ? 'var(--gold)' : 'var(--leaf)',
    foot: () => [button('Back to town', closePanel, 'plain'), button('Another shift', () => { again = true; closePanel(); }, 'main')],
    onClose: () => { if (again) s.start(); else after?.(); },
  });
}

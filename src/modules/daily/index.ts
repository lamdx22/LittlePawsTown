// The page of the day: a gift, then the question what the player would like to do, and three small jobs for on the way.
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import { flow } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import { HUB } from '../../core/hub';
import { addTool, openFromHud } from '../../core/hud';
import { place } from '../../core/module';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { me, walkTo } from '../../core/player';
import { slice, touch } from '../../core/save';
import { speak, talking } from '../../core/talk';
import { button, closePanel, coin, el, icon, icons, openPanel, toast } from '../../core/ui';
import { shot } from '../../core/view';
import { put } from '../../core/world';
import { addCoins, give } from '../../town/bag';
import { ITEMS, ITEM_IDS, label } from '../../town/items';
import type { ItemId } from '../../town/items';
import { NPCS } from '../../town/people';
import type { NpcId } from '../../town/people';
import { chapter } from '../../town/progress';
import { coins, link, row, tick } from '../../town/cells';
import { openShifts } from '../../town/shifts';
import { canMake, roomThings, stallNotes, todayCards, todayParts } from '../../town/slots';
import type { TodayCard } from '../../town/slots';
import { count, stat } from '../../town/stats';
import { dice, draw, today } from '../../town/today';
import { PASTIMES, isOn, plan } from '../../town/week';
import { CRAZE, CRAZE_SAYS, GIFTS, JOBS, JOBS_A_DAY, MORNING, ROW, allPay, boxSeed, jobPay } from './data';
import type { Gift, Job } from './data';
import { vi } from './vi';
import './style.css';
import { phrase, tr } from '../../core/words';

interface Task { id: string; /** the counter when it was put up */ base: number; paid: boolean }
const daily = slice('daily', () => ({
  /** the day of the last gift, and how many there were */
  gift: 0, given: 0,
  /** the day of these jobs and of this favourite */
  day: 0, jobs: [] as Task[], box: false, craze: '' as ItemId | '',
}), { keep: true });

// ───────── gifts ─────────
const giftWaits = (): boolean => daily.gift !== today.day;
const rowCoins = (): number => Math.min(ROW.most, today.row - 1) * ROW.each;
const listOf = (g: Gift): string[] => [...(g.coins ? [phrase`${g.coins} coins`] : []), ...Object.entries(g.items ?? {}).map(([k, n]) => phrase`${n} × ${label(k)}`)];
function takeGift(): void {
  if (!giftWaits()) return;
  const g = GIFTS[daily.given % GIFTS.length];
  daily.gift = today.day;
  daily.given++;
  addCoins((g.coins ?? 0) + rowCoins());
  for (const [k, n] of Object.entries(g.items ?? {})) give(k, n);
  count('gifts');
  touch();
  sfx('gift');
  burst(me.pos, CONFETTI, 46, { y: 1.7, up: 4.6, out: 2.4, size: 0.08, life: 1.8, g: 7, flat: true });
}

// ───────── jobs and today's favourite ─────────
const jobOf = (t: Task): Job | undefined => JOBS.find((j) => j.id === t.id);
const open = (): { t: Task; j: Job; v: number }[] => daily.jobs.flatMap((t) => {
  const j = jobOf(t);
  return j && place(j.at) ? [{ t, j, v: Math.min(j.n, Math.max(0, stat(j.stat) - t.base)) }] : [];
});
const boxWaits = (): boolean => { const all = open(); return !daily.box && all.length > 0 && all.every((q) => q.t.paid); };
const OPENS = 1;

function newDay(): void {
  const roll = dice(today.day);
  daily.day = today.day;
  daily.box = false;
  daily.jobs = draw(JOBS.filter((j) => j.from <= chapter() && place(j.at)), JOBS_A_DAY, roll).map((j) => ({ id: j.id, base: stat(j.stat), paid: false }));
  daily.craze = draw(ITEM_IDS.filter((i) => !ITEMS[i].noSale && !ITEMS[i].rare && ITEMS[i].from <= chapter() && canMake(i)), 1, roll)[0] ?? '';
  told.clear();
  touch();
}
function payJob(t: Task): void {
  if (t.paid) return;
  t.paid = true;
  addCoins(jobPay(chapter()));
  count('jobs');
  touch();
  sfx('coin');
}
function openBox(): void {
  if (!boxWaits()) return;
  daily.box = true;
  addCoins(allPay(chapter()));
  give(boxSeed(chapter()), 3);
  count('boxes');
  touch();
  sfx('gift');
  toast(phrase`${allPay(chapter())} coins and 3 × ${label(boxSeed(chapter()))}`);
  burst(me.pos, CONFETTI, 46, { y: 1.7, up: 4.6, out: 2.4, size: 0.08, life: 1.8, g: 7, flat: true });
}

// ───────── the page: first the gift, and nothing else; then what there is to do, and only then the small things ─────────
/** Seven days at a glance. */
function week(): HTMLElement {
  const n = daily.given % GIFTS.length;
  return el('div', { class: 'week' }, ...GIFTS.map((g, i) => el('div', { class: i < n ? 'had' : i === n ? 'now' : '' }, el('i', {}, i < n ? tick() : icon(g.img)), el('small', {}, `${daily.given - n + i + 1}`))));
}
const tomorrow = (): string => phrase`Tomorrow: ${listOf(GIFTS[daily.given % GIFTS.length]).join(tr(' and '))}`;
const jobs = (): ReturnType<typeof open> => (daily.day === today.day ? open() : []);
const collectable = (): boolean => boxWaits() || jobs().some((q) => !q.t.paid && q.v >= q.j.n);

const lead = (at: string) => (): void => { const p = place(at); if (p) walkTo(p.at().x, p.at().z + (p.front ?? 1)); };
/** Everything one can do today, the promised ones first, then what this day of the week is about. */
function choices(): TodayCard[] {
  const day = plan(), star = (c: TodayCard, on: boolean): [number, TodayCard] => [c.promised ? 0 : on ? 1 : 2, c];
  const all = [
    ...todayCards.all().flatMap((f) => { const c = f(); return c ? [star(c, false)] : []; }),
    ...openShifts().map((s) => star({ img: s.img, name: s.name, text: s.news(), faces: s.faces?.(), promised: s.waiting?.(), badge: day.shift === s.id ? 'Double tips' : undefined, run: () => s.start() }, day.shift === s.id)),
    ...(day.go ? [star({ img: day.img, name: day.go.name, text: day.text, badge: 'Today only', run: lead(day.go.at) }, true)] : []),
    ...PASTIMES.filter((p) => p.from <= chapter() && place(p.at) && p.at !== day.go?.at).map((p) => star({ img: p.img, name: p.name, text: p.text, run: lead(p.at) }, false)),
  ];
  return all.sort((a, b) => a[0] - b[0]).map(([, c]) => c);
}
function card(c: TodayCard, large: boolean): HTMLElement {
  return el(c.run ? 'button' : 'div', { class: large ? 'choice large' : 'choice', ...(c.run ? { onclick: () => { sfx('tap'); closePanel(); c.run!(); } } : {}) },
    c.badge && el('i', { class: 'badge' }, c.badge), icon(c.img),
    el('div', {}, el('b', {}, c.name), el('small', {}, c.text), large && !!c.faces?.length && el('span', { class: 'faces' }, ...c.faces.slice(0, 4).map((f) => icon(f)))));
}
const MANY = 5;

function openToday(): void {
  if (chapter() >= OPENS) count('noticed');
  openPanel(() => (giftWaits() ? 'A gift for you' : 'What would you like to do?'), (b, redraw) => {
    if (giftWaits()) { b.append(week()); return; }
    const all = jobs(), paid = all.filter((q) => q.t.paid).length;
    const list = choices().slice(0, MANY);
    b.append(el('div', { class: 'choices', style: `--n:${Math.max(1, list.length - 1)}` }, ...list.map((c, i) => card(c, i === 0))));
    const small = [
      all.length ? link('notice', 'Small jobs', daily.box ? 'All done for today' : collectable() ? 'There is something to collect!' : phrase`${paid} of ${all.length} done`, openJobs, collectable() ? el('i', { class: 'dot' }) : null) : null,
      ...todayParts.all().map((p) => p.draw(redraw)),
      all.length && daily.craze ? row(daily.craze, phrase`Everyone wants ${ITEMS[daily.craze].name.toLowerCase()}`, 'It sells for half as much again') : null,
    ].filter((e) => e !== null);
    if (small.length) b.append(el('h3', {}, 'On the way'), el('div', { class: 'list' }, ...small));
    b.append(el('p', { class: 'aside-note' }, tomorrow()));
  }, {
    img: () => (giftWaits() ? GIFTS[daily.given % GIFTS.length].img : plan().img), tone: 'var(--pink)',
    sub: () => {
      if (!giftWaits()) return el('span', {}, el('b', {}, plan().name), phrase`: ${plan().text.charAt(0).toLowerCase() + plan().text.slice(1)}`);
      const extra = rowCoins();
      return phrase`${listOf(GIFTS[daily.given % GIFTS.length]).join(tr(' and '))}${extra ? phrase`, and ${extra} coins for coming ${today.row} days in a row` : ''}`;
    },
    foot: (redraw) => [giftWaits() && button('Open today\'s gift', () => { takeGift(); redraw(); }, 'main')],
  });
}

function jobRow({ t, j, v }: ReturnType<typeof open>[number], redraw: () => void): HTMLElement {
  const e = t.paid ? row(j.img, j.text, '', tick())
    : v >= j.n ? row(j.img, j.text, 'Well done!', button(coins(jobPay(chapter())), () => { payJob(t); redraw(); }, 'gold'))
      : link(j.img, j.text, v > 0 && el('i', { class: 'bar', style: `--p:${v / j.n}` }), () => { closePanel(); lead(j.at)(); }, `${v}/${j.n}`);
  e.classList.add('job');
  if (t.paid) e.classList.add('paid');
  return e;
}
/** The three small jobs, on a page of their own. */
function openJobs(): void {
  const c = chapter();
  openPanel('Small jobs', (b, redraw) => { b.append(el('div', { class: 'list' }, ...jobs().map((q) => jobRow(q, redraw)))); }, {
    img: 'notice', tone: 'var(--gold)',
    sub: () => {
      const all = jobs(), paid = all.filter((q) => q.t.paid).length;
      if (daily.box) return 'All done. Three new ones hang here tomorrow';
      return el('span', {}, boxWaits() ? 'All three done! In the box:' : 'Three done, and the box is yours:', el('br'), el('b', {}, coin(), phrase` ${allPay(c)} and 3 ${label(boxSeed(c)).toLowerCase()}`),
        el('span', { class: 'pips', role: 'img', 'aria-label': phrase`${paid} of ${all.length} done` }, ...all.map((_, i) => el('i', { class: i < paid ? 'on' : '' }))));
    },
    foot: (redraw) => [button('Back', openToday, 'plain'), boxWaits() && button('Open the box', () => { openBox(); redraw(); }, 'main')],
  });
}

// ───────── in the town ─────────
const BOARD = new THREE.Vector3(HUB.notice.x, 0, HUB.notice.z);
let tool: HTMLElement;
let look = 0;
let since = 0;
let greeted = 0;
const told = new Set<string>();

function drawCoins(): void {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const x = c.getContext('2d')!;
  for (const [px, py, r] of [[56, 100, 40], [104, 104, 38], [80, 62, 42]]) {
    const g = x.createRadialGradient(px - r * 0.3, py - r * 0.4, 2, px, py, r);
    g.addColorStop(0, '#ffe89a'); g.addColorStop(0.55, '#f0b83e'); g.addColorStop(1, '#c98a1f');
    x.fillStyle = '#a8700f'; x.beginPath(); x.arc(px, py + 5, r, 0, 7); x.fill();
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    x.lineWidth = 4; x.strokeStyle = '#ffdf80'; x.beginPath(); x.arc(px, py, r * 0.8, 0, 7); x.stroke();
    x.fillStyle = '#b0741a';
    x.beginPath(); x.ellipse(px, py + r * 0.17, r * 0.3, r * 0.23, 0, 0, 7); x.fill();
    for (const [dx, dy] of [[-0.36, -0.08], [-0.13, -0.29], [0.13, -0.29], [0.36, -0.08]]) { x.beginPath(); x.arc(px + dx * r, py + dy * r, r * 0.11, 0, 7); x.fill(); }
  }
  icons.coins = c.toDataURL('image/png');
}

export const dailyModule: GameModule = {
  id: 'daily',
  words: { vi },
  places: { notice: { at: () => BOARD, front: 1.1, arrow: 2.7 } },
  icons() {
    shot('giftbox', ['giftbox'], 0.5, 0.45);
    shot('notice', ['notice'], 0.3, 0.2);
    drawCoins();
  },
  init() {
    put('notice', BOARD.x, BOARD.z, HUB.notice.r);
    setObstacles('notice', [-0.7, 0, 0.7].map((s) => ({ x: BOARD.x + s, z: BOARD.z, r: 0.28 })));
    tool = addTool('Today', 'giftbox', openToday);
    addBonus('price', (v, item) => (daily.craze === item && daily.day === today.day ? v * CRAZE : v));
    addBonus('customers', (v) => (isOn('market') ? v * 1.5 : v));
    roomThings.add({ spot: 'table', name: 'Your day', waiting: () => giftWaits() || collectable(), open: openToday });
    stallNotes.add(() => (daily.craze && daily.day === today.day ? phrase`Today's favourite is ${ITEMS[daily.craze].name.toLowerCase()}: it sells for half as much again.` : null));
  },
  reset() {
    since = 0;
    // starting a chapter over takes the counters back
    for (const { t, j } of open()) t.base = Math.min(t.base, stat(j.stat));
  },
  tick(dt) {
    if (flow.playing) since += dt;
    if ((look -= dt) > 0 || !flow.playing) return;
    look = 0.4;
    if (daily.day !== today.day && chapter() >= OPENS) newDay();
    const all = daily.day === today.day ? open() : [];
    tool.classList.toggle('new', giftWaits() || collectable() || openShifts().some((q) => q.waiting?.()) || todayCards.all().some((f) => { const c = f(); return !!c?.promised && !!c.run; }) || todayParts.all().some((p) => p.waiting()));
    for (const { t, j, v } of all) if (!t.paid && v >= j.n && !told.has(t.id)) { told.add(t.id); sfx('good'); toast(phrase`${j.text}: done! Your coins are at the notice board`); }
    if (giftWaits() && greeted !== today.day && since > 5 && today.visits > 1 && !talking()) {
      greeted = today.day;
      const [who, text] = MORNING[today.day % MORNING.length];
      speak([{ img: `face_${who}`, name: NPCS[who as NpcId].name, text }]);
    }
  },
  acts: () => [{ key: 'notice', at: BOARD, r: 1.7, img: 'notice', text: 'Today', body: [1.7, 1], run: () => openFromHud(openToday) }],
};

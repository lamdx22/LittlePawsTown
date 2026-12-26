// Truffle's cake table: stir, bake, spread the cream, put on what was asked for, and let them see it.
// One of the cakes is a clock, for the day Pip's mum comes home; which time it shows is up to the player.
import * as THREE from 'three';
import { glowMat, make, paint } from '../../core/assets';
import { sfx } from '../../core/audio';
import { flow } from '../../core/flow';
import { burst } from '../../core/fx';
import { HUB } from '../../core/hub';
import { openFromHud } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { slice, touch } from '../../core/save';
import type { Frame, Prop, Touch } from '../../core/stage';
import { button, el, icon, icons, toast } from '../../core/ui';
import { shot, snap, snapNow } from '../../core/view';
import { put } from '../../core/world';
import { befriend } from '../../town/friends';
import { CAKE, ICINGS, ICING_IDS, TOPPINGS, TOPPING_IDS, TOWN_TIME, TRAIN_TIME, buildCake, buildTopping, clockSays, keep, made, setHands } from '../../town/made';
import type { Cake, CakeParts, IcingId, ToppingId } from '../../town/made';
import { NPCS } from '../../town/people';
import type { NpcId } from '../../town/people';
import { finishShift, isOpen, newSums, paid, shifts, skill, tip, wage, worked } from '../../town/shifts';
import type { Shift, Sums } from '../../town/shifts';
import { SPOT, Shop, faceOf, guestOf, need, someGuests } from '../../town/shop';
import type { Guest } from '../../town/shop';
import { count } from '../../town/stats';
import { draw } from '../../town/today';
import { BAKE, CAKES, CLOCK, CLOCK_THANKS, FIRST, MOST, ORDERS, STIR } from './data';
import type { CakeOrder } from './data';
import { phrase } from '../../core/words';
import { vi } from './vi';

const ID = 'cake';
type Step = 'stir' | 'bake' | 'dress';
interface Job { guest: Guest; what: string; step: Step; /** taps so far, and those over the green */ taps: number; good: number; mark: ToppingId | ''; c: Cake; tries: number }
const cake = slice(ID, () => ({ shift: null as { jobs: Job[]; at: number; sums: Sums; learned: { img: string; name: string; text: string }[] } | null, last: '' }), { keep: true });

const level = (): number => skill(ID).level;
const order = (id: string): CakeOrder => (id === CLOCK.id ? CLOCK : ORDERS.find((o) => o.id === id) ?? FIRST);
function newShift(): NonNullable<typeof cake.shift> {
  const blank = (guest: Guest, what: string): Job => ({ guest, what, step: 'stir', taps: 0, good: 0, mark: '', tries: 0, c: { icing: '', bits: [], time: what === CLOCK.id ? 210 : null, for: guest.name } });
  const jobs = worked(ID) === 0 ? [blank(guestOf('dog'), FIRST.id), blank(guestOf('mouse'), CLOCK.id)]
    : ((g) => draw(ORDERS.filter((o) => o.from <= level() && o.id !== cake.last), CAKES, Math.random).map((o, i) => blank(g[i], o.id)))(someGuests(CAKES, Math.random, ['pig']));
  return { jobs, at: 0, sums: newSums(ID), learned: [] };
}

// ───────── is it what they wished for ─────────
const lying = (c: Cake, t: ToppingId): number => c.bits.filter(([k]) => k === t).length;
/** Twelve, three, six and nine. */
const MARKS: [number, number][] = [[0, -0.2], [0.2, 0], [0, 0.2], [-0.2, 0]];
type Fault = { key: 'icing' | 'marks' | 'time' } | { key: 'top'; t: ToppingId; more: boolean };
function faults(c: Cake, o: CakeOrder): Fault[] {
  const out: Fault[] = [];
  if (!c.icing || (o.icing && c.icing !== o.icing)) out.push({ key: 'icing' });
  for (const { t, n } of o.wants) { const d = lying(c, t) - n; if (d < 0 || (t === 'candle' && d > 0)) out.push({ key: 'top', t, more: d < 0 }); }
  if (o.clock && c.bits.length < MARKS.length) out.push({ key: 'marks' });
  if (o.clock && c.time !== TOWN_TIME && c.time !== TRAIN_TIME) out.push({ key: 'time' });
  return out;
}
function wrong(f: Fault, c: Cake, o: CakeOrder): string {
  switch (f.key) {
    case 'icing': return c.icing ? phrase`Mmm. But could the cream be ${ICINGS[o.icing!].name.toLowerCase()}?` : 'It is still wearing nothing! Some cream, please.';
    case 'marks': return 'A clock needs its twelve, three, six and nine.';
    case 'time': return phrase`Our clock says ${clockSays(TOWN_TIME)} when the train comes. The ticket says ${clockSays(TRAIN_TIME)}. Either is fine!`;
    case 'top': return f.t === 'candle' ? (f.more ? 'Count the candles with me? There are a few missing.' : 'That is a lot of candles! Nobody is that old yet.') : phrase`A few more ${TOPPINGS[f.t].name.toLowerCase()}, please. I asked for ${o.wants.find((w) => w.t === f.t)!.n}.`;
  }
}
const DISH: Record<ToppingId, string> = { strawberry: '#fff1dc', carrot: '#a9d3c4', cookie: '#ffd9a8', candle: '#ffc9d6', choc: '#fff1dc', flower: '#c9d9f2' };

let pictures = false;
function takePictures(): void {
  if (pictures) return;
  pictures = true;
  for (const t of TOPPING_IDS) snap(`tp_${t}`, buildTopping(t), 0.3, 0.8);
  ICING_IDS.forEach((k, i) => { const o = buildCake({ icing: k, bits: [], time: null, for: '' }, false).g; if (i < ICING_IDS.length - 1) snap(`cream_${k}`, o, 0.3, 0.5); else snapNow(`cream_${k}`, o, 0.3, 0.5); });
}

const MIX: Record<'tall' | 'wide', Frame> = { tall: { look: [0, 0.26, 0.12], pitch: 0.62, w: 0.6, h: 0.98 }, wide: { look: [0, 0.2, 0.1], pitch: 0.6, w: 1.2, h: 0.72 } };
const TOP: Record<'tall' | 'wide', Frame> = { tall: { look: [0, 0.2, 0.12], pitch: 0.86, w: 0.7, h: 1.0 }, wide: { look: [0, 0.2, 0.14], pitch: 0.84, w: 1.35, h: 0.76 } };
/** Straight from above, to turn the hands. */
const DIAL: Record<'tall' | 'wide', Frame> = { tall: { look: [0, 0.3, 0.2], pitch: 1.12, w: 0.56, h: 0.86 }, wide: { look: [0, 0.26, 0.2], pitch: 1.1, w: 1.1, h: 0.62 } };
const SHOW: Record<'tall' | 'wide', Frame> = { tall: { look: [0, 0.44, 0], pitch: 0.42, w: 0.72, h: 1.08 }, wide: { look: [0, 0.32, -0.1], pitch: 0.4, w: 1.5, h: 0.83 } };
const AT = new THREE.Vector3(0, 0, 0.14);
const TAU = Math.PI * 2;
const around = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

function open(): void {
  const shift = (cake.shift ??= newShift());
  touch();
  takePictures();
  const teaching = worked(ID) === 0;
  let job: Job | null = null, busy = true, help = teaching, handed: (() => void) | null = null;
  const shop = new Shop({ cloth: '#ff9fbd', frame: SHOW, leave: () => { shop.close(); toast('Your cake waits here, just as it is'); }, tick });
  const { stage } = shop;
  const jar = shop.add('tipjar', 0.6, 0, -0.42);

  // ───────── the bowl ─────────
  const bowl = new THREE.Group(), whisk = make('whisk');
  const batter = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.16, 0.05, 40), new THREE.MeshLambertMaterial({ color: '#fbe3ae' }));
  batter.position.y = 0.12;
  const flour = [0, 1, 2, 3, 4].map((i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 8), new THREE.MeshLambertMaterial({ color: '#fffaf0' })); m.scale.y = 0.3; m.position.set(Math.cos(i * 1.4) * 0.11, 0.147, Math.sin(i * 1.4) * 0.11); return m; });
  const ringOf = (color: string, a: number, y: number): THREE.Mesh => { const m = new THREE.Mesh(new THREE.RingGeometry(0.293, 0.35, 48, 1, -a / 2, a), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
  const track = ringOf('#fff8ea', TAU, 0.2), green = ringOf('#7fcf4d', STIR.green, 0.204);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 14), new THREE.MeshPhongMaterial({ color: '#ee5f52', shininess: 60 }));
  const rail = new THREE.Group();
  rail.add(green);
  bowl.add(make('mixbowl'), batter, ...flour, whisk, track, rail, dot);
  bowl.scale.setScalar(1.18);
  bowl.position.set(0, -0.7, 0.2);
  shop.top.add(bowl);
  let turn = 0, pause = 0;
  const stirrer = stage.prop(bowl, { name: 'Stir', r: 0.4, mid: [0, 0.16, 0], shown: false, label: '', down: stir });
  function stir(): void {
    if (!job || busy || job.step !== 'stir' || pause > 0) return;
    const hit = Math.abs(around(turn - rail.rotation.y)) < STIR.green / 2 + 0.07;
    job.taps++;
    shop.hush();
    if (hit) job.good++;
    touch();
    sfx(hit ? 'good' : 'dig');
    stage.pop(hit ? ['Smooth!', 'Lovely!', 'Just right!'][job.taps % 3] : 'Splat!', bowl.position.clone().setY(0.45));
    if (hit) burst(bowl.position, ['#fff6d8', '#ffd75c'], 10, { y: 0.35, up: 1.3, out: 0.6, size: 0.02, g: 3 });
    pause = 0.5;
    if (job.taps >= STIR.taps) void toOven(); else rail.rotation.y += 2.1 + Math.random() * 1.6;
  }

  // ───────── the oven ─────────
  const oven = shop.add('oven', 0, -0.9, 0.02), mitt = shop.add('mitt', -0.47, -0.7, 0.42);
  const light = glowMat.clone();
  (oven.children[1] as THREE.Mesh).material = light;
  oven.scale.setScalar(1.1);
  let baking = 0, done = false;
  const glove = stage.prop(mitt, { name: 'Take it out', r: 0.2, mid: [0, 0.16, 0], shown: false, down: () => { if (done && job && (job.mark || !order(job.what).clock)) void outOfOven(); } });
  async function toOven(): Promise<void> {
    if (!job) return;
    busy = true;
    await stage.wait(0.6);
    if (!job) return;
    if (job.good === STIR.taps) stage.pop('So smooth! There is enough left for cookies', bowl.position.clone().setY(0.5), 'tp_cookie');
    job.step = 'bake';
    touch();
    startBaking();
  }
  function startBaking(): void {
    baking = BAKE;
    done = false;
    busy = false;
    shop.hush();
    stage.frame = SHOW;
    sfx('tap');
    keys();
  }
  async function outOfOven(): Promise<void> {
    if (!job || busy) return;
    busy = true;
    job.step = 'dress';
    touch();
    sfx('good');
    keys();
    await stage.wait(0.25);
    stage.frame = view();
    redraw();
    burst(AT, ['#ffffff', '#fff4e4'], 12, { y: 0.5, up: 0.9, out: 0.35, size: 0.06, life: 1.4, g: -0.3 });
    busy = false;
    keys();
  }

  // ───────── cream and what goes on top ─────────
  const table = new THREE.Group();
  table.position.set(AT.x, -0.8, AT.z);
  shop.top.add(table);
  let parts: CakeParts | null = null, fresh = 0;
  const view = (): typeof TOP => (job && order(job.what).clock && job.c.bits.length >= MARKS.length ? DIAL : TOP);
  const shows = (): Cake => { const c = job!.c; return order(job!.what).clock && c.bits.length < MARKS.length ? { ...c, time: null } : c; };
  function redraw(isNew = false): void {
    parts?.g.removeFromParent();
    parts = null;
    if (job && job.step === 'dress') { parts = buildCake(shows()); table.add(parts.g); if (!busy) stage.frame = view(); }
    fresh = isNew ? 1 : 0;
    slip();
    keys();
  }
  const ghost = new THREE.Group();
  ghost.visible = false;
  shop.top.add(ghost);
  function spots(): [number, number][] {
    if (job && order(job.what).clock) return MARKS;
    const ring = (n: number, r: number, off: number): [number, number][] => Array.from({ length: n }, (_, i) => { const a = (((i * 5) % n) / n) * TAU + off; return [Math.sin(a) * r, Math.cos(a) * r]; });
    return [...ring(8, 0.2, Math.PI), ...ring(5, 0.1, 0), [0, 0]];
  }
  const free = ([x, z]: [number, number], r = 0.055): boolean => !job!.c.bits.some(([, a, b]) => Math.hypot(a - x, b - z) < r);
  function lay(t: ToppingId, at?: [number, number]): void {
    if (!job || busy) return;
    const { c } = job, clock = order(job.what).clock;
    if (!c.icing) { sfx('bad'); stage.pop('Cream first!', table.position.clone().setY(0.55)); return; }
    if (c.bits.length >= (clock ? MARKS.length : MOST)) { sfx('bad'); return; }
    let p = at;
    if (p && clock) p = MARKS.filter((q) => free(q)).sort((a, b) => Math.hypot(a[0] - p![0], a[1] - p![1]) - Math.hypot(b[0] - p![0], b[1] - p![1]))[0];
    p ??= spots().find((q) => free(q)) ?? [(Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3];
    c.bits.push([t, Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000]);
    touch();
    sfx('pop');
    redraw(true);
    if (clock && c.bits.length === MARKS.length) sfx('good');
  }
  interface Dish { o: THREE.Group; p: Prop; t?: ToppingId; k?: IcingId; low: number }
  const dish = (color: string): THREE.Group => { const g = new THREE.Group(), b = make('sweetbowl', paint, true, { wall: color }); g.add(b); g.scale.setScalar(0.9); shop.top.add(g); return g; };
  const creams: Dish[] = ICING_IDS.filter((k) => ICINGS[k].from <= level()).map((k) => {
    const o = dish('#ffffff'), m = new THREE.MeshPhongMaterial({ color: ICINGS[k].wall, shininess: 25 });
    for (const [r, y, s] of [[0.118, 0.07, 0.42], [0.085, 0.105, 0.5], [0.05, 0.14, 0.6], [0.02, 0.17, 1]]) { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 14), m); q.scale.y = s; q.position.y = y; q.castShadow = true; o.add(q); }
    return { o, k, low: 1, p: stage.prop(o, { name: phrase`${ICINGS[k].name} cream`, label: ICINGS[k].name, r: 0.16, mid: [0, 0.09, 0], shown: false, down: () => {
      if (!job || busy || job.c.icing === k) return;
      job.c.icing = k;
      touch();
      sfx('splash');
      redraw();
      burst(table.position, [ICINGS[k].wall, '#ffffff'], 16, { y: 0.45, up: 1.1, out: 0.8, size: 0.028, g: 3 });
    } }) };
  });
  const dishes: Dish[] = TOPPING_IDS.filter((t) => TOPPINGS[t].from <= level()).map((t) => {
    const o = dish(DISH[t]);
    for (let i = 0; i < 7; i++) { const b = buildTopping(t), a = i * 2.4, r = 0.03 * Math.sqrt(i); b.position.set(Math.cos(a) * r * 1.6, 0.055 + (i === 0 ? 0.03 : 0), Math.sin(a) * r * 1.6); b.rotation.set(Math.sin(a) * 0.4, a, Math.cos(a) * 0.4); b.scale.setScalar(0.85); o.add(b); }
    const at = (q: Touch): [number, number] => { const p = stage.level(q, CAKE.top); return [p.x - table.position.x, p.z - table.position.z]; };
    return { o, t, low: 1, p: stage.prop(o, { name: TOPPINGS[t].name, r: 0.15, mid: [0, 0.08, 0], shown: false,
      down: () => { ghost.clear(); ghost.add(buildTopping(t)); },
      move: (q) => { if (!job || busy) return; const [x, z] = at(q), on = Math.hypot(x, z) < CAKE.r + 0.05; ghost.visible = true; ghost.position.set(table.position.x + x, CAKE.top + (on ? 0.03 : 0.08), table.position.z + z); },
      up: (moved, q) => { ghost.visible = false; if (!moved) { lay(t); return; } const [x, z] = at(q), d = Math.hypot(x, z); if (d > CAKE.r + 0.08) { sfx('page'); return; } const k = Math.min(1, CAKE.r / Math.max(d, 1e-3)); lay(t, [x * k, z * k]); },
    }) };
  });

  // ───────── the hands of the clock ─────────
  const dial = stage.prop(table, {
    name: 'Turn the hands', r: 0.27, mid: [0, CAKE.top, 0], shown: false, label: '',
    move: (q) => {
      if (!job || busy || !parts?.hands) return;
      const p = stage.level(q, CAKE.top), a = Math.atan2(p.x - table.position.x, -(p.z - table.position.z));
      let m = Math.round(((a + TAU) % TAU) / TAU * 60) % 60;
      // it catches a little on the two times that matter
      if (Math.abs(m - 56) <= 1) m = 56; else if (m <= 1 || m >= 59) m = 0;
      const was = job.c.time!, hour = Math.floor(was / 60), all = [hour - 1, hour, hour + 1].map((h) => h * 60 + m).sort((x, y) => Math.abs(x - was) - Math.abs(y - was));
      turnTo(Math.min(299, Math.max(180, all[0])));
    },
    up: (moved) => { if (!moved && job && !busy) { const t = job.c.time === TOWN_TIME ? TRAIN_TIME : TOWN_TIME; turnTo(t); } },
  });
  function turnTo(t: number): void {
    if (!job || job.c.time === t || !parts?.hands) return;
    job.c.time = t;
    touch();
    setHands(parts.hands, t);
    sfx(t === TOWN_TIME || t === TRAIN_TIME ? 'good' : 'tap');
    keys();
  }

  // ───────── words and buttons ─────────
  function slip(): void {
    if (!job) { shop.ticket(null); return; }
    const o = order(job.what), { c } = job, ok = (e: HTMLElement, yes: boolean): HTMLElement => { e.classList.toggle('ok', yes); return e; };
    shop.ticket([
      icon(faceOf(job.guest)),
      o.icing ? ok(need(`cream_${o.icing}`, c.icing === o.icing ? '✓' : undefined, phrase`${ICINGS[o.icing].name} cream`), c.icing === o.icing) : null,
      ...o.wants.map(({ t, n }) => ok(need(`tp_${t}`, `${n}`, phrase`${n} ${TOPPINGS[t].name}`), t === 'candle' ? lying(c, t) === n : lying(c, t) >= n)),
      ...(o.clock ? [need('napkin', clockSays(TOWN_TIME), 'What the town clock says'), el('small', {}, 'or'), need('ticket', clockSays(TRAIN_TIME), 'What the ticket says')] : []),
    ], () => { help = !help; sfx('tap'); });
  }
  function keys(): void {
    if (!job || busy) { shop.buttons(); return; }
    const o = order(job.what), { c } = job;
    if (job.step === 'bake' && o.clock) {
      shop.buttons(el('div', { class: 'pick' }, el('b', {}, 'What marks the hours?'), el('div', { class: 'cards' }, ...(['strawberry', 'carrot'] as const).map((t) =>
        el('button', { class: job!.mark === t ? 'card pic on' : 'card pic', onclick: () => { job!.mark = t; touch(); sfx('pop'); keys(); } }, icon(`tp_${t}`), TOPPINGS[t].name)))));
      return;
    }
    if (job.step !== 'dress') { shop.buttons(); return; }
    const ready = !faults(c, o).length;
    const off = button('Take one off', () => { if (!job?.c.bits.length || busy) return; job.c.bits.pop(); touch(); sfx('page'); redraw(); }, '');
    off.disabled = !c.bits.length;
    const show = button('Show it', () => void tryOn(), ready ? 'main' : '');
    show.disabled = !c.icing;
    const times = !!o.clock && c.bits.length === MARKS.length && el('div', { class: 'times' }, ...[[TOWN_TIME, 'the town clock'], [TRAIN_TIME, 'the ticket']].map(([t, s]) => el('button', { class: c.time === t ? 'card on' : 'card', onclick: () => turnTo(t as number) }, el('b', {}, clockSays(t as number)), ` ${s}`)));
    shop.buttons(times, off, show);
  }
  async function tryOn(): Promise<void> {
    if (!job || busy) return;
    const j = job, o = order(j.what), bad = faults(j.c, o)[0];
    busy = true;
    keys();
    stage.frame = SHOW;
    await stage.wait(0.7);
    if (!bad) { handed?.(); return; }
    j.tries++;
    touch();
    sfx('bad');
    shop.say(wrong(bad, j.c, o));
    await stage.wait(2.1);
    help = true;
    shop.hush();
    stage.frame = view();
    busy = false;
    keys();
  }

  // ───────── time ─────────
  const to = new THREE.Vector3();
  function tick(dt: number): void {
    const k = 1 - Math.exp(-dt * 9), step = job?.step, tall = stage.tall, o = job && order(job.what), f = job && !busy && help && step === 'dress' ? faults(job.c, o!)[0] : null;
    const rise = (q: THREE.Object3D, up: boolean, y = 0, low = -0.75): void => { q.position.y += ((up ? y : low) - q.position.y) * k; q.visible = q.position.y > low + 0.12; };
    jar.visible = step !== 'dress' || busy;
    // stirring
    rise(bowl, step === 'stir');
    stirrer.shown = step === 'stir' && !busy;
    if (step === 'stir') {
      pause = Math.max(0, pause - dt);
      if (!busy && !pause) turn = (turn + dt * STIR.speed) % TAU;
      const x = Math.cos(turn), z = -Math.sin(turn), smooth = (job!.taps + (pause ? 1 - pause * 2 : 0)) / STIR.taps;
      dot.position.set(x * 0.32, 0.215, z * 0.32);
      whisk.position.set(x * 0.09, 0.13, z * 0.09);
      whisk.rotation.set(-z * -0.35, 0, -x * 0.35);
      batter.rotation.y = -turn * 0.4;
      flour.forEach((m, i) => { const s = Math.max(0, 1 - smooth * 1.05); m.visible = s > 0.02; m.scale.set(s, s * 0.3, s); m.position.set(Math.cos(i * 1.4 + turn * 0.4) * 0.11, 0.147, -Math.sin(i * 1.4 + turn * 0.4) * 0.11); });
      const over = Math.abs(around(turn - rail.rotation.y)) < STIR.green / 2;
      stirrer.label = help ? (over ? 'Now!' : 'Tap when the red dot is over the green') : '';
      stirrer.glow = help && over && !busy;
      (green.material as THREE.MeshBasicMaterial).color.set(over ? '#97e65f' : '#7fcf4d');
      if (!pause && Math.floor(flow.now * 1.4) !== Math.floor((flow.now - dt) * 1.4)) sfx('page');
    }
    // baking
    rise(oven, step === 'bake', 0, -0.95);
    if (step === 'bake') {
      if (baking > 0 && (baking -= dt) <= 0) { done = true; sfx('bell'); }
      light.color.setScalar(done ? 1.15 : 0.72 + 0.2 * Math.sin(flow.now * 7) + 0.1 * Math.sin(flow.now * 17));
      const wob = done ? Math.sin(flow.now * 22) * 0.012 : Math.sin(flow.now * 9) * 0.004;
      oven.scale.set(1.1 + wob, 1.1 - wob, 1.1);
      if (Math.floor(flow.now * 2.5) !== Math.floor((flow.now - dt) * 2.5)) burst(to.set(oven.position.x + 0.17, 0.66, -0.06), ['#ffffff', '#fff1dc'], 1, { y: 0, up: 0.5, out: 0.08, size: 0.05, life: 1.2, g: -0.3, spread: 0.01 });
    }
    const take = step === 'bake' && done && (!!job!.mark || !o!.clock);
    rise(mitt, take);
    mitt.rotation.z = take ? Math.sin(flow.now * 9) * 0.12 : 0;
    glove.shown = take && !busy;
    glove.glow = take;
    // dressing
    rise(table, step === 'dress');
    const dress = step === 'dress' && !busy, full = !!o?.clock && !!job && job.c.bits.length >= MARKS.length;
    const row = (d: Dish, i: number, n: number, on: boolean, z: number, side: number, aside = false): void => {
      d.low += ((on ? 0 : 1) - d.low) * k;
      if (tall) to.set((i - (n - 1) / 2) * Math.min(0.31, 1.24 / Math.max(1, n)), -d.low * 0.7, z);
      else to.set(side * (0.62 + 0.32 * Math.floor(i / 2)), -d.low * 0.7, -0.08 + 0.36 * (i % 2));
      d.o.position.copy(to);
      d.o.scale.setScalar(tall && (aside || n > 5) ? 0.74 : 0.9);
      d.o.visible = d.low < 0.85;
      d.p.shown = on && d.low < 0.25;
      if (d.t) d.p.label = n > 5 ? TOPPINGS[d.t].short : TOPPINGS[d.t].name;
    };
    creams.forEach((d, i) => { row(d, i, creams.length, dress && !full, job?.c.icing ? 1.08 : 0.68, -1, !!job?.c.icing); d.p.glow = f?.key === 'icing' && (!o!.icing || o!.icing === d.k); });
    const mine = o?.clock ? dishes.filter((d) => d.t === job?.mark) : dishes;
    for (const d of dishes) { const i = mine.indexOf(d); row(d, Math.max(0, i), mine.length, dress && i >= 0 && !full && !!job?.c.icing, 0.66, 1); d.p.glow = !!f && ((f.key === 'top' && f.more && f.t === d.t) || (f.key === 'marks' && i >= 0)); }
    dial.shown = dress && full;
    dial.glow = f?.key === 'time';
    dial.label = f?.key === 'time' ? 'Turn the hands' : '';
    if (fresh > 0 && parts) { fresh = Math.max(0, fresh - dt * 4); const b = parts.bits[parts.bits.length - 1]; if (b) b.position.y = CAKE.top + fresh * fresh * 0.2; }
    stage.view.querySelector('.shop-keys .main')?.classList.toggle('beat', help && !busy);
  }

  async function run(): Promise<void> {
    await stage.wait(0.5);
    while (shift.at < shift.jobs.length) {
      const j = shift.jobs[shift.at], o = order(j.what);
      stage.frame = SHOW;
      await shop.enter(j.guest, shift.at, shift.jobs.length);
      job = j;
      help = teaching;
      rail.rotation.y = 1.2 + Math.random() * 3;
      turn = 0;
      shop.say(o.ask);
      redraw();
      await stage.wait(1.6);
      busy = false;
      if (j.step === 'stir') stage.frame = MIX; else if (j.step === 'bake') startBaking(); else { shop.hush(); stage.frame = view(); }
      redraw();
      await new Promise<void>((f) => { handed = f; });
      handed = null;
      busy = true;
      job = null;
      shop.buttons();
      shop.ticket(null);
      const tips = tip(ID, 3 + (j.tries ? 0 : 3) + (j.good === STIR.taps ? 4 : j.good));
      paid(ID, shift.sums, wage(ID, o.pay), tips, j.tries ? 2 : 3);
      if (j.guest.id in NPCS) befriend(j.guest.id as NpcId, 1);
      keep('cakes', j.c);
      if (o.clock && !made.cake) {
        made.cake = JSON.parse(JSON.stringify(j.c)) as Cake;
        count('mumcake');
        shift.learned.push({ img: 'cake_party', name: 'Pip has a cake for the station', text: phrase`It says ${clockSays(j.c.time!)}` });
      }
      shift.at++;
      touch();
      shop.pay(wage(ID, o.pay), tips);
      shop.say(o.clock ? CLOCK_THANKS[j.c.time === TOWN_TIME ? 'town' : 'train'] : o.thanks, 'cheer');
      burst(new THREE.Vector3(SPOT.x, 0.6, SPOT.z + 0.3), ['#ff9fbd', '#ffd75c', '#ffffff'], 22, { up: 1.8, out: 0.9, size: 0.03, g: 4 });
      const gift = new THREE.Group();
      gift.position.copy(table.position);
      shop.top.add(gift);
      gift.add(buildCake(j.c, false).g);
      gift.position.y = 0.146;
      table.children.filter((q) => q === parts?.g).forEach((q) => { q.clear(); q.add(make('cakestand')); });
      await stage.wait(0.5);
      await shop.take(gift, 0.68, 0.46);
      await stage.wait(2.6);
      await shop.leave();
      cake.last = j.what;
    }
    const { sums, learned } = shift;
    cake.shift = null;
    touch();
    shop.close();
    light.dispose();
    finishShift(ID, sums, learned);
  }
  void run();
}

/** What the ticket for the four o'clock train looks like. */
function drawTicket(): void {
  const c = document.createElement('canvas');
  c.width = c.height = 200;
  const x = c.getContext('2d')!;
  x.translate(100, 100); x.rotate(-0.16); x.translate(-100, -100);
  x.fillStyle = '#e9b84e'; x.beginPath(); x.roundRect(14, 50, 172, 104, 14); x.fill();
  x.fillStyle = '#fff6da'; x.beginPath(); x.roundRect(20, 56, 160, 92, 10); x.fill();
  x.globalCompositeOperation = 'destination-out';
  for (const y of [102]) for (const px of [14, 186]) { x.beginPath(); x.arc(px, y, 13, 0, 7); x.fill(); }
  x.globalCompositeOperation = 'source-over';
  x.setLineDash([7, 7]); x.lineWidth = 3; x.strokeStyle = '#d9b46a'; x.beginPath(); x.moveTo(134, 62); x.lineTo(134, 142); x.stroke(); x.setLineDash([]);
  x.fillStyle = '#ee5f52'; x.font = '800 50px Baloo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('4:00', 78, 106);
  x.fillStyle = '#8a5a35'; for (const y of [82, 100, 118]) x.fillRect(146, y, 22, 5);
  icons.ticket = c.toDataURL('image/png');
}

const TABLE = new THREE.Vector3(HUB.caketable.x, 0, HUB.caketable.z);
export const cakeShift: Shift = {
  id: ID, name: 'Bake a cake', host: 'pig', img: 'cake_party', from: 2, trade: 'baker',
  titles: ['Apprentice', 'Baker', 'Cake expert', 'Cake master'],
  unlocks: [...ICING_IDS.filter((k) => ICINGS[k].from > 1).map((k) => ({ level: ICINGS[k].from, text: phrase`${ICINGS[k].name} cream`, img: 'cake_party' })), ...TOPPING_IDS.filter((t) => TOPPINGS[t].from > 1).map((t) => ({ level: TOPPINGS[t].from, text: TOPPINGS[t].name, img: `tp_${t}` }))],
  news() {
    const s = cake.shift;
    if (s && (s.at || s.jobs[0].taps)) return 'A cake is waiting for you, half done';
    return worked(ID) ? 'Somebody has something to celebrate' : 'Pip wants a cake that is a clock';
  },
  waiting: () => !!cake.shift && (cake.shift.at > 0 || cake.shift.jobs[0].taps > 0),
  faces: () => (cake.shift ? cake.shift.jobs.slice(cake.shift.at).map((j) => faceOf(j.guest)) : worked(ID) === 0 ? ['face_dog', 'face_mouse'] : []),
  start: open,
};

export const cakeModule: GameModule = {
  id: ID,
  words: { vi },
  places: { caketable: { at: () => TABLE, front: 1.1, arrow: 2.4 } },
  icons() {
    snap('cake_party', buildCake({ icing: 'berry', time: null, for: '', bits: [...[0, 1, 2, 3, 4, 5].map((i): Cake['bits'][number] => ['strawberry', Math.sin(i * 1.047) * 0.17, Math.cos(i * 1.047) * 0.17]), ['candle', -0.05, -0.02], ['candle', 0.05, 0.02]] }).g, 0.3, 0.42);
    drawTicket();
    if (!icons.napkin) shot('napkin', ['napkin'], 0.2, 1.2);
  },
  init() {
    put('caketable', TABLE.x, TABLE.z, HUB.caketable.r);
    setObstacles('caketable', [{ x: TABLE.x, z: TABLE.z, r: 0.72 }]);
    shifts.add(cakeShift, 3);
  },
  acts: () => [{ key: 'caketable', at: TABLE, r: 1.6, img: 'cake_party', text: isOpen(cakeShift) ? 'Bake a cake' : phrase`Opens in chapter ${cakeShift.from + 1}`, off: !isOpen(cakeShift), body: [1.6, 0.8], run: () => { if (isOpen(cakeShift)) openFromHud(open); } }],
};

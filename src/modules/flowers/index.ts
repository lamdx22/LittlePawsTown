// Mochi's flower cart: somebody needs a bouquet. Choose stems, look at it from all sides, let them hold it, tie it, write the card.
// The first one that matters is for Pip's mum; it is kept exactly as it was made, for the day her train comes in.
import * as THREE from 'three';
import { make, paint } from '../../core/assets';
import { sfx } from '../../core/audio';
import { flow } from '../../core/flow';
import { burst } from '../../core/fx';
import { HUB } from '../../core/hub';
import { openFromHud } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { slice, touch } from '../../core/save';
import type { Prop } from '../../core/stage';
import { button, el, icon, toast } from '../../core/ui';
import { snap, snapNow } from '../../core/view';
import { put } from '../../core/world';
import { befriend } from '../../town/friends';
import { FLOWERS, FLOWER_IDS, SLOTS, bloomAt, buildBouquet, keep, made } from '../../town/made';
import type { Bouquet, FlowerId, Tint } from '../../town/made';
import { NPCS } from '../../town/people';
import type { NpcId } from '../../town/people';
import { chapter } from '../../town/progress';
import { finishShift, newSums, paid, shifts, skill, tip, wage, worked } from '../../town/shifts';
import type { Shift, Sums } from '../../town/shifts';
import { SPOT, Shop, faceOf, guestOf, need, someGuests } from '../../town/shop';
import type { Guest } from '../../town/shop';
import { smallTalk } from '../../town/slots';
import { count, stat } from '../../town/stats';
import { draw } from '../../town/today';
import { BOWS, BUNCHES, COLOUR, FIRST, LOOKS, MUM, OCCASIONS, PAPERS } from './data';
import type { Occasion } from './data';
import { phrase } from '../../core/words';
import { vi } from './vi';

const ID = 'flowers';
const OPENS = 1;
interface Job { guest: Guest; what: string; b: Bouquet; /** they have held it, and it is right */ fits: boolean; tries: number }
const flowers = slice(ID, () => ({ shift: null as { jobs: Job[]; at: number; sums: Sums; learned: { img: string; name: string; text: string }[] } | null, last: '' }), { keep: true });

const level = (): number => skill(ID).level;
const have = (): FlowerId[] => FLOWER_IDS.filter((f) => FLOWERS[f].from <= level());
const occasion = (id: string): Occasion => (id === MUM.id ? MUM : OCCASIONS.find((o) => o.id === id) ?? FIRST);
/** Everything it asks for can be had already. */
const possible = (o: Occasion): boolean => o.from <= level() && o.wants.every((w) => have().some((f) => FLOWERS[f].tint === w.tint));
function newShift(): NonNullable<typeof flowers.shift> {
  const blank = (guest: Guest, what: string): Job => ({ guest, what, fits: false, tries: 0, b: { stems: [], wrap: PAPERS[Math.floor(Math.random() * PAPERS.length)], bow: '', note: '', turn: 0, for: guest.name } });
  const jobs = worked(ID) === 0 ? [blank(guestOf('duck'), FIRST.id), blank(guestOf('mouse'), MUM.id)]
    : ((g) => draw(OCCASIONS.filter((o) => possible(o) && o.id !== flowers.last), BUNCHES, Math.random).map((o, i) => blank(g[i], o.id)))(someGuests(BUNCHES, Math.random, ['bunny']));
  return { jobs, at: 0, sums: newSums(ID), learned: [] };
}

// ───────── is it what they need ─────────
const of = (b: Bouquet, t: Tint): number => b.stems.filter(([f]) => FLOWERS[f].tint === t).length;
type Fault = { key: 'few' | 'many' | 'no' | 'kinds' } | { key: 'want'; tint: Tint };
function faults(b: Bouquet, o: Occasion): Fault[] {
  const out: Fault[] = [], n = b.stems.length;
  if (o.no && of(b, o.no)) out.push({ key: 'no' });
  if (n > o.max) out.push({ key: 'many' });
  for (const w of o.wants) if (of(b, w.tint) < w.n) out.push({ key: 'want', tint: w.tint });
  if (o.kinds && new Set(b.stems.map(([f]) => f)).size < o.kinds) out.push({ key: 'kinds' });
  if (n < o.min) out.push({ key: 'few' });
  return out;
}
function wrong(f: Fault, o: Occasion, g: Guest): string {
  switch (f.key) {
    case 'few': return phrase`It looks a little lonely. At least ${o.min} stems, please?`;
    case 'many': return g.id === 'mouse' ? 'I can only see flowers! Is anybody there? Could you take one out?' : 'Hello? Where did everybody go? One or two fewer, please.';
    case 'no': return phrase`Lovely, but nothing ${COLOUR[o.no!]} in it, please.`;
    case 'kinds': return phrase`More kinds of flowers, please! At least ${o.kinds!}.`;
    case 'want': return phrase`A little more ${COLOUR[f.tint]} would be perfect.`;
  }
}
const TINT_IMG = (t: Tint): string => `fl_${FLOWER_IDS.find((f) => FLOWERS[f].tint === t)!}`;

// ───────── the shift ─────────
/** Where the bouquet stands while it is made. */
const HOLD = new THREE.Vector3(0, 0.05, 0.5);
const SHELF = 0.95;
let pictures = false;
function takePictures(): void {
  if (pictures) return;
  pictures = true;
  BOWS.forEach((b, i) => { const o = make('bow', paint, false, { roof: b.color }); if (i < BOWS.length - 1) snap(`bow${i}`, o, 0, 0.1); else snapNow(`bow${i}`, o, 0, 0.1); });
}

function open(): void {
  const shift = (flowers.shift ??= newShift());
  touch();
  takePictures();
  const teaching = worked(ID) === 0;
  let job: Job | null = null, busy = true, tying = false, help = teaching, handed: (() => void) | null = null;
  const shop = new Shop({
    cloth: '#8fc79a', leave: () => { shop.close(); toast('Your bouquet waits here, just as it is'); }, tick,
    frame: { tall: { look: [0, 0.38, 0.06], pitch: 0.44, w: 0.75, h: 1.1 }, wide: { look: [0, 0.32, 0.02], pitch: 0.4, w: 1.62, h: 0.86 } },
  });
  const { stage } = shop;
  shop.add('tipjar', 0.34, 0, -0.42);
  const pot = shop.add('flowertub', HOLD.x, 0, HOLD.z, { wall: '#fff6e6' });
  pot.scale.set(0.62, 0.72, 0.62);

  // the bouquet
  const holder = new THREE.Group();
  holder.position.copy(HOLD);
  shop.top.add(holder);
  let shown = new THREE.Group(), fresh = 0;
  const grown = (): THREE.Object3D | undefined => shown.children[0]?.children[shown.children[0].children.length - 1];
  function redraw(isNew = false): void {
    shown.removeFromParent();
    shown = job ? buildBouquet(job.b) : new THREE.Group();
    holder.add(shown);
    fresh = isNew ? 1 : 0;
    slip();
    keys();
  }
  let from = 0;
  const grip = stage.prop(holder, {
    name: 'Bouquet', label: '', r: 0.26, mid: [0, 0.42, 0.1], shown: false,
    down: () => { from = job?.b.turn ?? 0; },
    move: ({ dx }) => { if (job && !busy) { job.b.turn = from + dx * 5; shown.children[0].rotation.y = job.b.turn; } },
    up: (moved) => { if (!job || busy) return; if (moved) { touch(); return; } job.b.turn += Math.PI / 3; touch(); spinTo = job.b.turn; sfx('page'); },
  });
  let spinTo: number | null = null;

  function add(f: FlowerId, slot?: number): void {
    if (!job || busy || tying) return;
    const used = new Set(job.b.stems.map(([, s]) => s)), at = slot !== undefined && !used.has(slot) ? slot : SLOTS.findIndex((_, i) => !used.has(i));
    if (at < 0) { sfx('bad'); return; }
    job.b.stems.push([f, at]);
    touch();
    sfx('dig');
    redraw(true);
  }
  function takeOut(): void {
    if (!job?.b.stems.length || busy || tying) return;
    job.b.stems.pop();
    touch();
    sfx('page');
    redraw();
  }

  // the tubs, on steps to both sides
  const shelves = [-1, 1].map((s) => shop.add('tiers', s, 0, 0));
  for (const s of shelves) s.scale.setScalar(SHELF);
  interface Tub { id: FlowerId; o: THREE.Group; p: Prop; side: number; tier: number; low: number }
  const kinds = have(), ghost = new THREE.Group();
  ghost.visible = false;
  shop.top.add(ghost);
  const tubs: Tub[] = kinds.map((id, i) => {
    const side = i % 2 ? 1 : -1, mine = Math.floor((kinds.length + (i % 2 ? 0 : 1)) / 2), k = Math.floor(i / 2);
    const o = new THREE.Group(), tub = make('flowertub', paint, true, { wall: ['#a9c9d3', '#f1e8d8', '#e9b8a2', '#b9d3b4'][i % 4] });
    tub.scale.setScalar(0.92);
    o.add(tub);
    for (let q = 0; q < 6; q++) {
      const st = make(FLOWERS[id].model), a = q * 2.4, r = q ? 0.055 + 0.012 * q : 0;
      st.position.set(Math.cos(a) * r, 0.04, Math.sin(a) * r);
      st.rotation.set(0.2 + Math.sin(a) * 0.28, q * 1.3, -Math.cos(a) * 0.28);
      st.scale.setScalar(0.76);
      o.add(st);
    }
    shop.top.add(o);
    const p = stage.prop(o, {
      name: FLOWERS[id].name, r: 0.17, mid: [0, 0.3, 0.05], shown: false,
      down: () => { ghost.clear(); ghost.add(make(FLOWERS[id].model)); },
      move: ({ at }) => {
        if (!job || busy || tying) return;
        ghost.visible = true;
        const near = 1 - Math.min(1, Math.abs(at.x - HOLD.x) / 0.5);
        ghost.position.set(at.x, at.y - 0.42, at.z + (HOLD.z - at.z) * near + 0.05);
      },
      up: (moved, { at }) => {
        ghost.visible = false;
        if (!moved) { add(id); return; }
        if (!job || Math.abs(at.x - HOLD.x) > 0.36 || at.y < 0.05) { sfx('page'); return; }
        // the free place whose bloom is nearest to where the finger let go
        const used = new Set(job.b.stems.map(([, s]) => s));
        let best = -1, far = 9;
        SLOTS.forEach((_, s) => { if (used.has(s)) return; const q = holder.localToWorld(bloomAt(s).applyAxisAngle(UP, job!.b.turn)), d = Math.hypot(q.x - at.x, (q.y - at.y) * 0.8); if (d < far) { far = d; best = s; } });
        add(id, best < 0 ? undefined : best);
      },
    });
    return { id, o, p, side, tier: mine > 1 ? Math.round((k * 3) / (mine - 1)) : 1, low: 1 };
  });

  // ───────── words and buttons ─────────
  function slip(): void {
    if (!job) { shop.ticket(null); return; }
    const o = occasion(job.what), { b } = job, ok = (e: HTMLElement, yes: boolean): HTMLElement => { e.classList.toggle('ok', yes); return e; };
    shop.ticket([
      icon(faceOf(job.guest)),
      ...o.wants.map((w) => ok(need(TINT_IMG(w.tint), `${w.n}`, phrase`${w.n} ${COLOUR[w.tint]}`), of(b, w.tint) >= w.n)),
      o.no ? el('span', { class: 'need not', title: phrase`Nothing ${COLOUR[o.no]}` }, icon(TINT_IMG(o.no))) : null,
      o.kinds ? ok(need('bouquet', phrase`${o.kinds} kinds`), new Set(b.stems.map(([f]) => f)).size >= o.kinds) : null,
      ok(el('span', { class: 'need count' }, el('b', {}, `${b.stems.length}`), el('small', {}, o.min === o.max ? phrase`of ${o.min}` : phrase`of ${o.min}–${o.max}`)), b.stems.length >= o.min && b.stems.length <= o.max),
    ], () => { help = !help; sfx('tap'); });
  }
  function keys(): void {
    if (!job || busy) { shop.buttons(); return; }
    if (!tying) {
      const n = job.b.stems.length, ready = !faults(job.b, occasion(job.what)).length;
      const show = button('Show it', () => void tryOn(), ready ? 'main' : '');
      show.disabled = !n;
      const back = button('Take one out', takeOut, '');
      back.disabled = !n;
      shop.buttons(back, show);
      return;
    }
    const { b } = job, o = occasion(job.what);
    const tie = button('Hand it over', () => { if (b.bow && b.note) handed?.(); }, 'main');
    tie.disabled = !b.bow || !b.note;
    shop.buttons(el('div', { class: 'pick' },
      el('div', { class: 'swatches' }, ...BOWS.map((q, i) => el('button', { class: b.bow === q.color ? 'swatch on' : 'swatch', 'aria-label': phrase`${q.name} bow`, onclick: () => { b.bow = q.color; touch(); sfx('tap'); redraw(); } }, icon(`bow${i}`)))),
      el('div', { class: 'cards' }, ...o.notes.map((n) => el('button', { class: b.note === n ? 'card on' : 'card', onclick: () => { b.note = n; touch(); sfx('page'); redraw(); } }, n))),
      tie));
  }

  /** They take it into their paws and say what they think. */
  async function tryOn(): Promise<void> {
    if (!job || busy || !job.b.stems.length) return;
    const j = job, o = occasion(j.what), bad = faults(j.b, o)[0];
    busy = true;
    keys();
    sfx('page');
    // one that is too big hides them altogether
    const paws = bad?.key === 'many' ? new THREE.Vector3(0, 0.02, -0.6) : new THREE.Vector3(0.2, -0.1, -0.62), home = HOLD.clone();
    await stage.glide(0.5, (k) => { holder.position.lerpVectors(home, paws, k); holder.position.y += Math.sin(k * Math.PI) * 0.16; });
    if (bad) { j.tries++; sfx('bad'); shop.say(wrong(bad, o, j.guest)); } else { sfx('good'); shop.say(LOOKS[j.guest.id as NpcId] ?? 'Oh! That is just what I had in mind.', 'cheer'); }
    touch();
    await stage.wait(bad ? 1.7 : 2.2);
    await stage.glide(0.45, (k) => { holder.position.lerpVectors(paws, home, k); holder.position.y += Math.sin(k * Math.PI) * 0.12; });
    help ||= !!bad;
    busy = false;
    if (!bad) { j.fits = true; touch(); tie(); } else redraw();
  }
  function tie(): void {
    tying = true;
    shop.say('Now a bow, and a few words on the card?', 'none');
    redraw();
  }

  // ───────── time ─────────
  const to = new THREE.Vector3();
  function tick(dt: number): void {
    const x = stage.tall ? 0.56 : 0.86, on = !!job && !tying, k = 1 - Math.exp(-dt * 9), o = job && occasion(job.what);
    const f = job && on && !busy && help ? faults(job.b, o!)[0] : null;
    shelves.forEach((s, i) => { s.position.set((i ? 1 : -1) * x, s.position.y + ((tying ? -0.7 : 0) - s.position.y) * k, 0.12); s.visible = s.position.y > -0.6; });
    for (const t of tubs) {
      t.low += ((on ? 0 : 1) - t.low) * k;
      to.set(t.side * x, 0.03 + 0.09 * t.tier * SHELF - t.low * 0.75, 0.12 + (0.42 - 0.28 * t.tier) * SHELF);
      t.o.position.copy(to);
      t.o.visible = t.low < 0.85;
      t.p.shown = on && t.low < 0.2;
      const tint = FLOWERS[t.id].tint;
      t.p.glow = !!f && (f.key === 'want' ? tint === f.tint : f.key === 'few' ? tint !== o!.no : f.key === 'kinds' ? !job!.b.stems.some(([q]) => q === t.id) : false);
    }
    grip.shown = !!job && !busy;
    if (spinTo !== null && job) {
      const g = shown.children[0], d = spinTo - g.rotation.y;
      g.rotation.y += d * Math.min(1, dt * 8);
      if (Math.abs(d) < 0.01) spinTo = null;
    }
    // it leans towards whoever ties it, so that one can look into it
    holder.rotation.x += ((busy ? 0.1 : 0.3) - holder.rotation.x) * k;
    if (fresh > 0) {
      fresh = Math.max(0, fresh - dt * 3.4);
      const g = grown();
      if (g) { const slot = job!.b.stems[job!.b.stems.length - 1][1]; g.scale.setScalar(SLOTS[slot][2] * (1 - fresh * 0.25)); g.position.y = fresh * fresh * 0.3; }
    }
    const main = shop.stage.view.querySelector('.shop-keys .main');
    main?.classList.toggle('beat', help && !busy && !!job && !tying);
    if (job && tying && Math.floor(flow.now * 0.5) !== Math.floor((flow.now - dt) * 0.5)) burst(to.copy(holder.position).setY(0.6), ['#ffe28a'], 1, { up: 0.3, out: 0.3, size: 0.012, g: 0.3 });
  }

  async function run(): Promise<void> {
    await stage.wait(0.5);
    while (shift.at < shift.jobs.length) {
      const j = shift.jobs[shift.at], o = occasion(j.what);
      await shop.enter(j.guest, shift.at, shift.jobs.length);
      job = j;
      busy = false;
      tying = false;
      help = teaching;
      shop.say(o.ask);
      if (j.fits) tie(); else redraw();
      await new Promise<void>((f) => { handed = f; });
      handed = null;
      busy = true;
      job = null;
      shop.buttons();
      shop.ticket(null);
      const kinds3 = new Set(j.b.stems.map(([f]) => f)).size, own = stat('mumseeds') > 0 && j.b.stems.some(([f]) => f === 'mum');
      const tips = tip(ID, 2 + (j.tries ? 0 : 3) + (kinds3 > 2 ? 2 : 0) + (own ? 2 : 0));
      paid(ID, shift.sums, wage(ID, o.pay), tips, j.tries ? 1 : 2);
      if (j.guest.id in NPCS) befriend(j.guest.id as NpcId, 1);
      keep('bouquets', j.b);
      if (o === MUM && !made.bouquet) {
        made.bouquet = JSON.parse(JSON.stringify(j.b)) as Bouquet;
        count('mumbouquet');
        shift.learned.push({ img: 'bouquet', name: 'Pip has a bouquet for the station', text: phrase`The card says “${j.b.note}”` });
      }
      shift.at++;
      touch();
      const g = holder;
      shop.pay(wage(ID, o.pay), tips);
      shop.say(o.thanks[Math.max(0, o.notes.indexOf(j.b.note))], 'cheer');
      burst(new THREE.Vector3(SPOT.x, 0.5, SPOT.z + 0.3), ['#ff9fbd', '#ffd75c', '#ffffff'], 18, { up: 1.8, out: 0.9, size: 0.03, g: 4 });
      const gift = new THREE.Group();
      gift.position.copy(g.position);
      gift.rotation.copy(g.rotation);
      gift.add(shown);
      shop.top.add(gift);
      shown = new THREE.Group();
      await shop.take(gift, 0.62, 0.4, 0.17);
      await stage.wait(2.4);
      if (own && !flowers.last) { shop.say('Are those mums from your own seeds? They smell of your garden.'); await stage.wait(2.4); }
      await shop.leave();
      tying = false;
      flowers.last = j.what;
    }
    const { sums, learned } = shift;
    flowers.shift = null;
    touch();
    shop.close();
    finishShift(ID, sums, learned);
  }
  void run();
}
const UP = new THREE.Vector3(0, 1, 0);

const CART = new THREE.Vector3(HUB.flowercart.x, 0, HUB.flowercart.z);
export const flowerShift: Shift = {
  id: ID, name: 'Tie a bouquet', host: 'bunny', img: 'bouquet', from: OPENS,
  titles: ['Apprentice', 'Florist', 'Flower expert', 'Flower master'],
  unlocks: FLOWER_IDS.filter((f) => FLOWERS[f].from > 1).map((f) => ({ level: FLOWERS[f].from, text: phrase`${FLOWERS[f].name}s stand on the cart now`, img: `fl_${f}` })),
  news() {
    const s = flowers.shift;
    if (s && (s.at || s.jobs[0].b.stems.length)) return 'A bouquet is waiting for you, half tied';
    return worked(ID) ? 'Somebody needs flowers' : 'Pip needs flowers for the station';
  },
  waiting: () => !!flowers.shift?.at,
  faces: () => (flowers.shift ? flowers.shift.jobs.slice(flowers.shift.at).map((j) => faceOf(j.guest)) : worked(ID) === 0 ? ['face_duck', 'face_mouse'] : []),
  start: open,
};

export const flowersModule: GameModule = {
  id: ID,
  words: { vi },
  places: { flowercart: { at: () => CART, front: 1.25, arrow: 3.4 } },
  icons() {
    for (const f of FLOWER_IDS) snap(`fl_${f}`, make(FLOWERS[f].model, paint, false), 0.2, 1.32);
    snap('bouquet', buildBouquet({ stems: [['mum', 0], ['daisy', 1], ['rose', 2], ['sun', 5], ['fern', 3], ['fern', 4], ['daisy', 7], ['rose', 6]], wrap: '#fff3dc', bow: '#ee5f52', note: '', turn: 0, for: '' }), 0.15, 0.5);
  },
  init() {
    put('flowercart', CART.x, CART.z, HUB.flowercart.r);
    setObstacles('flowercart', [-0.75, 0, 0.75].map((s) => ({ x: CART.x + s, z: CART.z, r: 0.55 })));
    shifts.add(flowerShift, 2);
    smallTalk.add((id) => (id === 'mouse' && made.bouquet && !stat('reunion') ? phrase`I look at the bouquet every hour. The card says “${made.bouquet.note}”. Every hour it still does.` : null));
  },
  acts: () => [{ key: 'flowercart', at: CART, r: 1.9, img: 'bouquet', text: chapter() >= OPENS ? 'Tie a bouquet' : 'Opens in chapter 2', off: chapter() < OPENS, body: [2.6, 1.1], run: () => { if (chapter() >= OPENS) openFromHud(open); } }],
};

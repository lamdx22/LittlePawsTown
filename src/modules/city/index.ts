// Building the city: buy a plot, choose a house and its colours, watch it rise, and see somebody move in.
// Every finished house pays a little rent, some help the player's trade, and together they make the town rise in rank.
import * as THREE from 'three';
import { Actor } from '../../core/actors';
import { houseMat, make } from '../../core/assets';
import type { Dye } from '../../core/assets';
import { sfx } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import { PETALS, dyeOf, matOf } from '../../core/city';
import { DISTRICTS, DOOR, PLOTS, SIZE } from '../../core/citymap';
import type { DistrictId, Plot } from '../../core/citymap';
import { enterMode, flow, leaveMode } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import { addTool, quick } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { me, walkTo } from '../../core/player';
import { slice, touch } from '../../core/save';
import { button, closePanel, coin, el, fly, icon, icons, openPanel, panelOpen, price, tag, title, toast, untag } from '../../core/ui';
import type { Tag } from '../../core/ui';
import { shot, shotNow, skyline } from '../../core/view';
import { HAZE, cull, floor, scene, uncull } from '../../core/world';
import { roomAt, solid, yard } from '../../core/yards';
import { addCoins, bag, earn, has, pay, take } from '../../town/bag';
import { link, roof, row, tick } from '../../town/cells';
import { ITEMS, ITEM_IDS, label } from '../../town/items';
import type { ItemId } from '../../town/items';
import { chapter } from '../../town/progress';
import { everyone, person, residents } from '../../town/residents';
import type { Resident } from '../../town/residents';
import { canMake, gauges, mapHouses, mapPins } from '../../town/slots';
import { count } from '../../town/stats';
import { BUILDINGS, DEARER, FIRST, HOMELY, RANKS, RENT_HOURS, REPAINT, ROOFS, WALLS } from './data';
import type { Building } from './data';
import { SMALLEST, fits } from './fits';
import { vi } from './vi';
import './style.css';
import { phrase } from '../../core/words';

/** The chapter in which plots go on sale, from 0. */
const OPENS = 1;
const HOUR = 3_600_000;

/** `m`: the building; `done`: when it stands (ms); `rent`: since when its rent waits; `n`: the how-manieth it was. */
interface Built { m: string; roof: string; wall: string; done: number; rent: number; n: number; time: number }
const city = slice('city', () => ({ built: {} as Record<string, Built>, rank: 0, rest: 0 }));
const plotOf = (id: string): Plot => PLOTS.find((p) => p.id === id)!;
const all = (): [string, Built][] => Object.entries(city.built);
const stands = (b: Built): boolean => b.done <= Date.now();
const finished = (): [string, Built][] => all().filter(([id]) => shown.get(id)?.stage === 'house');
const kindCount = (kind: Building['kind']): number => finished().filter(([, b]) => BUILDINGS[b.m].kind === kind).length;

const rankFor = (n: number): number => RANKS.findLastIndex((r) => n >= r.at);
const opensAt = (d: DistrictId): number => RANKS.findIndex((r) => r.opens?.includes(d));
const isOpen = (d: DistrictId): boolean => chapter() >= OPENS && city.rank >= opensAt(d);
const costOf = (m: string): number => Math.round((BUILDINGS[m].cost * (1 + DEARER * all().length)) / 5) * 5;
const timeOf = (m: string): number => (all().length ? BUILDINGS[m].time : FIRST);
/** What has to be brought, of the things that can be had in this game. */
const goodsOf = (m: string): [ItemId, number][] => Object.entries(BUILDINGS[m].goods ?? {}) as [ItemId, number][];
/** The first thing it needs that the player cannot make yet. */
const unknown = (m: string): ItemId | undefined => goodsOf(m).map(([id]) => id).find((id) => !canMake(id) || ITEMS[id].from > chapter());
const affords = (m: string): boolean => bag.coins >= costOf(m) && goodsOf(m).every(([id, n]) => has(id) >= n);
const choices = (p: Plot): string[] => {
  if (p.mark) return [p.mark];
  const list = Object.keys(BUILDINGS).filter((m) => (BUILDINGS[m].kind === 'home' || (BUILDINGS[m].kind === 'shop' && !all().some(([, b]) => b.m === m))) && fits(p, m, (id) => city.built[id]?.m));
  return list.length ? list : [SMALLEST];
};

const waitingRent = (b: Built): number => (stands(b) ? (Math.min(RENT_HOURS * HOUR, Math.max(0, Date.now() - Math.max(b.rent, b.done))) / HOUR) * BUILDINGS[b.m].rent : 0);
const allRent = (): number => city.rest + all().reduce((s, [, b]) => s + waitingRent(b), 0);
const perHour = (): number => finished().reduce((s, [, b]) => s + BUILDINGS[b.m].rent, 0);
function collect(from: [string, Built][], at: THREE.Vector3): void {
  city.rest += from.reduce((s, [, b]) => s + waitingRent(b), 0);
  for (const [, b] of from) if (stands(b)) b.rent = Date.now();
  const n = Math.floor(city.rest);
  city.rest -= n;
  touch();
  if (!n) return;
  earn(n);
  count('rent', n);
  sfx('coin');
  fly(`+${n}`, at, coin());
}

const tellTime = (s: number): string => (s < 60 ? phrase`${Math.ceil(s)} s` : s < 3600 ? phrase`${Math.ceil(s / 60)} min` : phrase`${Math.floor(s / 3600)} h ${Math.ceil((s % 3600) / 60)} min`);
const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ───────────────────────── what stands on the plots ─────────────────────────
interface Shown { g: THREE.Group; stage: 'lot' | 'site' | 'house'; look: string; pop: number; timer: Tag | null; purse: Tag | null }
const shown = new Map<string, Shown>();
const front = (p: Plot, out = 1.5): THREE.Vector3 => { const m = city.built[p.id]?.m ?? p.mark, z = p.z + (m ? SIZE[m][1] : 1.7) + out; return new THREE.Vector3(p.x, floor(p.x, z), z); };
const hasGarden = (p: Plot, m: string): boolean => p.d !== 'market' && p.d !== 'harbour' && BUILDINGS[m].kind === 'home';
/** The house itself, with a garden in front where the street has gardens. */
function house(p: Plot, m: string, dye: Dye, shadow = true): THREE.Group {
  const g = make(m, houseMat, shadow, dye);
  if (hasGarden(p, m)) for (const q of yard(m, roomAt(p.x, p.z, m))) {
    const o = make(q.name, matOf(q), shadow, dyeOf(q, PETALS[PLOTS.indexOf(p) % PETALS.length]));
    o.position.set(q.x, 0, q.z);
    o.rotation.y = q.r;
    o.scale.setScalar(q.s);
    if (q.wide) o.scale.x = q.wide;
    g.add(o);
  }
  return g;
}
/** Circles that fill the ground of a building. */
function ground(p: Plot, m: string): { x: number; z: number; r: number }[] {
  const [hw, hd, back] = SIZE[m], R = 0.62, nx = Math.ceil((hw * 2) / 1.1), z0 = p.z - hd - back, dz = hd * 2 + back, nz = Math.ceil(dz / 1.1);
  const garden = hasGarden(p, m) ? yard(m, roomAt(p.x, p.z, m)).flatMap(solid).map((c) => ({ x: p.x + c.x, z: p.z + c.z, r: c.r })) : [];
  return garden.concat(Array.from({ length: (nx + 1) * (nz + 1) }, (_, i) => ({ x: p.x - hw + R * 0.8 + ((i % (nx + 1)) / nx) * (hw * 2 - R * 1.6), z: z0 + R * 0.8 + (Math.floor(i / (nx + 1)) / nz) * (dz - R * 1.6), r: R })));
}
function dress(p: Plot): void {
  const b = city.built[p.id], stage = !b ? 'lot' : stands(b) ? 'house' : 'site', look = b ? `${b.m}${b.roof}${b.wall}` : '';
  const was = shown.get(p.id);
  if (was?.stage === stage && was.look === look) return;
  if (was) { scene.remove(was.g); uncull(was.g); untag(was.timer); untag(was.purse); }
  const g = new THREE.Group();
  g.position.set(p.x, floor(p.x, p.z), p.z);
  if (stage === 'house') g.add(house(p, b.m, { roof: b.roof, wall: b.wall }));
  else {
    const lot = make('lot');
    g.add(lot);
    if (stage === 'site') { const [hw, hd] = SIZE[b.m], s = make('scaffold'); s.scale.set(Math.min(1.25, hw / 2.2), 1, Math.min(1.15, hd / 1.8)); g.add(s); lot.visible = false; }
  }
  scene.add(g);
  cull(g, p.x, p.z, HAZE);
  shown.set(p.id, { g, stage, look, pop: was && stage === 'house' && was.stage === 'site' ? 1 : 0, timer: null, purse: null });
  if (was?.stage !== stage) setObstacles(`plot_${p.id}`, b ? ground(p, b.m) : []);
  skyline.v++;
}

/** The last nail: people cheer, and somebody carries a suitcase through the door. */
function finish(p: Plot, b: Built): void {
  const at = front(p, 0.6), who = tenant(p.id, b), kind = BUILDINGS[b.m];
  dress(p);
  touch();
  if (at.distanceTo(me.pos) < 40) {
    burst(at, CONFETTI, 60, { y: 2.4, up: 5, out: 3, size: 0.1, life: 1.9, g: 7, flat: true });
    burst(at, ['#fff4dc', '#e9dcc0'], 24, { y: 0.4, out: 3.4, up: 1.4, size: 0.2, life: 0.9 });
  }
  sfx('win');
  toast(kind.kind === 'mark' ? phrase`The ${kind.name.toLowerCase()} is ready!` : phrase`The ${kind.name.toLowerCase()} is ready. ${who.name} is moving in!`, 3600);
}
/** Seconds until the new rank is announced. */
let party = 0;
function announce(): void {
  const r = RANKS[city.rank];
  addCoins(r.coins);
  sfx('win');
  me.strike('cheer');
  burst(me.pos, CONFETTI, 90, { y: 1.6, up: 6, out: 3.2, size: 0.1, life: 2.2, g: 7, flat: true });
  title('Your town has become a', r.name, phrase`${r.text}. +${r.coins} coins`);
}

const tenant = (id: string, b: Built): Resident => { const p = plotOf(id); return person(30 + b.n, p.d, [p.x + (DOOR[b.m] ?? 0), p.z + SIZE[b.m][1] + 0.8], BUILDINGS[b.m].line); };

// ───────────────────────── choosing ─────────────────────────
const last: Dye & { m?: string } = {};
const picture = (m: string, dye: Dye): string => { const id = `b_${m}`; if (!icons[id]) shotNow(id, [m], 0.5, 0.3, (q) => make(q, houseMat, false, dye)); return id; };
function swatches(list: string[], now: string, name: string, set: (c: string) => void): HTMLElement {
  return el('div', { class: 'swatches', role: 'group', 'aria-label': name }, el('small', {}, name), ...list.map((c, i) => el('button', { class: c === now ? 'sel' : '', style: `background:${c}`, 'aria-label': phrase`${name} ${i + 1}`, onclick: () => set(c) })));
}
/** Stand back, and try on houses and colours right where they will be. `old`: only new paint for what is there. */
function choose(p: Plot, old?: Built): void {
  const list = old ? [old.m] : choices(p), { roofs, walls } = DISTRICTS[p.d];
  const allRoofs = [...new Set([...roofs, ...ROOFS])].slice(0, 9), allWalls = [...new Set([...walls, ...WALLS])].slice(0, 9);
  const now = old ? { m: old.m, roof: old.roof, wall: old.wall } : { m: list.includes(last.m ?? '') ? last.m! : list.find(affords) ?? list[0], roof: roofs[all().length % roofs.length], wall: walls[all().length % walls.length] };
  const here = shown.get(p.id)!, holder = new THREE.Group();
  let draw = 0, pop = 0;
  holder.position.copy(here.g.position);
  scene.add(holder);
  here.g.visible = false;
  uncull(here.g);
  const show = (): void => { holder.clear(); holder.add(house(p, now.m, { roof: now.roof, wall: now.wall })); draw++; };
  const change = (c: Partial<typeof now>) => (): void => { Object.assign(now, c); if (c.m) pop = 1; sfx('tap'); show(); };
  const eye = new THREE.Vector3(p.x, here.g.position.y + 0.6, p.z + SIZE[now.m][1] + 1.6);
  const sheet = (): HTMLElement => {
    const b = BUILDINGS[now.m], lacks = unknown(now.m);
    const strip = el('div', { class: 'houses' }, ...list.map((m) => el('button', { class: m === now.m ? 'sel' : '', 'aria-label': BUILDINGS[m].name, onclick: change({ m }) }, icon(picture(m, { roof: roofs[0], wall: walls[0] })), el('span', {}, price(costOf(m))))));
    requestAnimationFrame(() => strip.querySelector('.sel')?.scrollIntoView({ block: 'nearest', inline: 'center' }));
    return el('div', { class: 'sheet' },
      el('header', {}, el('div', {}, el('b', {}, b.name), el('small', {}, b.text)), quick('x', 'Not now', leaveMode, '✕')),
      list.length > 1 && strip,
      swatches(allRoofs, now.roof, 'Roof', (roof) => change({ roof })()),
      swatches(allWalls, now.wall, 'Walls', (wall) => change({ wall })()),
      !old && el('div', { class: 'facts' }, el('span', {}, phrase`Ready in ${tellTime(timeOf(now.m))}`), el('span', {}, coin(), phrase` ${b.rent} an hour`), ...goodsOf(now.m).map(([id, n]) => el('span', { class: has(id) < n ? 'less' : '' }, icon(id), `${Math.min(has(id), n)}/${n}`))),
      !old && lacks && el('small', { class: 'less' }, phrase`You will learn about ${label(lacks).toLowerCase()} later in the story.`));
  };
  const sound = (): boolean => !old || now.roof !== old.roof || now.wall !== old.wall;
  enterMode({
    id: 'build', ride: true, zoom: 1.2,
    focus: () => eye,
    button: () => {
      const cost = old ? REPAINT : costOf(now.m), off = old ? bag.coins < cost || !sound() : !affords(now.m) || !!unknown(now.m);
      return { img: `b_${now.m}`, text: phrase`${old ? 'Paint' : 'Build'}, ${cost}`, off, extra: { sig: `${draw}`, draw: sheet } };
    },
    tick(dt) { pop = Math.max(0, pop - dt * 4); holder.scale.setScalar(1 - Math.sin(pop * Math.PI) * 0.08); },
    press() {
      const cost = old ? REPAINT : costOf(now.m);
      if (old && !sound()) { toast('Choose another colour first'); sfx('bad'); return; }
      if (!old && !affords(now.m)) { const miss = goodsOf(now.m).find(([id, n]) => has(id) < n); sfx('bad'); toast(bag.coins < cost ? phrase`You need ${cost - bag.coins} more coins` : phrase`Bring ${miss![1]} ${label(miss![0]).toLowerCase()} first`); return; }
      if (!pay(cost)) { sfx('bad'); toast(phrase`You need ${cost - bag.coins} more coins`); return; }
      if (old) { old.roof = now.roof; old.wall = now.wall; count('painted'); burst(eye, [now.roof, now.wall], 30, { up: 3, out: 3, y: 1 }); sfx('good'); } else {
        for (const [id, n] of goodsOf(now.m)) take(id, n);
        const time = timeOf(now.m), t = Date.now();
        last.m = now.m;
        city.built[p.id] = { m: now.m, roof: now.roof, wall: now.wall, done: t + time * 1000, rent: t + time * 1000, n: all().reduce((s, [, b]) => Math.max(s, b.n + 1), 0), time };
        count('built');
        count(`built_${BUILDINGS[now.m].kind}`);
        burst(eye, ['#e9dcc0', '#cdb98f'], 30, { out: 3, up: 2 });
        sfx('hammer');
      }
      touch();
      leaveMode();
      if (!old) { const f = front(p); if (Math.hypot(me.pos.x - f.x, me.pos.z - f.z) > 0.4 && me.pos.z < f.z) me.pos.copy(f); }
    },
    end() { scene.remove(holder); here.g.visible = true; cull(here.g, p.x, p.z, HAZE); dress(p); },
  });
  show();
}

// ───────────────────────── the page of the city ─────────────────────────
const nextPlot = (d?: DistrictId): Plot | undefined => PLOTS.filter((p) => !city.built[p.id] && (d ? p.d === d : isOpen(p.d)) && (!p.mark || !unknown(p.mark)))
  .sort((a, b) => Number(!!a.mark) - Number(!!b.mark) || Math.hypot(a.x - me.pos.x, a.z - me.pos.z) - Math.hypot(b.x - me.pos.x, b.z - me.pos.z))[0];
function openCity(): void {
  const n = finished().length, r = RANKS[city.rank], next = RANKS[city.rank + 1], rent = Math.floor(allRent()), free = nextPlot();
  const go = (p: Plot) => (): void => { closePanel(); const f = front(p); walkTo(f.x, f.z); };
  openPanel(r.name, (b) => {
    const mine = RANKS.flatMap((q) => q.opens ?? []), shut = mine.find((d) => !isOpen(d));
    b.append(
      el('div', { class: 'sums' },
        el('div', {}, el('b', {}, `${everyone().length}`), el('small', {}, 'residents')), el('div', {}, el('b', {}, `${n}`), el('small', {}, 'built by you')), el('div', {}, el('b', {}, coin(), ` ${perHour()}`), el('small', {}, 'rent an hour'))),
      el('div', { class: 'list' }, ...mine.filter(isOpen).map((d) => {
        const plots = PLOTS.filter((p) => p.d === d), used = plots.filter((p) => city.built[p.id]).length, p = nextPlot(d), full = used === plots.length;
        return p ? link(roof(DISTRICTS[d].roofs[0]), DISTRICTS[d].name, phrase`${plots.length - used} ${plots.length - used === 1 ? 'plot' : 'plots'} left`, go(p)) : row('city', DISTRICTS[d].name, full ? 'Every plot is taken' : 'A special plot is left, for later', full && tick());
      })),
      ...(shut ? [el('p', { class: 'aside-note' }, phrase`${DISTRICTS[shut].name} opens when your town is a ${RANKS[opensAt(shut)].name}`)] : []));
    const perks = finished().filter(([, q]) => BUILDINGS[q.m].perk);
    if (perks.length) b.append(el('h3', {}, 'What your buildings do for you'), el('div', { class: 'list' }, ...perks.map(([, q]) => row(picture(q.m, q), BUILDINGS[q.m].name, BUILDINGS[q.m].text))));
  }, {
    img: 'city', tone: 'var(--blue)', spend: true,
    sub: () => (next ? el('span', {}, phrase`${next.at - n} more ${next.at - n === 1 ? 'building' : 'buildings'} to become a ${next.name}`, el('i', { class: 'bar', style: `--p:${(n - r.at) / (next.at - r.at)}` })) : 'It cannot get any greater. Or can it?'),
    foot: () => [rent ? button(el('span', {}, 'Collect ', coin(), ` ${rent}`), () => { closePanel(); collect(all(), me.pos); }, 'main') : free ? button('To the next plot', go(free), 'main') : null],
  });
}

let tool: HTMLElement;
let look = 0, beat = 0;
let builder: Actor | null = null;
let job = '';
/** One carpenter, always at the building site that is nearest to the player. */
function work(dt: number): void {
  const site = all().filter(([id]) => shown.get(id)?.stage === 'site').map(([id, b]) => ({ p: plotOf(id), b })).sort((a, b) => Math.hypot(a.p.x - me.pos.x, a.p.z - me.pos.z) - Math.hypot(b.p.x - me.pos.x, b.p.z - me.pos.z))[0];
  if (!site || Math.hypot(site.p.x - me.pos.x, site.p.z - me.pos.z) > 45) { builder?.leave(); builder = null; job = ''; return; }
  const { p, b } = site;
  if (!builder || job !== p.id) {
    builder?.leave();
    job = p.id;
    builder = new Actor('dog', p.x - SIZE[b.m][0] * 0.55, p.z + SIZE[b.m][1] + 0.55, 0.96, 0.62);
    builder.tool('trowel');
  }
  builder.speed = 0;
  builder.face(p.x - SIZE[b.m][0] * 0.4, p.z);
  if ((beat -= dt) <= 0) {
    beat = 0.75;
    builder.strike('dig');
    if (builder.pos.distanceTo(me.pos) < 12) sfx('hammer');
    burst(new THREE.Vector3(p.x + (Math.random() - 0.5) * 2.6, builder.pos.y, p.z + SIZE[b.m][1]), ['#e9dcc0', '#d7b98a', '#fff4dc'], 5, { y: 0.4 + Math.random() * 2, out: 1.2, up: 1.4, size: 0.1 });
  }
  builder.update(dt, flow.now);
}

const visit = (p: Plot, b: Built): void => {
  const who = tenant(p.id, b), k = BUILDINGS[b.m];
  // in its own colours
  delete icons[`b_${b.m}`];
  const about = k.kind === 'mark' ? phrase`${k.text}.` : k.kind === 'shop' ? phrase`${who.name} runs it. ${k.text}.` : phrase`${who.name} lives here, and could not be happier.`;
  openPanel(k.name, (body) => body.append(el('p', { class: 'end' }, coin(), phrase` ${k.rent} rent an hour`)), {
    img: picture(b.m, b), tone: 'var(--blue)', spend: true, sub: about,
    foot: () => [button(el('span', {}, 'New paint, ', coin(), ` ${REPAINT}`), () => { closePanel(); choose(p, b); }, 'plain'), button('Goodbye', closePanel, 'main')],
  });
};
/** The lunch basket: one dish and the house is finished. */
const lunch = (): ItemId | undefined => ITEM_IDS.filter((id) => ITEMS[id].kind === 'dish' && has(id) > 0).sort((a, b) => ITEMS[a].price - ITEMS[b].price)[0];

export const cityModule: GameModule = {
  id: 'city',
  words: { vi },
  places: {
    plot: { at: () => { const p = nextPlot() ?? PLOTS[8]; return front(p, 0.7); }, front: 0.8, arrow: 2.6 },
    landmark: { at: () => front(PLOTS.filter((p) => p.mark && !city.built[p.id]).sort((a, b) => Number(isOpen(b.d)) - Number(isOpen(a.d)))[0] ?? PLOTS[8], 0.7), front: 0.8, arrow: 2.6 },
    rent: { at: () => { const [id] = all().sort(([, a], [, b]) => waitingRent(b) - waitingRent(a))[0] ?? ['g1']; return front(plotOf(id), 0.7); }, front: 0.6, arrow: 3 },
    cityhall: { at: () => new THREE.Vector3(78, 0, -1.4) },
  },
  init() {
    tool = addTool('My city', 'city', openCity);
    mapPins.add(() => PLOTS.filter((p) => isOpen(p.d) && !city.built[p.id]).map((p) => ({ x: p.x, z: p.z + 2, img: 'plot', name: 'Plot for sale' })));
    mapHouses.add(() => finished().map(([id, b]) => ({ m: b.m, x: plotOf(id).x, z: plotOf(id).z, roof: b.roof })));
    residents.add(() => finished().filter(([, b]) => BUILDINGS[b.m].kind !== 'mark').map(([id, b]) => tenant(id, b)));
    for (const [m, { perk }] of Object.entries(BUILDINGS)) if (perk) addBonus(perk.key, (v, about) => (finished().some(([, b]) => b.m === m) && (!perk.about || perk.about.includes(about as ItemId)) ? v * perk.by : v));
    addBonus('customers', (v) => v * (1 + HOMELY.each * Math.min(HOMELY.most, kindCount('home'))));
    gauges.add({ stat: 'buildings', now: () => finished().length, done: () => all().length >= PLOTS.length });
    gauges.add({ stat: 'shops', now: () => kindCount('shop') });
    gauges.add({ stat: 'landmarks', now: () => kindCount('mark') });
  },
  reset() { party = 0; for (const p of PLOTS) dress(p); for (const s of shown.values()) s.pop = 0; },
  tick(dt) {
    work(dt);
    for (const s of shown.values()) if (s.pop > 0) { s.pop = Math.max(0, s.pop - dt * 1.6); const q = 1 - s.pop; s.g.scale.set(1 + Math.sin(q * 9) * 0.1 * s.pop, Math.min(1, q * 2.2) + Math.sin(q * 9) * 0.14 * s.pop, 1 + Math.sin(q * 9) * 0.1 * s.pop); if (!s.pop) s.g.scale.setScalar(1); }
    if (party > 0 && !panelOpen() && (party -= dt) <= 0) announce();
    if ((look -= dt) > 0) return;
    look = 0.25;
    if (!(party > 0) && flow.playing && rankFor(finished().length) > city.rank) { city.rank++; party = 3; touch(); }
    const open = chapter() >= OPENS;
    tool.hidden = !open;
    tool.classList.toggle('new', open && Math.floor(allRent()) >= Math.max(5, perHour()));
    for (const [id, b] of all()) {
      const p = plotOf(id), s = shown.get(id)!, far = Math.hypot(p.x - me.pos.x, p.z - me.pos.z) > 40;
      if (s.stage === 'lot') { dress(p); continue; }
      if (s.stage === 'site') {
        if (stands(b)) { finish(p, b); continue; }
        const left = (b.done - Date.now()) / 1000;
        s.timer ??= tag(el('div', { class: 'timer' }, el('span', {}), el('i', { class: 'bar' })), new THREE.Vector3(p.x, floor(p.x, p.z) + 3.4, p.z + 1));
        s.timer.e.querySelector('span')!.textContent = clock(left);
        s.timer.e.querySelector<HTMLElement>('.bar')!.style.setProperty('--p', `${Math.max(0, 1 - left / b.time)}`);
      } else {
        const due = !far && waitingRent(b) >= Math.max(3, BUILDINGS[b.m].rent);
        if (due && !s.purse) s.purse = tag(el('div', { class: 'bubble due' }, coin()), new THREE.Vector3(p.x, floor(p.x, p.z) + 3.1, p.z + SIZE[b.m][1]));
        else if (!due && s.purse) { untag(s.purse); s.purse = null; }
      }
    }
  },
  acts: () => PLOTS.flatMap((p) => {
    const at = front(p, 0.7), b = city.built[p.id];
    if (Math.hypot(at.x - me.pos.x, at.z - me.pos.z) > 45) return [];
    const one = { key: `plot_${p.id}`, at, body: [2.4, 1.6] as [number, number] };
    if (!b) return chapter() < OPENS ? [] : [isOpen(p.d)
      ? { ...one, r: 1.9, img: 'lot', text: 'Build here', run: () => choose(p) }
      : { ...one, r: 1.6, img: 'lot', text: 'Not for sale yet', off: true, run: () => toast(phrase`This plot is for sale once your town is a ${RANKS[opensAt(p.d)].name}`) }];
    if (shown.get(p.id)?.stage === 'site') {
      const food = lunch();
      return [food ? { ...one, r: 1.9, img: food, text: 'Bring lunch', run: () => { take(food); b.done = Date.now(); count('lunches'); me.strike('cheer'); fly('Finished!', at); } } : { ...one, r: 1.9, img: 'jam', text: phrase`Ready in ${tellTime(Math.ceil((b.done - Date.now()) / 5000) * 5)}`, off: true, run: () => toast('Bring the carpenter something you cooked, and it is done at once') }];
    }
    const due = Math.floor(waitingRent(b));
    return [due >= Math.max(3, BUILDINGS[b.m].rent) ? { ...one, r: 1.7, img: 'coins', text: phrase`Collect ${due}`, run: () => collect([[p.id, b]], at) } : { ...one, r: 1.3, img: `b_${b.m}`, text: 'Visit', low: true as const, run: () => visit(p, b) }];
  }),
  icons() {
    shot('lot', ['lot'], 0.4, 0.4);
    icons.plot = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 3l9.500 8.500h-2.700V20h-4.600v-5.500H9.800V20H5.200v-8.500H2.500z" fill="#d9534a"/></svg>')}`;
    shot('city', ['townhouse'], 0.55, 0.3, (p) => make(p, houseMat, false, { roof: '#e0664a', wall: '#fff0d2' }));
  },
};

// Building on the farm and on to the house: see how it will look right where it will be, pay, watch it rise.
// What can be built belongs to other modules (`works` in town/works.ts); the page "My farm" lists all of it.
import * as THREE from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { FARM, onFarm } from '../../core/farmland';
import { enterMode, leaveMode } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import { addTool, quick } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { me, walkTo } from '../../core/player';
import { touch } from '../../core/save';
import { button, closePanel, el, icons, openPanel, price, toast } from '../../core/ui';
import { shot, skyline } from '../../core/view';
import { floor, scene } from '../../core/world';
import { phrase } from '../../core/words';
import { bag } from '../../town/bag';
import { Carpenter, affords, countdown, facts, filled, settle, siteAct, tellTime, unknown } from '../../town/carpenter';
import type { Bill, Countdown } from '../../town/carpenter';
import { link, tick } from '../../town/cells';
import type { ItemId } from '../../town/items';
import { canMake, mapPins } from '../../town/slots';
import { count } from '../../town/stats';
import { canGrow, nextStep, nextWork, progressOf, siteOf, spotOf, workLevel, works } from '../../town/works';
import type { Step, Work } from '../../town/works';
import { vi } from './vi';

/** The very first one is quick, so that one sees how it goes (seconds). */
const FIRST = 15;
const timeOf = (s: Step): number => (Object.keys(progressOf.done).length ? s.time : Math.min(FIRST, s.time));
/** Nobody has to bring what cannot be had in this game. */
const billOf = (s: Step): Bill => ({ cost: s.cost, goods: Object.fromEntries(Object.entries(s.goods ?? {}).filter(([id]) => canMake(id as ItemId))) });
const left = (w: Work): number => ((progressOf.busy[w.id]?.until ?? 0) - Date.now()) / 1000;

// ───────────────────────── what stands there ─────────────────────────
interface Shown { sig: string; body: THREE.Object3D; pop: number; site: THREE.Object3D | null; timer: Countdown | null }
const shown = new Map<string, Shown>();
function dress(w: Work): void {
  const n = workLevel(w.id), busy = !!progressOf.busy[w.id], sig = `${n} ${busy} ${canGrow(w)}`, was = shown.get(w.id);
  if (was?.sig === sig) return;
  if (was?.site) scene.remove(was.site);
  was?.timer?.off();
  const s: Shown = { sig, body: w.show(n, busy ? 'bare' : canGrow(w) ? 'lot' : 'wild'), pop: 0, site: null, timer: null }, { x, z, hw, hd, top } = siteOf(w);
  if (busy) {
    s.site = make('scaffold');
    s.site.position.set(x, floor(x, z), z);
    s.site.scale.set(hw / 2.05, Math.max(0.7, top / 3.9), hd / 1.75);
    scene.add(s.site);
    s.timer = countdown(x, floor(x, z) + top + 0.2, z + hd / 2);
  }
  setObstacles(`work_${w.id}`, busy ? filled(x, hw, z - hd, z + hd) : []);
  shown.set(w.id, s);
  skyline.v++;
}
/** The last nail. */
function finish(w: Work): void {
  const step = nextStep(w)!, at = spotOf(w);
  progressOf.done[w.id] = workLevel(w.id) + 1;
  delete progressOf.busy[w.id];
  dress(w);
  shown.get(w.id)!.pop = 1;
  touch();
  count('raised');
  count(`raised_${w.id}`);
  if (at.distanceTo(me.pos) < 40) {
    burst(at, CONFETTI, 60, { y: 2.2, up: 5, out: 3, size: 0.1, life: 1.9, g: 7, flat: true });
    burst(at, ['#fff4dc', '#e9dcc0'], 24, { y: 0.4, out: 3.2, up: 1.4, size: 0.2, life: 0.9 });
  }
  sfx('win');
  toast(step.ready, 4200);
}

// ───────────────────────── trying it on ─────────────────────────
function choose(w: Work): void {
  const n = workLevel(w.id), step = nextStep(w)!, { x, z, hd, top } = siteOf(w), bill = billOf(step), img = w.picture(n + 1);
  const eye = new THREE.Vector3(x, floor(x, z) + 0.2 + top * 0.16, z + hd + 1.4);
  const body = w.show(n + 1, 'bare');
  let pop = 1;
  sfx('tap');
  const sheet = (): HTMLElement => el('div', { class: 'sheet' },
    el('header', {}, el('div', {}, el('b', {}, step.name), el('small', {}, step.text)), quick('x', 'Not now', leaveMode, '✕')),
    ...facts(bill, timeOf(step)));
  enterMode({
    id: 'build', ride: true, zoom: 0.95 + top * 0.06,
    focus: () => eye,
    button: () => ({ img, text: phrase`Build, ${step.cost}`, off: !affords(bill) || !!unknown(bill), extra: { sig: `${w.id}${n}`, draw: sheet } }),
    tick(dt) { pop = Math.max(0, pop - dt * 3); body.scale.setScalar(1 - Math.sin(pop * Math.PI) * 0.07); },
    press() {
      if (!settle(bill)) return;
      const time = timeOf(step);
      progressOf.busy[w.id] = { until: Date.now() + time * 1000, time };
      count('started');
      burst(eye, ['#e9dcc0', '#cdb98f'], 30, { out: 3, up: 2 });
      sfx('hammer');
      touch();
      leaveMode();
    },
    end() { body.scale.setScalar(1); shown.get(w.id)!.sig = ''; dress(w); },
  });
}

// ───────────────────────── the page of the farm ─────────────────────────
/** A building of the farm has one row for all of its steps, the house has one for each. */
function line(w: Work, i: number): HTMLElement {
  const n = workLevel(w.id), step = nextStep(w), first = i < 0 ? 0 : i, stands = n > first, busy = progressOf.busy[w.id] && (i < 0 || i === n), open = !!step && canGrow(w) && (i < 0 || i === n);
  const go = (): void => { closePanel(); const { x, z } = spotOf(w); walkTo(x, z); };
  const text = busy ? phrase`${step!.name}: ready in ${tellTime(Math.max(1, left(w)))}` : open ? (stands ? phrase`Next: ${step.name}` : step.text) : stands ? (i < 0 && w.news?.()) || w.steps[i < 0 ? n - 1 : i].text : 'Later in the story';
  const e = link(w.picture(first + 1), w.steps[first].name, text, go, busy ? null : open ? price(step.cost) : stands ? tick() : null);
  if (!stands && !open && !busy) e.classList.add('later');
  return e;
}
function openFarm(): void {
  const all = works.all(), steps = all.reduce((s, w) => s + w.steps.length, 0), built = all.reduce((s, w) => s + workLevel(w.id), 0), next = nextWork('farm');
  const list = (group: Work['group']): HTMLElement => el('div', { class: 'list' }, ...all.filter((w) => w.group === group).flatMap((w) => (group === 'farm' ? [line(w, -1)] : w.steps.map((_, i) => line(w, i)))));
  const to = (x: number, z: number) => (): void => { closePanel(); walkTo(x, z); };
  openPanel('My farm', (b) => {
    b.append(list('farm'));
    if (all.some((w) => w.group === 'house')) b.append(el('h3', {}, 'My house'), list('house'));
  }, {
    img: 'myfarm', tone: 'var(--leaf)', spend: true,
    sub: () => el('span', {}, phrase`${built} of ${steps} things built`, el('i', { class: 'bar', style: `--p:${built / Math.max(1, steps)}` })),
    foot: () => {
      const at = next && canGrow(next) ? spotOf(next) : null;
      return [onFarm(me.pos.x, me.pos.z) ? at ? button('To the next building', to(at.x, at.z), 'main') : button('Keep playing', closePanel, 'main') : button('To the farm', to(FARM.gate, FARM.z0 + 1.6), 'main')];
    },
  });
}

let tool: HTMLElement;
let look = 0;
const carpenter = new Carpenter();
export const worksModule: GameModule = {
  id: 'works',
  words: { vi },
  icons() {
    shot('myfarm', ['barn'], 0.5, 0.3, (p) => make(p, undefined, true, { roof: '#c9503e', bold: true }));
    // a hammer on the map, where something can be built
    icons.site = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g transform="rotate(-42 12 12)"><rect x="10.400" y="8" width="3.200" height="14" rx="1.400" fill="#a8683c"/><path d="M5 3h11l3 3v3H5z" fill="#5b6b7c"/></g></svg>')}`;
  },
  init() {
    tool = addTool('My farm', 'myfarm', openFarm);
    mapPins.add(() => works.all().filter((w) => canGrow(w) && !workLevel(w.id) && !progressOf.busy[w.id]).map((w) => ({ x: w.site.x, z: w.site.z, img: 'site', name: 'Room to build' })));
  },
  reset() { for (const w of works.all()) dress(w); },
  tick(dt) {
    carpenter.tick(dt, works.all().filter((w) => progressOf.busy[w.id]).map((w) => { const { x, z, hw, hd } = siteOf(w); return { key: w.id, x, z, hw, front: hd }; }));
    for (const s of shown.values()) if (s.pop > 0) {
      s.pop = Math.max(0, s.pop - dt * 1.6);
      const q = 1 - s.pop, k = Math.sin(q * 9) * s.pop;
      s.body.scale.set(1 + k * 0.08, Math.min(1, 0.4 + q * 2) + k * 0.12, 1 + k * 0.08);
      if (!s.pop) s.body.scale.setScalar(1);
    }
    if ((look -= dt) > 0) return;
    look = 0.25;
    for (const w of works.all()) {
      const busy = progressOf.busy[w.id];
      if (busy && left(w) <= 0) { finish(w); continue; }
      dress(w);
      shown.get(w.id)?.timer?.tell(left(w), busy?.time ?? 1);
    }
    // a dot on the button: there is enough for something new
    tool.classList.toggle('new', works.all().some((w) => { const s = nextStep(w); return !!s && canGrow(w) && !progressOf.busy[w.id] && bag.coins >= s.cost && affords(billOf(s)); }));
  },
  acts: () => works.all().flatMap((w) => {
    const at = spotOf(w), n = workLevel(w.id);
    if (!nextStep(w) || Math.hypot(at.x - me.pos.x, at.z - me.pos.z) > 45) return [];
    const one = { key: `work_${w.id}`, at, body: [2.4, 1.6] as [number, number] };
    if (progressOf.busy[w.id]) return [siteAct({ ...one, r: 1.7 }, left(w), () => { progressOf.busy[w.id].until = Date.now(); })];
    if (!canGrow(w)) return [];
    // what stands already has something of its own to offer: that goes first
    return [{ ...one, r: n ? 1.35 : 1.7, img: w.picture(n + 1), text: n ? 'Build on' : 'Build here', run: () => choose(w) }];
  }),
};

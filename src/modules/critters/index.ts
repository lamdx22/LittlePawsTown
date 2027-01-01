// Butterflies, moths and other small creatures in the meadows, a net to catch them with, and an album. Other ones are out in the
// morning, in the afternoon and at night. They fly off again right away: what one keeps is the page in the album.
import * as THREE from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { between } from '../../core/clock';
import { flow } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import { streetGap } from '../../core/lines';
import { GREEN } from '../../core/map';
import type { GameModule } from '../../core/module';
import { me, work } from '../../core/player';
import { slice, touch } from '../../core/save';
import { button, closePanel, coin, el, fly, icon, openPanel, panelOpen } from '../../core/ui';
import { shot } from '../../core/view';
import { floor, isFree, scene } from '../../core/world';
import { addCoins } from '../../town/bag';
import { happenings, menuParts } from '../../town/slots';
import { count } from '../../town/stats';
import { phrase } from '../../core/words';
import { KNOWN, NEW, SETS } from './data';
import type { Critter } from './data';
import { vi } from './vi';
import './style.css';

const album = slice('critters', () => ({ /** how many of each were caught */ had: {} as Record<string, number> }), { keep: true });
const ALL = SETS.flatMap((s) => s.list), had = (c: Critter): boolean => !!album.had[c.id];
const setNow = () => SETS.find((s) => between(...s.hours))!;

/** So many at a time, how near they turn up, and from where on nobody sees them go. */
const MOST = 2, NEAR = 5.5, FAR = 11, GONE = 22;
/** How close one has to be to catch it, and how close makes it nervous. */
const REACH = 2, SHY = 2.5;
/** `sit`: on a flower, or it goes `to` the next one. `free`: it was caught, and leaves. */
interface Live { c: Critter; g: THREE.Group; wings: THREE.Object3D[]; to: THREE.Vector3; sit: number; nerve: number; hops: number; free: boolean; seed: number }
const out: Live[] = [];
let next = 3;

/** One of them as it is: the body, and the wing it has on both sides. */
function build(c: Critter): { g: THREE.Group; wings: THREE.Object3D[] } {
  const g = new THREE.Group(), wings = [1, -1].map((k) => { const w = new THREE.Group(), m = make(`bug_${c.id}_wing`, undefined, false); w.scale.x = k; w.add(m); g.add(w); return w; });
  g.add(make(`bug_${c.id}`, undefined, false));
  g.scale.setScalar(c.size);
  return { g, wings };
}
const meadow = (x: number, z: number): boolean => isFree(x, z, 0.5) && streetGap(x, z) > 0.7;
function somewhere(x: number, z: number, from: number, to: number): THREE.Vector3 | null {
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * 6.28, r = from + Math.random() * (to - from), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r * 0.8;
    if (meadow(px, pz)) return new THREE.Vector3(px, 0, pz);
  }
  return null;
}
function appear(): void {
  const at = somewhere(me.pos.x, me.pos.z, NEAR, FAR), list = setNow().list.filter((c) => !out.some((q) => q.c === c));
  if (!at || !list.length) return;
  // the ones that are still missing come a little more often
  const w = (c: Critter): number => c.often * (had(c) ? 1 : 1.7);
  let r = Math.random() * list.reduce((s, c) => s + w(c), 0);
  const c = list.find((q) => (r -= w(q)) <= 0) ?? list[0], { g, wings } = build(c);
  g.position.copy(at).setY(floor(at.x, at.z) + 3);
  scene.add(g);
  out.push({ c, g, wings, to: at, sit: 0, nerve: 0, hops: 0, free: false, seed: Math.random() * 9 });
}
function leave(b: Live): void { b.g.removeFromParent(); out.splice(out.indexOf(b), 1); }
const far = (b: Live): number => Math.hypot(b.g.position.x - me.pos.x, b.g.position.z - me.pos.z);
function moveOn(b: Live): void {
  const { x, z } = b.g.position, away = somewhere(x + (x - me.pos.x) * 0.6, z + (z - me.pos.z) * 0.6, 1.2, 3.4);
  b.sit = 0;
  b.nerve = 0;
  if (!away || ++b.hops > 7) b.free = true; else b.to = away;
}

function live(b: Live, dt: number): void {
  const { c, g } = b, p = g.position, t = flow.now + b.seed, ground = floor(p.x, p.z);
  const flap = c.beat ? Math.sin(t * c.beat * (b.sit > 0 ? 0.18 : 1)) * c.wide : 0;
  b.wings[0].rotation.z = flap + 0.12; b.wings[1].rotation.z = -flap - 0.12;
  if (c.glows) g.children[2].visible = Math.sin(t * 2.2) > -0.45;
  if (b.free) { p.y += dt * 2.2; p.x += Math.sin(t * 3) * dt * 1.5; if (p.y > ground + 7) leave(b); return; }
  const d = far(b);
  if (d > GONE || !between(...SETS.find((s) => s.list.includes(c))!.hours)) { b.free = true; return; }
  // somebody comes running: it gets nervous, and sooner or later it has had enough
  if (d < SHY && me.speed > 0) b.nerve += dt * me.speed * 0.32;
  if (b.sit > 0) {
    if ((b.sit -= dt) <= 0 || b.nerve > 1) moveOn(b);
    return;
  }
  const dx = b.to.x - p.x, dz = b.to.z - p.z, l = Math.hypot(dx, dz);
  const land = Math.min(1, l / 1.1), high = ground + 0.26 + (c.high - 0.2) * land + (c.beat ? Math.sin(t * 4.2) * 0.14 * land : Math.abs(Math.sin(t * 5)) * 0.4 * land);
  p.y += (Math.max(high, ground + 0.06) - p.y) * Math.min(1, dt * 3.4);
  if (l < 0.12) { b.sit = 3.5 + Math.random() * 4; return; }
  const s = Math.min(l, c.speed * (b.hops && d < 4 ? 1.5 : 1) * dt), sway = Math.sin(t * 2.6) * 0.5 * land;
  p.x += ((dx - dz * sway) / l) * s; p.z += ((dz + dx * sway) / l) * s;
  const to = Math.atan2(dx, dz), a = Math.atan2(Math.sin(to - g.rotation.y), Math.cos(to - g.rotation.y));
  g.rotation.y += a * Math.min(1, dt * 5);
}

// ───────── the net ─────────
function swing(b: Live): void {
  me.face(b.g.position.x, b.g.position.z);
  const still = b.sit > 0;
  // it does not get away while the net is coming down
  b.sit = Math.max(b.sit, still ? 1 : 0);
  work('dig', 'bugnet', 0.5, () => {
    if (!out.includes(b) || b.free || far(b) > REACH + 0.7 || (!still && Math.random() < 0.3)) { fly('Too quick!', me.pos); if (out.includes(b) && !b.free) moveOn(b); return; }
    caught(b);
  });
  me.strike('net');
  sfx('swish');
}
function caught(b: Live): void {
  const { c } = b, fresh = !had(c), set = SETS.find((s) => s.list.includes(c))!;
  album.had[c.id] = (album.had[c.id] ?? 0) + 1;
  const whole = fresh && set.list.every(had);
  addCoins(fresh ? NEW + (whole ? set.prize : 0) : KNOWN);
  count('critters');
  touch();
  burst(b.g.position, whole ? CONFETTI : ['#ffe07a', '#ffffff', '#ffd3e0'], whole ? 60 : 16, { y: 0.1, up: 2, out: 1.2, size: 0.05, life: 0.9, g: 3 });
  // from the net it goes straight up again
  b.g.position.set(me.pos.x + Math.sin(me.heading) * 0.8, me.pos.y + 0.9, me.pos.z + Math.cos(me.heading) * 0.8);
  b.free = true;
  if (!fresh) { sfx('coin'); fly(c.name, me.pos); return; }
  sfx(whole ? 'win' : 'gift');
  setTimeout(() => {
    if (!flow.playing || panelOpen()) return;
    openPanel(c.name, (p) => p.append(el('p', { class: 'end' }, c.note), ...(whole ? [el('p', { class: 'end' }, el('b', {}, phrase`${set.name}: everyone is in the album!`), ' ', coin(), ` ${set.prize}`)] : [])),
      { img: `bug_${c.id}`, tone: 'var(--gold)', sub: 'A new one for the album!', foot: () => [button('Album', openAlbum, 'plain'), button('Fly well!', closePanel, 'main')] });
  }, 700);
}
function openAlbum(): void {
  openPanel('Small wings', (b) => {
    for (const s of SETS) b.append(
      el('h3', { class: 'hours' }, s.name, el('span', {}, s.when)),
      el('div', { class: 'wings' }, ...s.list.map((c) => el('div', { class: had(c) ? 'cell' : 'cell shade', title: had(c) ? c.note : '' }, icon(`bug_${c.id}`), el('span', {}, had(c) ? c.name : '?'), album.had[c.id] > 1 && el('span', { class: 'n' }, `${album.had[c.id]}`)))));
  }, { img: 'bug_monarch', tone: 'var(--leaf)', sub: phrase`${ALL.filter(had).length} of ${ALL.length} seen. Every one of them flies off again.` });
}

const GRASS = new THREE.Vector3(GREEN.x - 9, 0, GREEN.z + 5.2);
const WORDS = [(n: number) => phrase`The early ones are out in the meadows: ${n} of 4 in the album`, (n: number) => phrase`The afternoon ones are out in the meadows: ${n} of 4 in the album`, (n: number) => phrase`The ones that come out at night are here: ${n} of 4 in the album`];
export const crittersModule: GameModule = {
  id: 'critters',
  words: { vi },
  places: { critters: { at: () => { const b = out.filter((q) => !q.free).sort((p, q) => far(p) - far(q))[0]; return b ? new THREE.Vector3(b.to.x, 0, b.to.z) : GRASS; }, front: 1, arrow: 1.6 } },
  icons() {
    for (const c of ALL) shot(`bug_${c.id}`, [`bug_${c.id}`], 0.35, 0.85, () => { const q = c, { g, wings } = build(q); wings[0].rotation.z = 0.35; wings[1].rotation.z = -0.35; return g; });
    shot('bugnet', ['bugnet'], 1.1, 0.5);
  },
  init() {
    menuParts.add(() => ({ pages: ALL.some(had) ? [{ img: 'bug_monarch', name: 'Small wings', open: openAlbum }] : [] }));
    happenings.add({ name: 'Catch small wings', get text() { const s = setNow(); return WORDS[SETS.indexOf(s)](s.list.filter(had).length); }, img: 'bugnet', at: 'critters' }, 30);
  },
  reset() { while (out.length) leave(out[0]); },
  tick(dt) {
    for (const b of [...out]) live(b, dt);
    if (!flow.playing || (next -= dt) > 0) return;
    next = 5 + Math.random() * 7;
    if (out.filter((b) => !b.free).length < MOST) appear();
  },
  acts: () => out.filter((b) => !b.free).map((b, i) => ({ key: `bug_${i}`, at: b.g.position, r: REACH, img: `bug_${b.c.id}`, text: 'Catch', body: [0.5, 0.55] as [number, number], run: () => swing(b) })),
};

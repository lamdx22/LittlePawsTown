// Three keepsakes a day, hidden in the far corners of the valley, and the album they go into.
import * as THREE from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import { flow } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import { PLACES } from '../../core/map';
import type { GameModule } from '../../core/module';
import { celebrate, me, walkTo, work } from '../../core/player';
import { slice, touch } from '../../core/save';
import { button, closePanel, coin, el, icon, openPanel } from '../../core/ui';
import { shot } from '../../core/view';
import { floor, isFree, scene } from '../../core/world';
import { addCoins } from '../../town/bag';
import { chapter } from '../../town/progress';
import { link, row, tick } from '../../town/cells';
import { menuParts, roomThings, todayParts } from '../../town/slots';
import { count } from '../../town/stats';
import { dice, today } from '../../town/today';
import { SETS, SET_PRIZE, SPARE } from './data';
import { vi } from './vi';
import './style.css';
import { phrase } from '../../core/words';

const OPENS = 1;
interface Find { id: string; x: number; z: number; got: boolean }
const finds = slice('finds', () => ({ day: 0, out: [] as Find[], /** how many of each were found */ album: {} as Record<string, number> }), { keep: true });

const ALL = SETS.flatMap((s) => s.things.map(([id, name, story]) => ({ id, name, story })));
const owned = (id: string): boolean => !!finds.album[id];
const isWhole = (s: (typeof SETS)[number]): boolean => s.things.every(([id]) => owned(id));
const areaOf = (f: Find) => PLACES.reduce((a, b) => (Math.hypot(b.to[0] - f.x, b.to[1] - f.z) < Math.hypot(a.to[0] - f.x, a.to[1] - f.z) ? b : a));
const left = (): Find[] => finds.out.filter((f) => !f.got);
const nearest = (): Find | undefined => left().sort((a, b) => Math.hypot(a.x - me.pos.x, a.z - me.pos.z) - Math.hypot(b.x - me.pos.x, b.z - me.pos.z))[0];

function hide(): void {
  const roll = dice(today.day + 77);
  finds.day = today.day;
  finds.out = SETS.map((s) => {
    // more often than not one that is still missing
    const missing = s.things.filter(([id]) => !owned(id)), from = missing.length && roll() < 0.75 ? missing : s.things;
    const free = s.spots.filter(([x, z]) => isFree(x, z, 0.45));
    const [x, z] = (free.length ? free : s.spots)[Math.floor(roll() * (free.length || s.spots.length))];
    return { id: from[Math.floor(roll() * from.length)][0], x, z, got: false };
  });
  touch();
  draw();
}
// what lies in the grass is small, so a light stands over it: a warm pool on the ground, and a beam that fades towards the sky
const painted = (w: number, h: number, paint: (x: CanvasRenderingContext2D) => void): THREE.CanvasTexture => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d')!);
  return new THREE.CanvasTexture(c);
};
const light = (map: THREE.Texture, color: string): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
const POOL = light(painted(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, '#ffff'); g.addColorStop(0.5, '#fffc'); g.addColorStop(0.72, '#fff7'); g.addColorStop(1, '#fff0');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
}), '#ffd451');
const BEAM = light(painted(4, 128, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#fff0'); g.addColorStop(0.5, '#fff6'); g.addColorStop(1, '#fffb');
  x.fillStyle = g; x.fillRect(0, 0, 4, 128);
}), '#fff0a8');
const pool = new THREE.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2), beam = new THREE.CylinderGeometry(0.62, 0.36, 3, 24, 1, true).translate(0, 1.5, 0);

const lying = new THREE.Group(), lights = new THREE.Group();
function draw(): void {
  lying.clear();
  lights.clear();
  for (const f of left()) {
    const m = make(`find_${f.id}`), ground = floor(f.x, f.z), glow = new THREE.Mesh(pool, POOL), ray = new THREE.Mesh(beam, BEAM);
    m.scale.setScalar(2);
    m.position.set(f.x, ground + 0.36, f.z);
    lying.add(m);
    // the pool lies on the tips of the grass
    glow.position.set(f.x, ground + 0.12, f.z);
    ray.position.set(f.x, ground + 0.05, f.z);
    glow.renderOrder = ray.renderOrder = 2;
    glow.name = ray.name = 'light';
    const g = new THREE.Group();
    g.add(glow, ray);
    lights.add(g);
  }
}
function pickUp(f: Find): void {
  if (f.got) return;
  const isNew = !owned(f.id), set = SETS.find((s) => s.things.some(([id]) => id === f.id))!;
  f.got = true;
  finds.album[f.id] = (finds.album[f.id] ?? 0) + 1;
  const whole = isNew && isWhole(set);
  addCoins((isNew ? 0 : SPARE) + (whole ? SET_PRIZE : 0));
  count('found');
  touch();
  draw();
  const at = new THREE.Vector3(f.x, 0, f.z);
  burst(at, whole ? CONFETTI : ['#ffe07a', '#fff7d0', '#ffffff'], whole ? 70 : 26, { y: 0.8, up: 3.4, out: 1.8, size: 0.06, life: 1.2 });
  sfx(whole ? 'win' : 'gift');
  celebrate();
  const t = ALL.find((q) => q.id === f.id)!;
  setTimeout(() => {
    if (!flow.playing) return;
    openPanel(t.name, (b) => b.append(
      el('p', { class: 'end tale' }, t.story),
      ...(whole ? [el('p', { class: 'end' }, el('b', {}, phrase`${set.name}: the set is whole! `), phrase`${set.perk}, for good. `, coin(), ` ${SET_PRIZE}`)] : isNew ? [] : [el('p', { class: 'aside-note' }, 'You have one already, so Jasper gives you ', coin(), ` ${SPARE}`)])),
    { img: `find_${f.id}`, tone: 'var(--gold)', sub: isNew ? 'A new keepsake!' : 'One you know', foot: () => [button('Album', openAlbum, 'plain'), button('Keep it', closePanel, 'main')] });
  }, 900);
}

function openAlbum(): void {
  openPanel('Keepsakes', (b) => {
    for (const s of SETS) b.append(
      el('h3', { class: 'set' }, s.name, el('span', { class: isWhole(s) ? 'whole' : '' }, phrase`${isWhole(s) ? '' : 'All four: '}${s.perk.toLowerCase()}`)),
      el('div', { class: 'album' }, ...s.things.map(([id, name, story]) => el('div', { class: `cell${owned(id) ? '' : ' unknown'}`, title: owned(id) ? story : '' }, icon(`find_${id}`), el('span', {}, owned(id) ? name : '?'), finds.album[id] > 1 && el('span', { class: 'n' }, `×${finds.album[id]}`)))));
  }, { img: 'find_shell', tone: 'var(--blue)', sub: phrase`${ALL.filter((t) => owned(t.id)).length} of ${ALL.length} found. Three new ones lie around the valley every day.` });
}

let glitter = 0;
export const findsModule: GameModule = {
  id: 'finds',
  words: { vi },
  places: { finds: { at: () => { const f = nearest(); return f ? new THREE.Vector3(f.x, 0, f.z) : new THREE.Vector3(16.4, 0, 20.2); }, front: 0.6, arrow: 1.9 } },
  icons() { for (const { id } of ALL) shot(`find_${id}`, [`find_${id}`], 0.25, 0.18); },
  init() {
    scene.add(lying, lights);
    for (const s of SETS) addBonus(s.changes[0], (v) => (isWhole(s) ? s.changes[1](v) : v));
    menuParts.add(() => ({ pages: chapter() >= OPENS ? [{ img: 'find_shell', name: 'Keepsakes', open: openAlbum }] : [] }));
    // the latest six stand on the shelf at home
    roomThings.add({ spot: 'shelf', name: 'Keepsakes', shown: () => ALL.some((t) => owned(t.id)), open: openAlbum, models: () => ALL.filter((t) => owned(t.id)).slice(-6).map((t) => { const m = make(`find_${t.id}`); m.rotation.y = 0.2; return m; }) });
    todayParts.add({
      waiting: () => false,
      draw() {
        if (finds.day !== today.day) return null;
        const next = nearest(), got = finds.out.filter((f) => f.got).length;
        if (!next) return row('find_shell', 'All keepsakes found', 'Three more will turn up tomorrow', tick());
        return link('find_shell', 'Look for keepsakes', phrase`Something glitters near ${areaOf(next).name}`, () => { closePanel(); walkTo(...areaOf(next).to); }, `${got}/${finds.out.length}`);
      },
    }, 20);
  },
  reset: draw,
  tick(dt) {
    if (flow.playing && finds.day !== today.day && chapter() >= OPENS) hide();
    lying.children.forEach((m, i) => {
      const breath = Math.sin(flow.now * 2.2 + i), [glow, ray] = lights.children[i].children;
      m.rotation.y = flow.now * 1.1 + i;
      m.position.y = floor(m.position.x, m.position.z) + 0.36 + breath * 0.08;
      glow.scale.setScalar(1 + breath * 0.06);
      ray.scale.set(1 + breath * 0.05, 1, 1 + breath * 0.05);
    });
    if ((glitter -= dt) > 0) return;
    glitter = 0.16;
    for (const f of left()) if (Math.hypot(f.x - me.pos.x, f.z - me.pos.z) < 16) burst(new THREE.Vector3(f.x, 0, f.z), ['#ffe07a', '#ffffff', '#fff2a8'], 1, { y: 0.35 + Math.random() * 0.5, up: 1.1, out: 0.5, size: 0.04, life: 1, g: 0.6, spread: 0.45 });
  },
  acts: () => left().map((f) => ({ key: `find_${f.id}`, at: new THREE.Vector3(f.x, 0, f.z), r: 1.3, img: `find_${f.id}`, text: 'Pick up', body: [0.6, 0.5] as [number, number], run: () => { me.face(f.x, f.z); work('dig', '', 0.4, () => pickUp(f)); } })),
};

// The fire on the grass by the apple trees. In the evening neighbours sit around it, and one can sit down with them, toast
// marshmallows and listen. Nothing can go wrong with a marshmallow that the next one does not make good.
import * as THREE from 'three';
import { make, model } from '../../core/assets';
import { sfx } from '../../core/audio';
import { between, clock } from '../../core/clock';
import { FIRE } from '../../core/farmland';
import { enterMode, flow, leaveMode } from '../../core/flow';
import { quick } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { me, setDown } from '../../core/player';
import { slice, touch } from '../../core/save';
import { spark } from '../../core/sparks';
import { coin, el, fly } from '../../core/ui';
import { shot } from '../../core/view';
import { put, scene } from '../../core/world';
import { addCoins } from '../../town/bag';
import { folk, hurry, idlers, say, sendOn, step } from '../../town/folk';
import type { Folk, Pastime } from '../../town/folk';
import { befriend } from '../../town/friends';
import { NPCS } from '../../town/people';
import { happenings, mapPins, pastimes } from '../../town/slots';
import { count } from '../../town/stats';
import { DONE, PAID, PRIZE, SLOW, TALES, TAN } from './data';
import { vi } from './vi';
import './style.css';

/** It burns through the night; the neighbours go home at one. */
const HOURS: [number, number] = [18, 5], COMPANY: [number, number] = [18, 1];
const save = slice('campfire', () => ({ /** the day the coins were counted, and how many golden ones there were */ day: -1, golden: 0 }), { keep: true });
/** An evening ends in the morning, not at midnight. */
const evening = (): number => (clock.h < 12 ? clock.day - 1 : clock.day);

// ───────── seats ─────────
const OFF = 1.66, HIGH = 0.42;
interface Place { x: number; z: number; heading: number; from: [number, number]; by: Folk | null }
/** Three logs, open towards us: behind the fire, to the left and to the right. The first seat is the player's. */
const LOGS = [0, Math.PI / 2, -Math.PI / 2].map((r) => ({ x: FIRE.x - Math.sin(r) * OFF, z: FIRE.z - Math.cos(r) * OFF, r }));
const SEATS: Place[] = LOGS.flatMap(({ x, z, r }) => [-0.37, 0.37].map((o) => { const px = x + Math.cos(r) * o, pz = z - Math.sin(r) * o; return { x: px, z: pz, heading: r, from: [px - Math.sin(r) * 0.8, pz - Math.cos(r) * 0.8] as [number, number], by: null }; }));
const MINE = SEATS[0];
let sitting = false;
const near = (d: number): boolean => Math.hypot(me.pos.x - FIRE.x, me.pos.z - FIRE.z) < d;

// ───────── the fire ─────────
const flames = new THREE.Group(), tongues: THREE.Mesh[] = [];
const EMBERS = ['#ffb04a', '#ff8a3c', '#ffd27a'].map((c) => new THREE.Color(c));
function light(): void {
  // a drop that stands on its thick end, hot at the foot and red at the tip
  const drop = (foot: string, middle: string, tip: string): THREE.BufferGeometry => {
    const g = new THREE.LatheGeometry([[0, 0], [0.16, 0.02], [0.26, 0.1], [0.29, 0.22], [0.26, 0.38], [0.19, 0.56], [0.1, 0.78], [0.04, 0.94], [0, 1.04]].map(([x, y]) => new THREE.Vector2(x, y)), 16), p = g.getAttribute('position'), c = new Float32Array(p.count * 3), a = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const h = p.getY(i); (h < 0.4 ? a.set(foot).lerp(new THREE.Color(middle), h / 0.4) : a.set(middle).lerp(new THREE.Color(tip), (h - 0.4) / 0.64)).toArray(c, i * 3); }
    return g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  };
  const outer = drop('#ffb13c', '#ff8a30', '#f2542a'), inner = drop('#fff3b4', '#ffd35a', '#ff9a34'), mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const [x, z, s, g] of [[0, 0, 1, outer], [-0.2, 0.05, 0.68, outer], [0.21, 0.03, 0.72, outer], [-0.03, 0.16, 0.66, inner], [0.13, 0.2, 0.44, inner]] as const) {
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, 0.1, z);
    m.userData.s = s;
    tongues.push(m);
    flames.add(m);
  }
  flames.position.set(FIRE.x, 0, FIRE.z);
  scene.add(flames);
}
function burn(dt: number): void {
  flames.visible = between(...HOURS);
  if (!flames.visible || !near(26)) return;
  tongues.forEach((m, i) => {
    const t = flow.now * (5.2 + i * 0.9) + i * 2.1, s = m.userData.s as number;
    m.scale.set(s * (1 + Math.sin(t * 1.3) * 0.07), s * (1 + Math.sin(t) * 0.13 + Math.sin(t * 2.3) * 0.06), s * (1 + Math.cos(t * 1.1) * 0.07));
    m.rotation.set(Math.sin(t * 0.7) * 0.07, 0, Math.cos(t * 0.6) * 0.09);
  });
  if (Math.random() < dt * 9) spark(new THREE.Vector3(FIRE.x + (Math.random() - 0.5) * 0.4, 0.7, FIRE.z + (Math.random() - 0.5) * 0.3), (Math.random() - 0.5) * 0.5, 0.8 + Math.random(), (Math.random() - 0.5) * 0.3, EMBERS[(Math.random() * 3) | 0], 0.11, 0.9 + Math.random(), { fall: -0.25, blink: 0.5 });
}

// ───────── marshmallows ─────────
const hue = (heat: number, into: THREE.Color): THREE.Color => {
  const k = TAN.findIndex(([h]) => h > heat), [b, d] = TAN[k < 0 ? TAN.length - 1 : k], [a, c] = TAN[Math.max(0, (k < 0 ? TAN.length : k) - 1)];
  return into.set(c).lerp(new THREE.Color(d), b > a ? Math.min(1, (heat - a) / (b - a)) : 1);
};
/** One of them on somebody's stick. It shows its colour by itself, as it hangs in the light of the fire. */
function sweet(): { o: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>; set(heat: number): void } {
  const mat = new THREE.MeshLambertMaterial(), o = new THREE.Mesh(model('marshmallow').paint!, mat);
  o.scale.setScalar(1.75);
  scene.add(o);
  return { o, set(heat) { hue(heat, mat.color); mat.emissive.copy(mat.color).multiplyScalar(0.8); } };
}
const onStick = (who: { toolPoint(x: number, y: number, z: number): THREE.Vector3 | null }, o: THREE.Object3D): void => { const at = who.toolPoint(0, 0, 0.74); if (at) o.position.copy(at); };

// ───────── company ─────────
const invited = new Set<Folk>(), theirs = new Map<Folk, { s: ReturnType<typeof sweet>; heat: number }>();
function sitDown(f: Folk): Pastime | null {
  if (NPCS[f.id].home || !between(...COMPANY)) return null;
  if (!invited.has(f) && Math.random() > 0.3) return null;
  const free = SEATS.filter((s) => s !== MINE && !s.by);
  invited.delete(f);
  if (free.length < 3) return null;
  // the nearest one: on the way to another they might have to pass the player, and would stop for them
  const way = (s: Place): number => Math.hypot(s.from[0] - f.a.pos.x, s.from[1] - f.a.pos.z), s = free.reduce((a, b) => (way(b) < way(a) ? b : a));
  s.by = f;
  return {
    x: s.x, z: s.z, heading: s.heading, seat: HIGH, from: s.from, time: 45 + Math.random() * 45, pose: 'toast', tool: 'marshstick', says: TALES[f.id],
    begin() { theirs.set(f, { s: sweet(), heat: Math.random() * 0.4 }); },
    during(_, dt) {
      const q = theirs.get(f);
      if (q) { q.heat += dt / (SLOW * 2.4); if (q.heat > 0.72) q.heat = 0; q.s.set(q.heat); onStick(f.a, q.s.o); }
      if (sitting) f.t = Math.max(f.t, 6); else if (!between(...COMPANY)) f.t = -1;
    },
    end() { s.by = null; const q = theirs.get(f); if (q) { q.s.o.removeFromParent(); q.s.o.material.dispose(); theirs.delete(f); } },
  };
}
const guests = (): Folk[] => SEATS.flatMap((s) => (s.by && s.by.there ? [s.by] : []));
let ask = 0;
/** Somebody comes along while the player is about. */
function call(): void {
  if (!between(...COMPANY) || SEATS.filter((s) => s.by).length + invited.size >= 3) return;
  const far = (f: Folk): number => Math.hypot(f.a.pos.x - FIRE.x, f.a.pos.z - FIRE.z), f = idlers().filter((q) => !invited.has(q) && !SEATS.some((s) => s.by === q)).sort((a, b) => far(a) - far(b))[0];
  if (!f) return;
  invited.add(f);
  hurry(f, FIRE.x, FIRE.z, [[62.4, 82], [50.5, 80], [66, 93], [71, 79], [71, 88], [41, 81.7]]);
  const s = SEATS.find((q) => q !== MINE && !q.by)!;
  // once they are here they look for a seat of their own accord
  sendOn(f, ...s.from, (q, dt) => step(q, dt, 2.6) || !between(...COMPANY));
}

// ───────── sitting there ─────────
function sit(): void {
  me.pos.x = MINE.x; me.pos.z = MINE.z;
  me.heading = MINE.heading;
  me.sit(HIGH);
  me.tool('marshstick');
  me.strike('toast');
  sitting = true;
  const mine = sweet(), mark = el('i'), up = (): HTMLElement => quick('btn plain', 'Stand up', leaveMode, 'Stand up');
  const meter = el('div', { class: 'toasting' }, el('div', { class: 'heat' }, mark), up()), resting = el('div', { class: 'row' }, up());
  // `heat` under 0: there is nothing on the stick
  let heat = -1, pause = 0, tale = 3.5, teller = 0;
  mine.o.visible = false;
  const takeOut = (): void => {
    const d = [...DONE].reverse().find((q) => heat >= q.from)!;
    fly(d.say, me.pos);
    count('toasted');
    if (d.gold) {
      if (save.day !== evening()) { save.day = evening(); save.golden = 0; }
      if (save.golden++ < PAID) { addCoins(PRIZE); setTimeout(() => fly(`+${PRIZE}`, me.pos, coin()), 500); }
      for (const f of guests()) { befriend(f.id, 1); f.a.t = 0; }
      touch();
      sfx('good');
    } else sfx(heat >= 1 ? 'bad' : 'pop');
    heat = -1; pause = 1.1;
    mine.o.visible = false;
  };
  enterMode({
    id: 'campfire', still: true, zoom: 0.62,
    press() { if (pause > 0) return; if (heat < 0) { heat = 0; mine.o.visible = true; sfx('pop'); } else if (heat > 0.06) takeOut(); },
    button: () => (heat < 0 ? { img: 'marshstick', text: 'Toast a marshmallow', off: pause > 0, extra: { sig: 'rest', draw: () => resting } } : { img: 'marshstick', text: 'Take it out', extra: { sig: 'toast', draw: () => meter } }),
    focus: () => new THREE.Vector3(FIRE.x, 0, FIRE.z - 0.5),
    tick(dt) {
      pause -= dt;
      if (heat >= 0) {
        // the flame flares up now and then
        heat += (dt / SLOW) * 0.68 * (1 + 0.45 * Math.sin(flow.now * 1.7) + 0.25 * Math.sin(flow.now * 3.1));
        mine.set(heat);
        onStick(me, mine.o);
        mark.style.setProperty('--p', `${Math.min(98, heat * 87)}`);
        if (heat > 1 && Math.random() < dt * 14) spark(mine.o.position, 0, 0.7, 0, EMBERS[0], 0.13, 0.5);
        if (heat > 1.15) takeOut();
      }
      if ((tale -= dt) > 0) return;
      const list = guests();
      tale = list.length ? 6.5 : 1.5;
      const f = list[teller++ % Math.max(1, list.length)], lines = f && TALES[f.id];
      if (lines) say(f, lines[(teller / list.length | 0) % lines.length], 4.2);
    },
    end() {
      sitting = false;
      mine.o.removeFromParent();
      mine.o.material.dispose();
      me.tool('');
      me.stand();
      setDown(...MINE.from);
    },
  });
}

const AT = new THREE.Vector3(FIRE.x, 0, FIRE.z);
export const campfireModule: GameModule = {
  id: 'campfire',
  words: { vi },
  places: { campfire: { at: () => AT, front: 2.6, arrow: 1.9 } },
  icons() {
    light();
    shot('marshstick', ['marshstick'], 0.9, 0.3, (p) => {
      const g = make(p, undefined, false), m = new THREE.Mesh(model('marshmallow').paint!, new THREE.MeshLambertMaterial({ color: '#f5cf8c' }));
      m.position.z = 0.72;
      m.scale.setScalar(1.9);
      g.add(m);
      return g;
    });
    shot('campfire', ['firering'], 0.5, 0.35, (p) => { const g = make(p, undefined, false), f = flames.clone(); f.position.set(0, 0, 0); g.add(f); return g; });
  },
  init() {
    put('firering', FIRE.x, FIRE.z);
    for (const { x, z, r } of LOGS) put('logseat', x, z, r);
    setObstacles('campfire', [{ x: FIRE.x, z: FIRE.z, r: 0.82 }, ...LOGS.flatMap(({ x, z, r }) => [-0.5, 0, 0.5].map((o) => ({ x: x + Math.cos(r) * o, z: z - Math.sin(r) * o, r: 0.24 })))]);
    pastimes.add(sitDown, -1);
    happenings.add({ name: 'Campfire', text: 'Down by the apple trees. Marshmallows, and tales that are mostly true', img: 'campfire', hours: HOURS, at: 'campfire' }, 10);
    mapPins.add(() => (between(...HOURS) ? [{ x: FIRE.x, z: FIRE.z, img: 'campfire', name: 'Campfire' }] : []));
  },
  reset() { invited.clear(); },
  tick(dt) {
    burn(dt);
    if ((ask -= dt) > 0) return;
    ask = 2.5;
    for (const f of invited) if (!f.task && f.doing) invited.delete(f);
    if (near(15) && flow.playing && folk.length) call();
  },
  acts: () => [between(...HOURS) ? { key: 'campfire', at: AT, r: 2.75, img: 'marshstick', text: 'Sit by the fire', body: [0.9, 1] as [number, number], run: sit } : { key: 'campfire', at: AT, r: 1.9, img: 'campfire', text: 'The fire is lit at 18:00', off: true, run() {} }],
};

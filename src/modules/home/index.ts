// The player's own room. The game begins here: they wake up in bed, look around, and go out into Paw Street.
// What lies on the table, the shelf and the wall belongs to other modules (`roomThings` in town/slots.ts), and so does
// whoever knocks at the door (`visitors`). Where everything stands is in plan.ts.
import * as THREE from 'three';
import type { Actor } from '../../core/actors';
import { make, paint } from '../../core/assets';
import type { Dye } from '../../core/assets';
import { sfx } from '../../core/audio';
import { flow } from '../../core/flow';
import { burst } from '../../core/fx';
import { abortMini } from '../../core/mini';
import type { GameModule } from '../../core/module';
import { control, setDown } from '../../core/player';
import type { Prop, Touch } from '../../core/stage';
import { button, el, hudLayer, panelOpen } from '../../core/ui';
import { flyIn, shot } from '../../core/view';
import { DOORSTEP, HOME } from '../../core/world';
import { Play } from '../../town/scene';
import { roomThings, visitors } from '../../town/slots';
import type { Visitor } from '../../town/slots';
import { BED, BY_BED, BY_DOOR, BY_STOVE, CLOCK, FRAME, FURNITURE, HINGE, KETTLE, SPOTS, THRESHOLD, WALLPAPER, nearest, route } from './plan';
import './style.css';

const SIZE = 1.02, PACE = 2.5, NEAR = 0.95;
/** What stands on the other side of the wall: model, x, z, size, turn, colours. Paw Street, seen from the house. */
const STREET: [string, number, number, number, number?, Dye?][] = [
  ['picket', -2.6, -4.3, 1], ['picket', 3.2, -4.3, 1], ['tree0', -3.6, -7, 0.95], ['blossom', 2.3, -7.6, 0.85, 1], ['bush', -1.4, -4.9, 0.8], ['flowerbush', 2.5, -5, 0.8, 2],
  ['cottage', -9.4, -21, 1.1, 0, { roof: '#5fa577', wall: '#fbe6c0' }], ['townhouse', -1.6, -23, 1.1, 0, { roof: '#e0664a', wall: '#fff0d2' }], ['cottage2', 6.4, -21.6, 1.1, 0, { roof: '#cf6f8a', wall: '#fff4dc' }],
  ['cypress', -5.4, -18, 1.1], ['cypress', 2.6, -18.4, 1], ['tree1', 5.6, -9, 0.9, 2], ['tree1', -6.6, -8.4, 0.9], ['lantern', 0.95, -5.4, 0.9],
];
/** The front door, in the town. */
const DOOR = new THREE.Vector3(HOME.x - 0.75, 0, HOME.z + 1.7);

interface Room { play: Play; cat: Actor; leaf: THREE.Object3D; busy: boolean; done: boolean }
let room: Room | null = null;
/** The player was out of the house since the game was opened. */
let out = false;

/** Something to use: where one stands for it, and what it does. */
interface Use { p: Prop; stand: [number, number]; name: string; waits(): boolean; run(): void | Promise<void> }

function enter(from: 'bed' | 'door'): void {
  let caller: Visitor | undefined;
  /** where a paw points while it is down */
  let finger: { id: number; to: [number, number] } | null = null;
  const uses: Use[] = [];
  const hands: { h: THREE.Object3D; turn(d: Date): number }[] = [];
  let lying = from === 'bed', ready = false, steam = 0, z = 0.8, knocks = 0;

  const play = new Play({
    frame: FRAME(from === 'bed' ? BED.x : BY_DOOR[0]),
    sky: ['#86cdf3', '#fdf0cf'],
    haze: [15, 46],
    leave: () => void goOut(),
    tick,
    end() {
      window.removeEventListener('keydown', key);
      room = null;
      // a chapter that begins anew opens the room again in the same breath; anything else means one is out in the town
      queueMicrotask(() => { if (!room) out = true; });
    },
  });
  const { stage } = play, { scene } = stage;
  stage.view.classList.add('room');
  const put = (name: string, x: number, y: number, zz: number, turn = 0, size = 1, dye?: Dye, on: THREE.Object3D = scene): THREE.Object3D => {
    const o = make(name, paint, true, dye);
    o.position.set(x, y, zz);
    o.rotation.y = turn;
    o.scale.setScalar(size);
    on.add(o);
    return o;
  };

  // ───────── the house and the street in front of it ─────────
  for (const [name, x, y, zz, turn, size] of FURNITURE) put(name, x, y, zz, turn, size, WALLPAPER);
  const flat = (w: number, d: number, x: number, y: number, zz: number, color: string): void => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, zz);
    m.receiveShadow = true;
    scene.add(m);
  };
  flat(120, 90, 0, -0.26, -20, '#9ccb62');
  flat(60, 2.6, 0, -0.25, -6.1, '#ecd6ae');
  flat(1.2, 3.2, HINGE.x - 0.4, -0.245, -3.6, '#ecd6ae');
  for (const x of [-1.85, 0, 1.85]) put('flowerbed', x, -0.25, 2.5, 0, 0.8, { roof: '#ff9a6e' });
  for (const [name, x, zz, size, turn, dye] of STREET) put(name, x, -0.25, zz, turn, size, dye);
  // morning light on the floor
  const beam = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([[-1.9, -0.62], [-0.85, -0.62], [-0.2, 0.32], [-1.25, 0.32]].map(([x, zz]) => new THREE.Vector3(x, 0.028, zz))).setIndex([0, 3, 2, 0, 2, 1]), new THREE.MeshBasicMaterial({ color: '#fff0b8', transparent: true, opacity: 0.34, depthWrite: false }));
  scene.add(beam);

  const leaf = put('roomdoor', HINGE.x, 0, HINGE.z);
  const quilt = put('quilt', BED.x, BED.quilt, BED.z);
  const kettle = put('roomkettle', KETTLE.x, KETTLE.y, KETTLE.z);
  put('notebook', ...SPOTS.table.put[0], 0.16);
  for (const [long, wide, turn] of [[0.72, 1.25, (d: Date) => (d.getHours() % 12) / 12 + d.getMinutes() / 720], [1.12, 0.8, (d: Date) => d.getMinutes() / 60]] as const) {
    const h = put('clockhand', CLOCK.x, CLOCK.y, CLOCK.z + hands.length * 0.006);
    h.scale.set(wide, long, 1);
    hands.push({ h, turn });
  }

  // ───────── who lives here ─────────
  const cat = play.actor('cat', ...(lying ? BED.sleeper : BY_DOOR), SIZE, 0, lying ? BED.turn : 0);
  const cover = (k: number): void => { quilt.scale.y = BED.empty + (1 - BED.empty) * k; };
  if (lying) { cat.asleep = true; cat.sit(BED.seat); cat.pos.y = cat.perch; }
  cover(lying ? 1 : 0);
  const me: Room = room = { play, cat, leaf, busy: lying, done: false };
  const at = (): [number, number] => [cat.pos.x, cat.pos.z];
  const walk = (x: number, zz: number, speed = PACE): Promise<void> => play.go(cat, route(at(), nearest(x, zz)), speed);
  async function lieDown(): Promise<void> {
    lying = true;
    cat.heading = BED.turn;
    await play.hop(cat, ...BED.sleeper, 0.5, 0.8);
    cat.sit(BED.seat);
    cat.pos.y = cat.perch;
    cat.asleep = true;
    void stage.glide(0.3, cover);
  }
  async function getUp(): Promise<void> {
    cat.asleep = false;
    await stage.wait(0.35);
    lying = false;
    cat.stand();
    cat.heading = 0;
    void stage.glide(0.4, (k) => cover(1 - k));
    sfx('pop');
    await play.hop(cat, ...BY_BED, 0.55, 0.5);
    cat.strike('cheer');
    stage.pop('Good morning!', cat.pos.clone().setY(1.5));
    await stage.wait(0.9);
    me.busy = false;
  }

  // ───────── what there is to do ─────────
  const use = (o: THREE.Object3D, mid: [number, number, number], r: number, name: string, stand: [number, number], run: Use['run'], waits = (): boolean => false): Use => {
    const u: Use = { stand, name, waits, run, p: stage.prop(o, { name, r, mid, label: '', at: stand === SPOTS.table.stand ? '' : 'over', up: () => void go(u) }) };
    uses.push(u);
    return u;
  };
  async function go(u: Use): Promise<void> {
    if (me.busy || panelOpen()) return;
    finger = null;
    await walk(...u.stand);
    if (room !== me || me.busy) return;
    const o = u.p.o.localToWorld(new THREE.Vector3(...u.p.mid));
    cat.face(o.x, o.z);
    await u.run();
  }
  const here = new THREE.Group();
  scene.add(here);
  for (const t of roomThings.all()) {
    if (t.shown && !t.shown()) continue;
    const s = SPOTS[t.spot];
    t.models?.().slice(0, s.put.length).forEach((m, i) => { m.position.add(new THREE.Vector3(...s.put[i])); here.add(m); });
    use(here, s.mid, s.r, t.name, s.stand, () => { sfx('page'); t.open(); }, t.waiting);
  }
  use(kettle, [0, 0.1, 0], 0.2, 'Kettle', BY_STOVE, async () => {
    cat.strike('stir');
    sfx('water');
    steam = 2.4;
    await stage.wait(1.3);
    sfx('heart');
    cat.strike('cheer');
    stage.pop('A nice cup of tea', cat.pos.clone().setY(1.5));
  });
  const bed = use(quilt, [0.25, 0.1, 0.1], 0.42, 'Bed', BY_BED, async () => {
    me.busy = true;
    await lieDown();
    stage.pop('Five more minutes…', new THREE.Vector3(BED.x, 1.3, BED.z));
    await stage.wait(2.8);
    await getUp();
  });
  const door: Use = { stand: BY_DOOR, name: 'Go out', waits: () => !!caller, run: () => goOut(), p: stage.prop(leaf, { name: 'Go out', r: 0.44, mid: [-0.4, 0.95, 0], label: '', up: () => void goOut() }) };
  uses.push(door);

  /** Everything is left as it is, and the door closes behind them. */
  async function goOut(): Promise<void> {
    if (me.busy || me.done || panelOpen()) return;
    me.busy = me.done = true;
    finger = null;
    exit.remove();
    play.quiet();
    await walk(...BY_DOOR, 3.1);
    cat.face(BY_DOOR[0], -9);
    sfx('door');
    await stage.glide(0.5, (k) => { leaf.rotation.y = k * HINGE.open; });
    const veil = el('div', { class: 'page-turn' });
    const who = caller;
    void play.go(cat, [THRESHOLD], 2);
    stage.view.append(veil);
    await stage.wait(0.42);
    hudLayer.append(veil);
    stage.close();
    setDown(DOORSTEP.x, DOORSTEP.z);
    if (who) who.come(); else flyIn();
    hudLayer.append(veil);
    void veil.offsetWidth;
    veil.classList.add('off');
    setTimeout(() => veil.remove(), 480);
  }
  const exit = el('div', { class: 'scene-foot' }, button('Go out', () => { sfx('tap'); void goOut(); }, 'main'));
  /** Somebody is at the door, or there is just the way out. */
  function foot(): void {
    ready = true;
    caller = visitors.all().find((v) => v.waiting());
    if (!caller) { stage.view.append(exit); return; }
    play.tip({ face: caller.img, name: caller.name }, caller.line, button('Open the door', () => { sfx('tap'); void goOut(); }, 'main'));
  }

  // ───────── walking: a tap, a paw that stays down, or the arrows ─────────
  const point = (e: PointerEvent): [number, number] => {
    const p = stage.level({ at: new THREE.Vector3(), dx: 0, dy: 0, px: e.clientX, py: e.clientY } satisfies Touch, 0);
    return nearest(p.x, p.z);
  };
  stage.view.addEventListener('pointerdown', (e) => {
    if (me.busy || finger || (e.target as HTMLElement).closest('button')) return;
    finger = { id: e.pointerId, to: point(e) };
    void walk(...finger.to);
  });
  stage.view.addEventListener('pointermove', (e) => { if (finger?.id === e.pointerId) finger.to = point(e); });
  for (const k of ['pointerup', 'pointercancel'] as const) stage.view.addEventListener(k, (e) => { if (finger?.id === e.pointerId) finger = null; });
  const key = (e: KeyboardEvent): void => {
    if (e.repeat || !['Space', 'KeyE', 'Enter'].includes(e.code) || e.target instanceof HTMLButtonElement || me.busy || panelOpen()) return;
    const u = close();
    if (u) void go(u);
  };
  window.addEventListener('keydown', key);
  const close = (): Use | undefined => {
    const d = (u: Use): number => Math.hypot(u.stand[0] - cat.pos.x, u.stand[1] - cat.pos.z);
    return uses.filter((u) => d(u) < NEAR).sort((a, b) => d(a) - d(b))[0];
  };

  function tick(dt: number): void {
    if (!room) return;
    if (!me.busy && !panelOpen()) {
      const [dx, dz] = control.steer();
      if (dx || dz) { const l = Math.hypot(dx, dz); void play.go(cat, [nearest(cat.pos.x + (dx / l) * 0.25, cat.pos.z + (dz / l) * 0.25)], PACE * 1.1); finger = null; }
      else if (finger && Math.hypot(finger.to[0] - cat.pos.x, finger.to[1] - cat.pos.z) > 0.08) void walk(...finger.to);
    }
    if (!lying) stage.frame = FRAME(cat.pos.x);
    const now = new Date();
    for (const { h, turn } of hands) h.rotation.z = -turn(now) * Math.PI * 2;
    // one thing at a time asks to be looked at; the rest tell their names to whoever stands next to them
    const next = me.busy || !ready ? undefined : uses.find((u) => u === door && caller) ?? uses.find((u) => u.waits()), by = me.busy || steam > 0 ? undefined : close();
    for (const u of uses) { u.p.glow = u === next; u.p.label = u !== door && u !== bed && (u === next || u === by) ? u.name : ''; u.p.shown = !lying && !me.done; }
    if (caller && !me.busy && (knocks -= dt) <= 0) { knocks = 5; sfx('knock'); void stage.glide(0.42, (k) => { leaf.rotation.y = Math.abs(Math.sin(k * 9.4)) * 0.018; }); }
    if ((steam -= dt) > 0 && Math.random() < dt * 26) burst(new THREE.Vector3(KETTLE.x - 0.2, KETTLE.y + 0.15, KETTLE.z), ['#ffffff', '#f1f7fa'], 1, { y: 0.02, up: 0.9, out: 0.18, size: 0.06, life: 0.9, g: -0.4, spread: 0.02 });
    if (cat.asleep && (z -= dt) <= 0) { z = 1.1; stage.pop('z', cat.pos.clone().add(new THREE.Vector3(0.45, 1.05, 0.1))); }
  }

  if (from === 'bed') void (async () => { await stage.wait(1.9); await getUp(); await stage.wait(0.5); foot(); })(); else foot();
}

export const homeModule: GameModule = {
  id: 'home',
  icons() { shot('indoors', ['roomdoor'], -0.25, 0.1); },
  // should the room not come about, the game goes on in the street
  reset() { if (!out) try { enter('bed'); } catch (e) { abortMini(); throw e; } },
  acts: () => (flow.playing ? [{ key: 'indoors', at: DOOR, r: 1.05, img: 'indoors', text: 'Go inside', body: [2.1, 0.7], run: () => { sfx('door'); enter('door'); } }] : []),
};

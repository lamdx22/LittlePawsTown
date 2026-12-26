// Sunday, four minutes to four: Pip's mum comes home. What the player made for her is there, and so is everybody else.
// Either one waits on the platform, or one rides to the tower and sets the clock right for once.
import * as THREE from 'three';
import type { Actor } from '../../core/actors';
import { inOtherClothes, make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { CONFETTI, burst } from '../../core/fx';
import { openFromHud } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { ride } from '../../core/rides';
import type { Ride } from '../../core/rides';
import { slice, touch } from '../../core/save';
import type { Frame, Prop, Touch } from '../../core/stage';
import { button, closePanel, el, icon, openPanel, toast } from '../../core/ui';
import { photograph, shot } from '../../core/view';
import { put, scene } from '../../core/world';
import { addCoins } from '../../town/bag';
import { coins, row } from '../../town/cells';
import { befriend } from '../../town/friends';
import { TOWN_TIME, TRAIN_TIME, buildBouquet, buildCake, clockSays, made } from '../../town/made';
import { NPCS } from '../../town/people';
import type { NpcId } from '../../town/people';
import { chapter } from '../../town/progress';
import { Play } from '../../town/scene';
import type { Role } from '../../town/scene';
import { errands, smallTalk, todayCards } from '../../town/slots';
import { count } from '../../town/stats';
import { today } from '../../town/today';
import * as T from './data';
import type { Said, Voice } from './data';
import { BELL, COACH, DIAL, RAILS, SQUARE, build, ground, hands, show, train } from './set';
import type { Hands } from './set';
import { vi } from './vi';
import './style.css';

/** `day`: when the first present was made. `clock`: what the town's clock does since then. */
const reunion = slice('reunion', () => ({ day: 0, seen: 0, clock: 'late' as 'late' | 'right' }), { keep: true });
/** From this chapter on (counted from 0) one may simply come along, without a present. */
const OPENS = 3;
const gifts = (): boolean => !!(made.bouquet || made.cake);
/** Never too late: the train waits until the player is there. */
const state = (): 'no' | 'tomorrow' | 'now' | 'over' => (reunion.seen ? 'over' : chapter() >= OPENS || (gifts() && reunion.day > 0 && today.day > reunion.day) ? 'now' : gifts() ? 'tomorrow' : 'no');
/** How far the colours of her clothes are turned from Pip's. */
const MUM = 0.45;

type Both = { tall: Frame; wide: Frame };
/** The same picture on the platform and, `at` metres further, on the square. */
const both = (at: { x: number; z: number }, look: [number, number, number], pitch: number, tall: [number, number], wide: [number, number], low = 0, yaw = 0): Both => {
  const f = (y: number, [w, h]: [number, number]): Frame => ({ look: [look[0] + at.x, y, look[2] + at.z], pitch, w, h, yaw });
  return { tall: f(look[1], tall), wide: f(look[1] - low, wide) };
};
const HERE = { x: 0, z: 0 };

function open(): void {
  const mine = { flowers: !!made.bouquet, cake: !!made.cake }, tied = made.bouquet ?? T.MOCHIS, baked = made.cake ?? T.TRUFFLES;
  let over = false, each = (_: number): void => {};
  const play = new Play({
    frame: both(HERE, [1.32, 1.05, 0.2], 0.2, [1.8, 2.4], [3.5, 1.98], 0.13), haze: [20, 70], ground,
    leave: () => { play.stage.close(); toast(over ? 'See you at the station' : 'The train waits until you are back'); },
    tick: (dt) => each(dt),
  });
  const { stage } = play, set = build(stage.scene), cars = train(stage.scene);
  stage.shade(1.5, 0.2, 5);
  show(set.station, TOWN_TIME);
  show(set.tower, TOWN_TIME - 4);
  /** everything that has to happen every frame, by name */
  const always = new Map<string, (dt: number) => void>();
  each = (dt) => { for (const f of [...always.values()]) f(dt); };
  /** Where the others stand: on the platform, or on the square. */
  let at = HERE;
  const spot = (x: number, z: number): [number, number] => [x + at.x, z + at.z];

  // ───────── who is there ─────────
  const who: Partial<Record<Voice | 'me', Actor>> = {};
  const come = (v: Voice | 'me', x: number, z: number, heading = 0): Actor => {
    const a = who[v] ?? (v === 'me' ? play.player(x, z, 1.02, heading) : play.actor(v === 'mum' ? 'mouse' : v, x, z, v === 'mum' ? 1.02 : NPCS[v].size ?? 1, v === 'mum' ? MUM : 0, heading));
    a.pos.set(x, ground(x, z), z);
    a.heading = a.g.rotation.y = heading;
    return (who[v] = a);
  };
  const voice = (v: Voice): Role => (v === 'mum' ? { face: 'face_mum', name: 'Pip\'s mum', a: who.mum } : { face: `face_${v}`, name: NPCS[v].name, a: who[v] });
  const told = async (lines: Said[]): Promise<void> => { for (const [v, text] of lines) await play.say(voice(v), text); };
  const love = (a: Actor): void => burst(a.pos, ['#ff8fb4', '#ff6f8f', '#ffd0dc'], 16, { y: 1.2, up: 2, out: 0.9, size: 0.05, life: 1.1, g: 2 });

  const cat = come('me', 0.75, 0.45, 0.5), pip = come('mouse', 1.75, 0.35, -0.5);
  come('bunny', -1.25, 0.4, 1.1);
  come('pig', -2.1, 0.25, 1.2);

  // ───────── the presents ─────────
  const bouquet = buildBouquet(tied), cake = buildCake(baked).g, suitcase = make('suitcase'), trolley = make('trolley'), tub = make('flowertub', undefined, true, { wall: '#ffd97a' });
  const BENCH = 0.63;
  bouquet.scale.setScalar(1.3);
  cake.scale.setScalar(1.12);
  bouquet.position.set(3.4, BENCH, -0.36);
  cake.position.set(2.78, BENCH, -0.4);
  suitcase.visible = false;
  tub.scale.setScalar(1.35);
  tub.position.set(0.42, 0.31, 0.02);
  trolley.position.set(1.62, 0, 1.72);
  trolley.add(tub);
  stage.scene.add(bouquet, cake, suitcase, trolley);
  /** Where each has its place on the trolley, seen from there. */
  const PLACE = { bouquet: new THREE.Vector3(0.42, 0.42, 0.02), cake: new THREE.Vector3(-0.12, 0.31, 0.1), suitcase: new THREE.Vector3(-0.42, 0.31, -0.16) };
  const fly = async (o: THREE.Object3D, to: THREE.Vector3, long = 0.42, high = 0.3): Promise<void> => {
    const from = o.position.clone();
    await stage.glide(long, (k) => { o.position.lerpVectors(from, to, k); o.position.y += Math.sin(k * Math.PI) * high; });
  };
  const onTrolley = (k: keyof typeof PLACE): THREE.Vector3 => trolley.localToWorld(PLACE[k].clone());

  /** The player puts things on the trolley: with a tap, or by dragging them there. */
  function load(things: { o: THREE.Object3D; k: keyof typeof PLACE; name: string; mid: number; r: number }[], loaded: (left: number) => void): Promise<void> {
    let left = things.length;
    return new Promise((done) => {
      for (const { o, k, name, mid, r } of things) {
        const from = o.position.clone(), hold = new THREE.Vector3();
        let p: Prop | null = null;
        const down = async (): Promise<void> => {
          if (!p) return;
          stage.drop(p);
          p = null;
          await fly(o, onTrolley(k));
          sfx('pop');
          loaded(--left);
          if (!left) done();
        };
        p = stage.prop(o, {
          name, r, mid: [0, mid, 0], glow: true,
          down: (t) => { hold.copy(o.position).sub(t.at); sfx('tap'); },
          move: (t: Touch) => { o.position.copy(t.at).add(hold); o.position.y = Math.max(0.2, o.position.y); },
          up: (moved) => {
            // what counts is where it is on the screen: a finger knows nothing of depth
            const far = (q: THREE.Vector3): number => { const a = stage.onScreen(o.position), b = stage.onScreen(q); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
            if (!moved || far(onTrolley(k)) < far(from)) void down(); else void fly(o, from, 0.3, 0.1);
          },
        });
      }
    });
  }
  /** The hands of a clock move on by themselves. */
  const run = (h: Hands, from: number, to: number): Promise<void> => stage.glide(0.7, (k) => show(h, from + (to - from) * k));

  // ───────── the platform ─────────
  async function onThePlatform(): Promise<void> {
    await told(T.STAY);
    stage.frame = both(HERE, [2.1, 0.8, 0.55], 0.3, [1.75, 1.8], [2.7, 1.45], 0.45);
    play.tip(voice('mouse'), 'The bouquet and the cake go on the trolley. Careful with the cake!');
    void play.go(cat, [[0.62, 0.7]], 1.4);
    let now = TOWN_TIME;
    await load([{ o: bouquet, k: 'bouquet', name: 'Bouquet', mid: 0.32, r: 0.36 }, { o: cake, k: 'cake', name: 'Cake', mid: 0.24, r: 0.36 }], (left) => { const to = left ? 238 : 239; void run(set.station, now, to); now = to; stage.pop(clockSays(to), new THREE.Vector3(0.02, 2.9, -0.3)); });
    await stage.wait(0.5);
    sfx('whistle');
    pip.strike('cheer');
    await told(T.HEARD);
    // here it comes
    stage.frame = both(HERE, [0.9, 1.15, -0.9], 0.17, [2.0, 2.5], [3.5, 1.8], 0.5);
    play.quiet();
    pip.heading = Math.PI * 1.15;
    cat.heading = Math.PI * 0.95;
    void play.go(pip, [[1.7, -0.3]], 1.6);
    const mum = come('mum', -30, RAILS);
    mum.sit(0.86);
    let waves = false;
    always.set('seat', () => { cars.coach.localToWorld(mum.pos.set(-0.2, mum.perch, -0.36)); if (!waves) mum.heading = mum.g.rotation.y = Math.PI / 2; });
    const rolling = arrive(5.0);
    await stage.wait(3.1);
    waves = true;
    mum.heading = 0;
    play.hold(pip, 'cheer');
    await told(T.WINDOW);
    await rolling;
    await run(set.station, 239, TRAIN_TIME);
    sfx('ring');
    play.hold(pip, 'none');
    always.delete('seat');
    mum.stand();
    void play.hop(mum, 2.35, -0.45, 0.55);
    suitcase.visible = true;
    suitcase.position.set(3.0, 0.16, -0.75);
    suitcase.rotation.y = -0.2;
    await stage.wait(0.6);
    await meet(mum, [2.3, 0.2], [1.72, 0.2]);
    await told(T.HUG);
    stage.frame = both(HERE, [2.1, 0.8, 0.55], 0.3, [1.75, 1.8], [2.7, 1.45], 0.45);
    play.tip(voice('mum'), 'And my suitcase? It has got a button now. I sew buttons on everything.');
    await load([{ o: suitcase, k: 'suitcase', name: 'Suitcase', mid: 0.24, r: 0.4 }], () => {});
  }
  /** The train rolls in and stops with its engine at `x`. */
  async function arrive(x: number): Promise<void> {
    const WAY = 34, LONG = 5.2;
    let t = 0, was = 0, puff = 0;
    while (t < LONG) {
      const dt = await stage.next();
      t = Math.min(LONG, t + dt);
      const k = 1 - (1 - t / LONG) ** 2;
      cars.at(x - WAY * (1 - k), WAY * (k - was));
      was = k;
      if ((puff -= dt) <= 0) { puff = 0.12 + k * 0.2; burst(cars.chimney(), ['#ffffff', '#fff4e4', '#f3ecf6'], 1, { up: 1.5, out: 0.25, size: 0.2, life: 1.6, g: -0.5, y: 0, spread: 0.03 }); }
    }
    sfx('bell');
    let wait = 0;
    always.set('steam', (dt) => { if ((wait -= dt) <= 0) { wait = 0.8; burst(cars.chimney(), ['#ffffff', '#fff4e4'], 1, { up: 1.2, out: 0.2, size: 0.13, life: 1.6, g: -0.4, y: 0, spread: 0.03 }); } });
  }
  /** Two run towards each other, and hold on. */
  async function meet(mum: Actor, a: [number, number], b: [number, number]): Promise<void> {
    await Promise.all([play.go(mum, [spot(...a)], 2.2), play.go(pip, [spot(...b)], 3)]);
    pip.heading = 1.35;
    mum.heading = -1.35;
    pip.strike('cheer');
    mum.strike('cheer');
    sfx('heart');
    love(pip);
    love(mum);
    await stage.wait(1.1);
    pip.heading = 0.7;
    mum.heading = -0.7;
  }

  // ───────── the tower ─────────
  async function toTheTower(): Promise<void> {
    await told(T.RIDE);
    play.quiet();
    const bikes: { r: Ride; a: Actor }[] = [];
    const start = SQUARE.x - 21, end = SQUARE.x + 0.3;
    await play.turn(() => {
      at = SQUARE;
      for (const [a, z, dye, k] of [[cat, 1.6, '#4f9fb5', 1], [pip, 2.5, '#f2715c', 0.88]] as const) {
        const r = ride('bike', { roof: dye });
        r.g.scale.setScalar(k);
        stage.scene.add(r.g);
        a.pos.set(start - (a === pip ? 1.1 : 0), 0, z);
        a.heading = a.g.rotation.y = Math.PI / 2;
        a.sit(0.75 * k, 'ride');
        bikes.push({ r, a });
      }
      stage.shade(start, 1.6, 6);
      stage.frame = both({ x: start, z: 0 }, [0.4, 0.75, 1.8], 0.24, [2.0, 2.3], [3.6, 1.75], 0.25);
    });
    // each press of the button is a push on the pedals; without any, one gets there too
    let push = 0;
    const go = button('Pedal!', () => { push = Math.min(2.6, push + 0.9); sfx('dig'); }, 'main');
    play.tip(voice('mouse'), 'Four minutes, two bicycles, one clock. We have never been this fast!', go);
    let rang = false;
    while (cat.pos.x < end) {
      const dt = await stage.next();
      push = Math.max(0, push - dt * 1.3);
      const v = Math.min(2.6 + push, Math.max(0.7, (end - cat.pos.x) * 2.2));
      for (const { r, a } of bikes) {
        const mine = a === cat ? v : v * (1 + (cat.pos.x - 1.1 - a.pos.x) * 0.35);
        a.pos.x += mine * dt;
        a.speed = mine;
        r.g.position.set(a.pos.x + 0.3 * r.g.scale.x, 0, a.pos.z);
        r.g.rotation.y = Math.PI / 2;
        r.roll(mine * dt);
      }
      if (!rang && cat.pos.x > end - 9) { rang = true; sfx('whistle'); }
      stage.shade(cat.pos.x, 1.6, 6);
      stage.frame = both({ x: cat.pos.x, z: 0 }, [0.4, 0.75, 1.8], 0.24, [2.0, 2.3], [3.6, 1.75], 0.25);
    }
    play.quiet();
    sfx('ring');
    for (const { r, a } of bikes) {
      a.stand();
      r.g.add(make('bikestand'));
      r.g.rotation.z = 0.1;
      a.pos.z -= 0.55;
    }
    stage.shade(SQUARE.x + 1.6, 0.6, 6);
    void play.go(cat, [spot(0.9, 0.55)], 2);
    await play.go(pip, [spot(1.75, 0.35)], 2);
    cat.heading = pip.heading = Math.PI;
    stage.frame = both(SQUARE, [1.5, 2.6, -1], 0.08, [1.9, 3.3], [4.2, 2.9], 0.2);
    await told(T.TOWER);

    // ── four minutes on ──
    const F = { look: [DIAL.x, DIAL.y, DIAL.z] as [number, number, number], pitch: 0.03 };
    stage.frame = { tall: { ...F, look: [DIAL.x, DIAL.y - 0.25, DIAL.z], w: 0.8, h: 1.3 }, wide: { ...F, look: [DIAL.x, DIAL.y - 0.18, DIAL.z], w: 1.5, h: 0.9 } };
    play.tip(voice('mouse'), 'The big hand. Gently, she is older than I am.');
    await new Promise<void>((done) => {
      let now: number = TOWN_TIME, base = 0, from = 0;
      const angle = (t: Touch): number => Math.atan2(t.at.x - DIAL.x, t.at.y - DIAL.y) / (Math.PI * 2) * 60;
      const to = (n: number): void => {
        const was = Math.round(now);
        now = Math.min(TRAIN_TIME, Math.max(TOWN_TIME, n));
        show(set.tower, now);
        if (Math.round(now) !== was) { sfx('tap'); stage.pop(clockSays(Math.round(now)), DIAL.clone().add(new THREE.Vector3(0, 0.62, 0.2))); }
      };
      const p = stage.prop(set.tower.minute, {
        name: 'Big hand', r: 0.34, mid: [0, 0.3, 0], glow: true,
        down: (t) => { base = angle(t); from = now; },
        move: (t) => { let d = angle(t) - base; d -= Math.round(d / 60) * 60; to(from + d); },
        up: (moved) => { to(moved ? Math.round(now) : now + 1); if (now >= TRAIN_TIME) { stage.drop(p); sfx('good'); done(); } },
      });
    });
    await stage.wait(0.7);

    // ── four times ──
    // nobody sees that somebody puts the bicycles away
    bikes.forEach(({ r }, i) => { r.g.position.set(...((q): [number, number, number] => [q[0], 0, q[1]])(spot(-1.5 - i * 0.5, -0.75 - i * 0.35))); r.g.rotation.y = 1.2; });
    stage.frame = { tall: { look: [BELL.x, 1.25, BELL.z], pitch: 0.1, w: 1.35, h: 2.1 }, wide: { look: [BELL.x, 1.05, BELL.z], pitch: 0.08, w: 2.6, h: 1.5 } };
    pip.pos.set(BELL.x + 0.95, 0, BELL.z + 0.5);
    cat.pos.set(BELL.x - 0.9, 0, BELL.z + 0.45);
    pip.heading = pip.g.rotation.y = -0.9;
    cat.heading = cat.g.rotation.y = 0.9;
    stage.shade(BELL.x, 0, 5);
    await told(T.BELL);
    play.tip(voice('mouse'), 'Four times, one for every minute she gave us!');
    let swing = 0, t = 0;
    always.set('bell', (dt) => { t += dt; swing *= Math.exp(-dt * 0.9); set.bell.rotation.z = Math.sin(t * 5.2) * swing; });
    await new Promise<void>((done) => {
      let n = 0, again = 0;
      const p = stage.prop(set.bell, {
        name: 'Bell', r: 0.42, mid: [0, -0.4, 0], glow: true,
        down: () => {
          if (n === 4 || t < again) return;
          again = t + 0.35;
          n++;
          t = 0; again = 0.35;
          swing = 0.42;
          sfx('bell');
          cat.strike('dig');
          stage.pop(['One', 'Two', 'Three', 'Four!'][n - 1], new THREE.Vector3(BELL.x, 2.0, BELL.z + 0.4));
          burst(new THREE.Vector3(BELL.x, 1.6, BELL.z + 0.3), ['#ffe89a', '#ffd34d', '#fff6d8'], 8, { up: 1.2, out: 1.2, size: 0.03, g: 2 });
          if (n === 4) { stage.drop(p); pip.strike('cheer'); void stage.wait(1.1).then(done); }
        },
      });
    });

    // ── and here she comes ──
    stage.frame = both(SQUARE, [1.7, 1, 0.4], 0.22, [1.9, 2.3], [3.4, 1.65], 0.54);
    stage.shade(SQUARE.x + 1.6, 0.6, 6);
    void play.go(cat, [spot(0.62, 0.7)], 2.4);
    void play.go(pip, [spot(1.7, 0.4)], 2.4);
    const mum = come('mum', SQUARE.x + 9.5, 1.4, -1.6), jasper = come('raccoon', SQUARE.x + 11.6, 2.35, -1.6);
    suitcase.visible = true;
    // Jasper pushes everything along
    trolley.rotation.y = Math.PI;
    trolley.position.set(jasper.pos.x - 1.15, 0, 2.27);
    for (const [k, o] of [['bouquet', bouquet], ['cake', cake], ['suitcase', suitcase]] as const) { trolley.add(o); o.position.copy(PLACE[k]); }
    always.set('trolley', () => { trolley.position.x = Math.min(trolley.position.x, jasper.pos.x - 1.15); });
    const cart = play.go(jasper, [[SQUARE.x + 2.3, 2.35]], 2);
    await play.go(mum, [spot(2.6, 0.3)], 2.3);
    pip.heading = 1.4;
    await told(T.FOLLOWED.slice(0, 1));
    pip.strike('cheer');
    void told(T.FOLLOWED.slice(1));
    await meet(mum, [2.32, 0.25], [1.74, 0.25]);
    await told(T.HUG);
    await cart;
    always.delete('trolley');
    // the trolley came the other way around
    for (const o of [bouquet, cake, suitcase]) { stage.scene.attach(o); o.rotation.set(0, 0, 0); }
    jasper.heading = -0.9;
    await told(T.DELIVERED);
    void play.go(jasper, [spot(3.4, 0.6)], 1.6).then(() => { jasper.heading = -0.6; });
  }

  // ───────── what she says about them ─────────
  async function unwrap(way: number): Promise<void> {
    const mum = who.mum!;
    stage.frame = both(at, [1.95, 0.8, 0.7], 0.26, [1.35, 1.75], [2.5, 1.3], 0.38);
    void play.go(cat, [spot(0.75, 0.35)], 1.4).then(() => { cat.heading = 0.6; });
    for (const v of ['bunny', 'pig'] as const) if (way || !mine.flowers || !mine.cake) come(v, ...spot(v === 'bunny' ? 3.15 : 0.1, 0.1), v === 'bunny' ? -0.5 : 0.6);
    const left = new Map<'bouquet' | 'cake', THREE.Object3D>([['bouquet', bouquet], ['cake', cake]]);
    const lines = { bouquet: () => T.aboutFlowers(tied, mine.flowers, !way), cake: () => T.aboutCake(baked, mine.cake) };
    while (left.size) {
      play.tip(voice('mum'), left.size === 2 ? 'Presents? For me? Which one first?' : 'And there is another one!');
      const k = await new Promise<'bouquet' | 'cake'>((f) => {
        const props = [...left].map(([key, o]) => stage.prop(o, { name: key === 'cake' ? 'Cake' : 'Bouquet', r: 0.36, mid: [0, 0.3, 0], glow: true, up: () => { for (const p of props) stage.drop(p); f(key); } }));
      });
      const o = left.get(k)!, back = o.position.clone();
      left.delete(k);
      play.quiet();
      mum.heading = 0;
      sfx('gift');
      const front = mum.g.localToWorld(k === 'cake' ? new THREE.Vector3(0, 0.3, 0.5) : new THREE.Vector3(0.46, 0.18, 0.3));
      // a cake is for looking at: she tips it a little
      const tip = (to: number): void => { const from = o.rotation.x; void stage.glide(0.55, (q) => { o.rotation.x = from + (to - from) * q; }); };
      if (k === 'cake') tip(0.72);
      await fly(o, front, 0.6);
      mum.strike('cheer');
      sfx('heart');
      love(mum);
      await stage.wait(0.7);
      await told(lines[k]());
      if (k === 'cake') { tip(0); await fly(o, back, 0.55); } else mum.g.attach(o);
    }
    mum.heading = -0.6;
    pip.heading = 0.6;
    const [a, b, c] = T.WHY;
    await told([a, way ? ['mum', T.WHY_THERE] : b, c]);
    // and there he is, with ice cream
    const bruno = come('bear', ...spot(way ? -3 : 5.6, 0.75), way ? 1.57 : -1.57);
    await play.go(bruno, [spot(way ? 0.15 : 3.15, 0.75)], 2.6);
    bruno.heading = way ? 0.7 : -0.7;
    for (const [who3, i] of [[mum, 0], [pip, 1], [cat, 2]] as const) { who3.tool('icecream'); void stage.wait(i * 0.2).then(() => sfx('pop')); }
    await told(T.BRUNO);
    for (const x of [mum, pip, cat, bruno]) x.strike('cheer');
    sfx('good');
    await stage.wait(1.1);
    if (!way) return;
    const keep = await play.ask(voice('mouse'), T.KEEP, [{ text: 'Keep the new time', more: 'Four is four' }, { text: 'Give them back', more: 'Four minutes for everybody' }]);
    reunion.clock = keep ? 'late' : 'right';
    touch();
    await told([T.KEPT[keep]]);
  }

  // ───────── the picture ─────────
  async function picture(): Promise<string> {
    const crowd = (['bear', 'pig', 'sheep', 'raccoon', 'bunny'] as const);
    const duck = come('duck', ...spot(-1.6, 1.5), 1.57);
    set.camera.visible = true;
    const carry = (): void => { set.camera.position.set(duck.pos.x + 0.55, 0, duck.pos.z + 0.25); set.camera.rotation.y = Math.PI / 2; };
    always.set('camera', carry);
    await play.go(duck, [spot(0.25, 1.55)], 2);
    duck.heading = 0.5;
    await told(T.DILLY);
    await play.turn(() => {
      always.delete('camera');
      duck.g.visible = set.camera.visible = trolley.visible = false;
      const c = 1.5;
      const stand = (v: Voice | 'me', x: number, z: number): void => { come(v, ...spot(c + x, z), (Math.random() - 0.5) * 2.4); };
      stand('mouse', -0.42, 0.74);
      stand('mum', 0.42, 0.74);
      stand('me', -1.24, 0.68);
      stand('bunny', 1.28, 0.68);
      stand('bear', 0, -0.05);
      stand('pig', -0.86, -0.05);
      stand('sheep', 0.9, -0.05);
      stand('raccoon', -1.72, -0.1);
      stand('dog', 1.78, -0.1);
      const [sx, sz] = spot(c, 1.5);
      suitcase.position.set(sx + 0.95, 0, sz + 0.05);
      suitcase.rotation.y = -0.25;
      cake.position.set(sx - 0.06, 0, sz + 0.15);
      cake.rotation.x = 0.12;
      stage.shade(sx, 0.4, 5);
    });
    let view = 0;
    const finder = el('div', { class: 'finder' });
    stage.view.append(finder);
    // the point it looks at, from how steep, and how much of the world is in the picture to each side
    const VIEWS: [[number, number, number], number, number][] = [[[1.5, 0.84, 0.5], 0.14, 1.66], [[1.5, 1.0, 0.4], -0.045, 1.86], [[1.5, 0.76, 0.1], 0.55, 2.2]];
    const aim = (): void => {
      const [[x, y, z], pitch, half] = VIEWS[view], q = finder.getBoundingClientRect(), wide = q.width || innerWidth;
      // the finder may hang a little above the middle of the screen
      const up = ((innerHeight / 2 - q.top - q.height / 2) * 2 * half) / wide;
      stage.frame = both(at, [x, y - up, z], pitch, [(half * innerWidth) / wide, 0.1], [0.1, (half * innerHeight) / wide]);
    };
    let size = '';
    always.set('finder', () => { const now = `${innerWidth} ${innerHeight}`; if (now !== size) { size = now; aim(); } });
    // some flowers for the one who lies down in them
    const patch = new THREE.Group();
    for (let i = 0; i < 16; i++) { const f = make(i % 3 ? 'flower1' : 'flower3', undefined, false), a = (i * 0.618) % 1; f.position.set(spot(1.5 - 2 + a * 4, 0)[0], 0, spot(0, 3.0 + ((i * 0.37) % 1) * 0.7)[1]); f.scale.setScalar(0.9); f.rotation.y = i; patch.add(f); }
    stage.scene.add(patch);
    const all = Object.entries(who).filter(([v]) => v !== 'duck').map(([v, a]) => ({ v, a }));
    let posing = false;
    for (;;) {
      const url = await new Promise<string>((done) => {
        const foot = (): void => {
          aim();
          patch.visible = view === 1;
          const cards = el('div', { class: 'answers spots' }, ...T.SPOTS.map((q, i) => el('button', { class: i === view ? 'answer on' : 'answer', onclick: () => { sfx('tap'); view = i; foot(); } }, el('span', {}, el('b', {}, q.name), el('small', {}, q.text)))));
          play.tip({ face: 'face_duck', name: NPCS.duck.name }, posing ? T.READY : T.CHEESE, cards, button(posing ? 'Take the picture' : 'Look over here!', () => {
            if (!posing) {
              posing = true;
              sfx('honk');
              for (const { v, a } of all) { a.heading = v === 'mouse' ? 0.22 : v === 'mum' ? -0.22 : 0; if (!['mouse', 'mum', 'bear'].includes(v)) play.hold(a, 'cheer'); }
              foot();
              return;
            }
            const taken = photograph(stage.scene, stage.camera, finder.getBoundingClientRect(), 392);
            sfx('tap');
            const flash = el('div', { class: 'flash' });
            stage.view.append(flash);
            void stage.wait(0.6).then(() => flash.remove());
            done(taken);
          }, 'main'));
        };
        foot();
      });
      finder.hidden = true;
      const print = el('div', { class: 'print' }, el('img', { src: url, alt: 'Everybody, looking at you' }), el('p', {}, 'Four minutes'));
      stage.view.append(print);
      const good = await new Promise<boolean>((f) => {
        play.tip({ face: 'face_duck', name: NPCS.duck.name }, 'Nobody blinked! Well. Nobody blinked much.', el('div', { class: 'two' }, button('Once more', () => f(false), 'plain'), button('That is the one', () => f(true), 'main')));
      });
      print.remove();
      finder.hidden = false;
      if (good) { always.delete('finder'); finder.remove(); return url; }
    }
  }

  void (async () => {
    await stage.wait(0.5);
    await told(T.START);
    // what the player did not make, the others bring
    for (const [has, o, v, line] of [[mine.flowers, bouquet, 'bunny', T.BROUGHT.bouquet], [mine.cake, cake, 'pig', T.BROUGHT.cake]] as const) if (!has) { who[v]!.strike('cheer'); await told([line]); burst(o.position, ['#fff6d8', '#ffd75c'], 8, { y: 0.3, up: 1.2, size: 0.03 }); }
    const way = await play.ask(voice('mouse'), T.QUESTION, [{ text: 'Stay here with me', more: 'We load the trolley and watch the rails', img: 'trolley' }, { text: 'Off to the tower!', more: 'By bicycle, to turn the hands', img: 'towerbell' }]);
    await (way ? toTheTower() : onThePlatform());
    await unwrap(way);
    made.photo = await picture();
    over = true;
    finish();
  })();

  function finish(): void {
    const first = !reunion.seen;
    reunion.seen++;
    count('reunion');
    touch();
    stage.close();
    placeFrame();
    const pay = first ? 60 + 15 * chapter() : 0;
    if (pay) addCoins(pay);
    sfx('win');
    openPanel('Four minutes', (b) => {
      b.append(photo(), el('div', { class: 'list' },
        ...(pay ? [row('face_mum', 'From Pip\'s mum', 'She had it sewn into her coat, for a good reason', coins(`+${pay}`))] : []),
        row('photoframe', 'It hangs at Riverside station', 'Everybody who takes the train walks past it'),
        ...(way2() ? [row('towerbell', 'The clock on the tower', reunion.clock === 'right' ? 'Right on time, since today' : 'Four minutes late, as it should be')] : [])));
    }, { img: 'face_mum', tone: 'var(--pink)', foot: () => [button('Back to town', closePanel, 'main')], onClose: () => { if (first) befriend('mouse', 4); } });
  }
  const way2 = (): boolean => at === SQUARE;
}

// ───────── in the town ─────────
/** Beside the platform of Riverside station. */
const FRAME = new THREE.Vector3(-3.1, 0, 50.2);
let frame: THREE.Group | null = null;
let hung = '';
let tower: ReturnType<typeof hands>;
let look = 0;

const photo = (): HTMLElement => el('div', { class: 'print still' }, el('img', { src: made.photo, alt: 'Everybody at the station' }), el('p', {}, 'Four minutes'));
function placeFrame(): void {
  if (!made.photo || hung === made.photo) return;
  hung = made.photo;
  if (!frame) {
    frame = put('photoframe', FRAME.x, FRAME.z, 0.15);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.6), new THREE.MeshBasicMaterial());
    face.position.set(0, 1.55, 0.048);
    frame.add(face);
    setObstacles('photoframe', [-0.4, 0.4].map((x) => ({ x: FRAME.x + x, z: FRAME.z, r: 0.2 })));
  }
  const mat = (frame.children[frame.children.length - 1] as THREE.Mesh).material as THREE.MeshBasicMaterial, img = new Image();
  img.onload = () => { mat.map?.dispose(); mat.map = new THREE.Texture(img); mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.needsUpdate = true; mat.needsUpdate = true; };
  img.src = made.photo;
}
function openPhoto(): void {
  openPanel('Four minutes', (b, redraw) => {
    b.append(photo(), el('div', { class: 'list' },
      row('towerbell', 'The clock on the tower', reunion.clock === 'right' ? 'It is right on time' : 'It runs four minutes late', button(reunion.clock === 'right' ? 'Make it late' : 'Set it right', () => { reunion.clock = reunion.clock === 'right' ? 'late' : 'right'; touch(); setClock(); sfx('bell'); redraw(); }))));
  }, { img: 'photoframe', tone: 'var(--pink)', foot: () => [button('Close', closePanel, 'plain'), button('Live it again', () => { closePanel(); open(); }, 'main')] });
}
/** The clock on the tower shows the player's own time, only a little late. */
function setClock(): void {
  const d = new Date();
  show(tower, d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60 - (reunion.clock === 'right' ? 0 : 4));
}

export const reunionModule: GameModule = {
  id: 'reunion',
  words: { vi },
  places: { photo: { at: () => FRAME, front: 1, arrow: 2.9 } },
  icons() {
    shot('face_mum', ['head', 'eyes', 'body', 'armL', 'armR'].map((p) => `mouse_${p}`), 0.25, 0.08, (p) => inOtherClothes(p, MUM));
    shot('trolley', ['trolley'], 0.6, 0.4);
    shot('towerbell', ['towerbell'], 0.3, 0.12);
    shot('photoframe', ['photoframe'], 0.3, 0.1);
  },
  init() {
    tower = hands(1.14);
    tower.g.position.set(0.2, 4.85, -9.66);
    scene.add(tower.g);
    todayCards.add(() => {
      const s = state();
      if (s === 'tomorrow') return { img: 'face_mum', name: 'Tomorrow, at four', text: 'Pip\'s mum comes home. Your present is waiting for her' };
      return s === 'now' ? { img: 'face_mum', name: 'Meet the train', text: gifts() ? 'Pip\'s mum arrives at four, and your present is ready' : 'Pip\'s mum arrives at four. Everybody is coming', badge: 'Today at four', promised: true, run: open } : null;
    }, -1);
    errands.add({
      open: () => false,
      ready: () => null,
      draw: (id) => (id === 'mouse' && state() === 'now' ? row('face_mum', 'Pip\'s mum comes at four', 'Will you come to the station with me?', button('Yes, let us go', () => { closePanel(); open(); }, 'main')) : null),
    });
    smallTalk.add((id) => (id !== 'mouse' ? null : reunion.seen ? T.PIP_AFTER[reunion.clock === 'right' ? 1 : 0] : state() === 'now' ? T.PIP_WAITS : null));
  },
  reset() { placeFrame(); setClock(); },
  tick(dt) {
    if ((look -= dt) > 0) return;
    look = 1;
    if (gifts() && !reunion.day) { reunion.day = today.day; touch(); }
    setClock();
  },
  acts: () => (made.photo ? [{ key: 'photo', at: FRAME, r: 1.6, img: 'photoframe', text: 'Look', body: [1, 0.4] as [number, number], run: () => openFromHud(openPhoto) }] : []),
};

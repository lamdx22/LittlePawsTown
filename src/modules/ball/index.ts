// Kicking a ball about on the meadow beside the farm pond: two goals, and after a few kicks a neighbour comes to play along.
// Nobody loses here. Walking into the ball dribbles it, the button kicks it, and whatever rolls too far comes back.
import * as THREE from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { between, clock } from '../../core/clock';
import { PITCH } from '../../core/farmland';
import { flow } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { me } from '../../core/player';
import { coin, fly } from '../../core/ui';
import { shot } from '../../core/view';
import { collide, scene } from '../../core/world';
import { addCoins } from '../../town/bag';
import { hurry, idlers, say, sendOn, step } from '../../town/folk';
import type { Folk } from '../../town/folk';
import { befriend } from '../../town/friends';
import { happenings, mapPins } from '../../town/slots';
import { count } from '../../town/stats';
import { vi } from './vi';

const R = 0.3, MOUTH = 1.02;
/** Metres a second: a kick of the player, a pass of the friend. What the grass takes from it every second. */
const KICK = 7.2, PASS = 5.4, GRASS = 1.15;
const HOURS: [number, number] = [7, 20];
/** The first goals of a day in town are worth something. */
const PAID = 5, PRIZE = 2;
const GOALS = [-1, 1].map((k) => ({ x: PITCH.x + k * PITCH.hw, z: PITCH.z, k }));

const ball = new THREE.Group(), v = new THREE.Vector3(), turn = new THREE.Quaternion(), axis = new THREE.Vector3();
const spot = (): THREE.Vector3 => ball.position;
/** Seconds until it lies in the middle again, after a goal or when it got lost. */
let back = 0, idle = 0, scored = { day: -1, n: 0 };
const flat = (a: THREE.Vector3, b: THREE.Vector3): number => Math.hypot(a.x - b.x, a.z - b.z);

function toMiddle(): void {
  spot().set(PITCH.x, 1.6, PITCH.z);
  v.set(0, 0, 0);
  back = idle = 0;
  sfx('pop');
}
function hit(from: THREE.Vector3, dx: number, dz: number, speed: number, up: number): void {
  const l = Math.hypot(dx, dz) || 1;
  v.set((dx / l) * speed, up, (dz / l) * speed);
  idle = 0;
  sfx('kick');
  burst(from, ['#9fcb46', '#d8c38a'], 4, { y: 0.05, up: 1.2, out: 0.7, size: 0.035, life: 0.4 });
}
/** A kick goes where the player pushes the ball, and into the goal when that is nearly the same. */
function kick(): void {
  const p = spot();
  me.face(p.x, p.z);
  me.strike('kick');
  let a = Math.atan2(p.x - me.pos.x, p.z - me.pos.z);
  for (const g of GOALS) {
    const to = Math.atan2(g.x - p.x, g.z - p.z), off = Math.atan2(Math.sin(to - a), Math.cos(to - a));
    if (Math.abs(off) < 0.7) { a = to; break; }
  }
  hit(p, Math.sin(a), Math.cos(a), KICK, 2.1);
  kicks++;
  call();
}
function goal(g: (typeof GOALS)[number]): void {
  back = 1.5;
  if (scored.day !== clock.day) scored = { day: clock.day, n: 0 };
  count('goals');
  sfx('good');
  fly('Goal!', me.pos);
  burst(new THREE.Vector3(g.x, 0, g.z), CONFETTI, 34, { y: 1.3, up: 3.6, out: 2, size: 0.07, life: 1.5, g: 7, flat: true });
  if (scored.n++ < PAID) { addCoins(PRIZE); fly(`+${PRIZE}`, spot(), coin()); }
  me.strike('cheer');
  if (mate) { mate.a.strike('cheer'); say(mate, 'Goal!'); if (scored.n === 3) befriend(mate.id, 1); }
}

function roll(dt: number): void {
  const p = spot(), px = p.x;
  if (back > 0) { if ((back -= dt) <= 0) { toMiddle(); return; } }
  // whoever walks into it takes it along
  const d = flat(p, me.pos);
  if (d < R + 0.34 && p.y < 0.9 && flow.playing) {
    const nx = (p.x - me.pos.x) / (d || 1), nz = (p.z - me.pos.z) / (d || 1), push = me.speed * 1.18 + 0.4;
    if (v.x * nx + v.z * nz < push) { v.x = nx * push; v.z = nz * push; idle = 0; }
  }
  v.y -= 12 * dt;
  p.addScaledVector(v, dt);
  if (p.y < R) { p.y = R; v.y = v.y < -1.2 ? -v.y * 0.5 : 0; }
  const slow = Math.exp(-(p.y > R + 0.02 ? 0.2 : GRASS) * dt);
  v.x *= slow; v.z *= slow;
  // it bounces off whatever is in the way, and off the water, too
  const at = new THREE.Vector3(p.x, 0, p.z);
  collide(at, R);
  const ox = at.x - p.x, oz = at.z - p.z, o = Math.hypot(ox, oz);
  if (o > 1e-3) { const n = (v.x * ox + v.z * oz) / o; if (n < 0) { v.x -= (1.55 * n * ox) / o; v.z -= (1.55 * n * oz) / o; } p.x = at.x; p.z = at.z; }
  const run = Math.hypot(v.x, v.z);
  if (run > 0.02) ball.quaternion.premultiply(turn.setFromAxisAngle(axis.set(v.z / run, 0, -v.x / run), (run * dt) / R));
  if (!back) for (const g of GOALS) if (Math.abs(p.z - g.z) < MOUTH && p.y < 1.2 && (px - g.x) * g.k <= 0 && (p.x - g.x) * g.k > 0) goal(g);
  // lost, or forgotten somewhere: it is a good ball, it finds the way home
  idle += dt;
  if (!back && Math.hypot(p.x - PITCH.x, p.z - PITCH.z) > (d > 9 ? 1 : 15) && (idle > 14 || Math.hypot(p.x - PITCH.x, p.z - PITCH.z) > 15)) toMiddle();
}

// ───────── somebody to play with ─────────
let mate: Folk | null = null, kicks = 0;
const FRIENDS = ['dog', 'fox', 'bunny', 'raccoon', 'duck', 'frog', 'mouse', 'sheep'];
const AWAY = 13;
function call(): void {
  if (mate || !kicks || !between(...HOURS)) return;
  const free = idlers().sort((a, b) => FRIENDS.indexOf(a.id) - FRIENDS.indexOf(b.id)), f = free.find((q) => flat(q.a.pos, me.pos) < 20) ?? free[0];
  if (!f) return;
  mate = f;
  let wait = 0, came = false, said = 6, tired = 100;
  hurry(f, PITCH.x, PITCH.z, [[62.4, 82], [71, 79], [31.6, 74], [56, 87]]);
  sendOn(f, PITCH.x, PITCH.z - 1.2, (q, dt) => {
    const { a } = q, p = spot(), home = flat(me.pos, new THREE.Vector3(PITCH.x, 0, PITCH.z)) < AWAY;
    if (!came) { came = step(q, dt, 4.2) || flat(a.pos, p) < 6; if (came) say(q, 'Pass!'); }
    if ((tired -= dt) < 0 || !home || !flow.playing || !between(...HOURS)) { if (came) say(q, 'Good game!'); mate = null; kicks = 0; return true; }
    if (!came) return false;
    wait -= dt; said -= dt;
    const d = flat(a.pos, p), mine = flat(me.pos, p);
    if (wait <= 0 && !back && mine > 1.9 && d < 0.85) {
      // a pass: to where the player stands, and when that is right here, into the open
      a.face(p.x, p.z);
      a.strike('kick');
      hit(p, me.pos.x - p.x, me.pos.z - p.z, Math.min(PASS, 2.4 + mine * 0.8), 1.2);
      wait = 1.6;
      if (said < 0) { said = 9; say(q, Math.random() < 0.5 ? 'Your turn!' : 'Here!'); }
      return false;
    }
    if (wait <= 0.9) {
      // to the ball, unless the player has it; then somewhere open, a few steps off
      const free2 = mine > 1.9 && !back, tx = free2 ? p.x : PITCH.x + (me.pos.x < PITCH.x ? 2.6 : -2.6), tz = free2 ? p.z : PITCH.z + (me.pos.z < PITCH.z ? 0.9 : -0.9), far = Math.hypot(tx - a.pos.x, tz - a.pos.z);
      if (far > (free2 ? 0.7 : 0.5)) { a.move(tx - a.pos.x, tz - a.pos.z, 3.1, dt); if (a.pose !== 'none') a.strike('none'); } else a.face(p.x, p.z);
    }
    return false;
  });
}

const MIDDLE = new THREE.Vector3(PITCH.x, 0, PITCH.z);
export const ballModule: GameModule = {
  id: 'ball',
  words: { vi },
  places: { ball: { at: () => (flat(spot(), MIDDLE) < 9 ? new THREE.Vector3(spot().x, 0, spot().z) : MIDDLE), front: 1, arrow: 1.6 } },
  icons() { shot('ball', ['ball'], 0.5, 0.4); },
  init() {
    const posts: { x: number; z: number; r: number }[] = [];
    for (const g of GOALS) {
      const o = make('minigoal');
      o.position.set(g.x, 0, g.z);
      o.rotation.y = -g.k * Math.PI / 2;
      scene.add(o);
      for (const s of [-1, 1]) posts.push({ x: g.x, z: g.z + s * 1.15, r: 0.08 }, { x: g.x + g.k * 0.45, z: g.z + s * 1.18, r: 0.1 });
      for (const s of [-0.9, -0.3, 0.3, 0.9]) posts.push({ x: g.x + g.k * 0.86, z: g.z + s, r: 0.22 });
    }
    setObstacles('ball', posts);
    ball.add(make('ball'));
    ball.position.set(PITCH.x, R, PITCH.z);
    scene.add(ball);
    happenings.add({ name: 'Kick the ball', text: 'On the meadow by the farm pond. Somebody always plays along', img: 'ball', hours: HOURS, at: 'ball' });
    mapPins.add(() => [{ x: PITCH.x, z: PITCH.z, img: 'ball', name: 'Kick the ball' }]);
  },
  reset() { mate = null; kicks = 0; ball.position.set(PITCH.x, R, PITCH.z); v.set(0, 0, 0); back = 0; },
  tick: roll,
  acts: () => (back > 0 ? [] : [{ key: 'ball', at: new THREE.Vector3(spot().x, 0, spot().z), r: 1.35, img: 'ball', text: 'Kick', body: [0.6, 0.4] as [number, number], run: kick }]),
};

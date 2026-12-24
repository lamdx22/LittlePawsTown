// The little train that runs around the city all day. It stops at every station, waits for whoever stands on the track, and takes the player along.
import * as THREE from 'three';
import { Actor } from '../../core/actors';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { DISTRICTS, STATIONS } from '../../core/citymap';
import type { Station } from '../../core/citymap';
import { currentMode, enterMode, flow, leaveMode } from '../../core/flow';
import { burst } from '../../core/fx';
import { RAIL_LENGTH, railAt, railGap, railNear } from '../../core/lines';
import type { GameModule } from '../../core/module';
import { me, setDown } from '../../core/player';
import { ride } from '../../core/rides';
import type { Ride } from '../../core/rides';
import { closePanel, el, openPanel, toast } from '../../core/ui';
import { snap } from '../../core/view';
import { moving, scene } from '../../core/world';
import { link, roof } from '../../town/cells';
import { mapPins } from '../../town/slots';
import { count } from '../../town/stats';

/** Behind the engine: what it is, how far back its middle is, and its colours. */
const CARS: [string, number, string, string][] = [
  ['loco', 0, '#e2604c', '#fff0d0'], ['coach', 3.12, '#4f9fb5', '#ffe2a8'], ['flowerwagon', 5.8, '#e2604c', '#ffd0d8'], ['coach', 8.48, '#e8a942', '#d2ecd2'], ['tubwagon', 11.16, '#4f9fb5', '#bfe4f0'],
];
const TOP = 4.4, HURRY = 8.5, BRAKE = 2, STOPS = 7, RAIL_TOP = 0.15;
/** Metres the engine is past the middle of the platform when the train stands. */
const NOSE = 4.4;
const wrap = (s: number): number => ((s % RAIL_LENGTH) + RAIL_LENGTH) % RAIL_LENGTH;
const stops = STATIONS.map((st) => ({ st, s: wrap(railNear(st.x, st.z) + NOSE) })).sort((a, b) => a.s - b.s);
type Stop = (typeof stops)[number];

const cars = CARS.map(([name, back, roof, wall]) => ({ name, back, dye: { roof, wall }, g: new THREE.Group(), ride: null as Ride | null }));
/** Passengers: which car, and where on it. */
const guests: { a: Actor; car: number; x: number; y: number; z: number }[] = [];
const bathers: THREE.Object3D[] = [];
let at = 0, speed = 0, stand = 0, puff = 0, chime = 0;
let here: Stop | null = null;
/** Where the player waits for it, and where they want to go; `to` null: once around. */
let call: { from: Stop; to: Stop } | null = null;
let trip: { to: Stop; left: number } | null = null;
const seat = new THREE.Vector3();

const spot = (car: number, x: number, y: number, z: number, out = new THREE.Vector3()): THREE.Vector3 => cars[car].g.localToWorld(out.set(x, y, z));
const ahead = (s: number): number => wrap(s - at);
/** Metres until somebody who is standing on the track; far away when it is clear. */
function inTheWay(): number {
  let best = 99;
  for (const a of Actor.all) {
    if (a.perch > 0 || !a.g.visible || guests.some((q) => q.a === a) || (trip && a === me) || railGap(a.pos.x, a.pos.z) > 1.3) continue;
    const d = ahead(railNear(a.pos.x, a.pos.z)) - 1.7;
    if (d > 0 && d < best) best = d;
  }
  return best;
}

function place(): void {
  for (const c of cars) {
    const q = railAt(at - c.back);
    c.g.position.set(q.x, RAIL_TOP, q.z);
    c.g.rotation.y = q.heading;
    c.g.updateMatrixWorld();
  }
  for (const q of guests) {
    spot(q.car, q.x, q.y, q.z, q.a.pos);
    q.a.heading = q.a.g.rotation.y = cars[q.car].g.rotation.y;
  }
}
function getOff(): void {
  trip = null;
  const c = cars[1].g, side = Math.PI / 2 + c.rotation.y;
  // onto the platform when there is one, else onto the meadow
  const p = here?.st;
  if (p) setDown(p.at[0], p.at[1]); else setDown(c.position.x + Math.sin(side) * 2.2, c.position.z + Math.cos(side) * 2.2);
  me.g.rotation.y = me.heading = side;
}
function board(to: Stop): void {
  trip = { to, left: to === here ? RAIL_LENGTH : ahead(to.s) };
  call = null;
  stand = 0.8;
  sfx('whistle');
  count('rides');
  enterMode({
    id: 'train', ride: true, zoom: 1.12,
    button: () => ({ img: 'train', text: 'Get off' }),
    press: leaveMode,
    focus: () => seat,
    end: () => { if (trip) getOff(); },
  });
  me.sit(0);
}
/** Ask for the train; when it is far away it comes around the next bend. */
function send(from: Stop, to: Stop): void {
  call = { from, to };
  if (here === from) return;
  if (ahead(from.s) > 46) { at = wrap(from.s - 46); speed = TOP; here = null; stand = 0; place(); }
  sfx('bell');
  toast('The train is coming!');
}
function openStation(from: Stop): void {
  openPanel('Where to?', (b) => {
    const go = (to: Stop) => (): void => { closePanel(); send(from, to); };
    b.append(el('div', { class: 'list' }, ...stops.filter((q) => q !== from).map((q) => link(roof(DISTRICTS[q.st.district].roofs[0]), q.st.name, DISTRICTS[q.st.district].about, go(q))), link('train', 'Once around the city', 'And back to this platform', go(from))));
  }, { img: 'train', tone: 'var(--blue)', sub: `From ${from.st.name}. The train is free, and the ducks do not bite.` });
}

function tick(dt: number): void {
  const top = trip ? HURRY : TOP;
  let want = top;
  if (stand > 0) {
    stand -= dt;
    want = 0;
    speed = 0;
    if (here && call?.from === here) {
      if (Math.hypot(me.pos.x - here.st.at[0], me.pos.z - here.st.at[1]) < 6 && flow.playing && !currentMode()) { board(call.to); } else if (stand <= 0.5) call = null;
    }
    if (stand <= 0 && here) { here = null; if (!trip && near(26)) sfx('whistle'); }
  } else {
    // the next station; a passenger is taken straight to theirs
    const next = trip ? null : stops.reduce((a, b) => (wrap(b.s - at + 0.01) < wrap(a.s - at + 0.01) ? b : a));
    const d = trip ? trip.left : ahead(next!.s);
    want = Math.min(top, Math.sqrt(2 * BRAKE * Math.max(0, d)) + 0.12);
    const gap = inTheWay();
    if (gap < 7) { want = Math.min(want, gap < 2.4 ? 0 : Math.sqrt(2 * BRAKE * (gap - 2.4))); if ((chime -= dt) <= 0) { chime = 2.4; if (near(24)) sfx('bell'); } }
    speed += Math.min(1.6 * dt, want - speed);
    const step = Math.max(0, speed * dt);
    if (d <= Math.max(step, 0.03)) {
      at = wrap(at + d);
      speed = 0;
      here = trip?.to ?? next!;
      stand = STOPS;
      if (near(26)) sfx('bell');
      if (trip) { place(); me.stand(); trip.left = 0; toast(`${here.st.name}!`); leaveMode(); }
    } else {
      at = wrap(at + step);
      if (trip) trip.left -= step;
    }
  }
  place();
  if (trip) {
    spot(1, 0, 0.86, -0.36, seat);
    me.pos.copy(seat);
    me.pos.y = seat.y + me.perch;
    me.heading = me.g.rotation.y = cars[1].g.rotation.y;
  }
  bathers.forEach((b, i) => { b.position.y = 0.96 + Math.sin(flow.now * 3 + i * 1.7) * 0.03; b.rotation.y = Math.sin(flow.now * 0.6 + i * 2) * 0.7 + i; });
  const wide = near(60);
  for (const c of cars) c.g.visible = wide;
  for (const q of guests) { q.a.g.visible = wide; if (wide) q.a.update(dt, flow.now); }
  if (wide) { place(); for (const c of cars) c.ride?.roll(speed * dt); }
  moving.set('train', trip ? [] : cars.flatMap((c) => [-0.7, 0.7].map((o) => ({ x: c.g.position.x + Math.sin(c.g.rotation.y) * o, z: c.g.position.z + Math.cos(c.g.rotation.y) * o, r: 0.62 }))));
  if ((puff -= dt) <= 0 && wide) {
    puff = speed > 0.5 ? 0.9 / speed + 0.06 : 0.7;
    burst(spot(0, 0, 2.2, 1.0), ['#ffffff', '#fff4e4', '#f3ecf6'], 1, { up: 1.5, out: 0.25, size: speed > 0.5 ? 0.22 : 0.13, life: 1.7, g: -0.5, y: 0, spread: 0.03 });
  }
}
const near = (r: number): boolean => Math.hypot(cars[0].g.position.x - me.pos.x, cars[0].g.position.z - me.pos.z) < r;

const platform = (q: Station): THREE.Vector3 => new THREE.Vector3(q.at[0], 0.16, q.at[1]);
export const trainModule: GameModule = {
  id: 'train',
  places: { station: { at: () => platform(stops.reduce((a, b) => (Math.hypot(b.st.x - me.pos.x, b.st.z - me.pos.z) < Math.hypot(a.st.x - me.pos.x, a.st.z - me.pos.z) ? b : a)).st), front: 0.4, arrow: 3.4 } },
  icons() { snap('train', ride('loco', cars[0].dye, false).g, 0.6, 0.3); },
  init() {
    mapPins.add(() => STATIONS.map((s) => ({ x: s.at[0], z: s.at[1], img: 'train', name: `${s.name} station` })));
    for (const c of cars) { c.ride = ride(c.name, c.dye); c.g.add(c.ride.g); scene.add(c.g); }
    for (const [i, [name, x, z, r]] of ([['duckling', -0.3, 0.45, 0.4], ['duckling', 0.28, 0.1, 2], ['duckie', 0, -0.42, 0.2], ['duckling', -0.22, -0.02, 5]] as const).entries()) {
      const d = make(name);
      d.position.set(x, 0.96, z);
      d.rotation.y = r + i;
      if (name === 'duckie') d.scale.setScalar(0.8);
      cars[4].g.add(d);
      bathers.push(d);
    }
    for (const [kind, size, turn, car, x, z, seatY] of [['mouse', 0.8, 0.45, 0, 0, -0.98, 0.8], ['bunny', 0.8, 0.3, 3, -0.24, -0.36, 0.86], ['frog', 0.78, 0.55, 3, 0.26, -0.36, 0.86], ['sheep', 0.8, 0.6, 1, 0, 0.74, 0.86]] as const) {
      const a = new Actor(kind, 0, 0, size, turn);
      a.sit(seatY);
      guests.push({ a, car, x, y: a.perch, z });
    }
    at = wrap(stops[0].s - 60);
    place();
  },
  reset() { call = null; },
  tick,
  acts: () => (trip ? [] : stops.map((q) => ({ key: `station_${q.st.id}`, at: platform(q.st), r: 2.6, img: 'train', text: 'Train', body: [1.8, 2] as [number, number], run: () => openStation(q) }))),
};

// The little train that runs around the city all day. It stops at every station, waits for whoever stands on the track, and takes the player along.
import * as THREE from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { DISTRICTS, STATIONS } from '../../core/citymap';
import type { Station } from '../../core/citymap';
import { currentMode, enterMode, flow, leaveMode } from '../../core/flow';
import { CITY_RAIL } from '../../core/lines';
import type { GameModule } from '../../core/module';
import { me, setDown } from '../../core/player';
import { ride } from '../../core/rides';
import { Train } from '../../core/trains';
import type { Car } from '../../core/trains';
import { closePanel, el, openPanel, toast } from '../../core/ui';
import { snap } from '../../core/view';
import { link, roof } from '../../town/cells';
import { mapMovers, mapPins } from '../../town/slots';
import { count } from '../../town/stats';
import { phrase } from '../../core/words';
import { vi } from './vi';

/** Behind the engine: what it is, how far back its middle is, and its colours. */
const CARS: Car[] = ([
  ['loco', 0, '#e2604c', '#fff0d0'], ['coach', 3.12, '#4f9fb5', '#ffe2a8'], ['flowerwagon', 5.8, '#e2604c', '#ffd0d8'], ['coach', 8.48, '#e8a942', '#d2ecd2'], ['tubwagon', 11.16, '#4f9fb5', '#bfe4f0'],
] as const).map(([name, back, roof, wall]) => ({ name, back, roof, wall }));
const TOP = 4.4, HURRY = 8.5, BRAKE = 2, STOPS = 7, SEAT = 0.86;
/** Metres the engine is past the middle of the platform when the train stands. */
const NOSE = 4.4;
interface Stop { st: Station; s: number }
const stops: Stop[] = STATIONS.map((st) => ({ st, s: (CITY_RAIL.near(st.x, st.z).s + NOSE) % CITY_RAIL.length })).sort((a, b) => a.s - b.s);
let train: Train;
const bathers: THREE.Object3D[] = [];
let stand = 0;
let here: Stop | null = null;
/** Where the player waits for it, and where they want to go; `to` null: once around. */
let call: { from: Stop; to: Stop } | null = null;
let trip: { to: Stop; left: number } | null = null;
const seat = new THREE.Vector3();

function getOff(): void {
  trip = null;
  const c = train.cars[1].g, side = Math.PI / 2 + c.rotation.y;
  // onto the platform when there is one, else onto the meadow
  const p = here?.st;
  if (p) setDown(p.at[0], p.at[1]); else setDown(c.position.x + Math.sin(side) * 2.2, c.position.z + Math.cos(side) * 2.2);
  me.g.rotation.y = me.heading = side;
}
function board(to: Stop): void {
  trip = { to, left: to === here ? CITY_RAIL.length : train.ahead(to.s) };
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
  if (train.ahead(from.s) > 46) { train.at = train.wrap(from.s - 46); train.speed = TOP; here = null; stand = 0; train.place(); }
  sfx('bell');
  toast('The train is coming!');
}
function openStation(from: Stop): void {
  openPanel('Where to?', (b) => {
    const go = (to: Stop) => (): void => { closePanel(); send(from, to); };
    b.append(el('div', { class: 'list' }, ...stops.filter((q) => q !== from).map((q) => link(roof(DISTRICTS[q.st.district].roofs[0]), q.st.name, DISTRICTS[q.st.district].about, go(q))), link('train', 'Once around the city', 'And back to this platform', go(from))));
  }, { img: 'train', tone: 'var(--blue)', sub: phrase`From ${from.st.name}. The train is free, and the ducks do not bite.` });
}

function tick(dt: number): void {
  if (stand > 0) {
    stand -= dt;
    train.speed = 0;
    if (here && call?.from === here) {
      if (Math.hypot(me.pos.x - here.st.at[0], me.pos.z - here.st.at[1]) < 6 && flow.playing && !currentMode()) { board(call.to); } else if (stand <= 0.5) call = null;
    }
    if (stand <= 0 && here) { here = null; if (!trip && train.near(26)) sfx('whistle'); }
  } else {
    // the next station; a passenger is taken straight to theirs
    const next = trip ? null : stops.reduce((a, b) => (train.ahead(b.s + 0.01) < train.ahead(a.s + 0.01) ? b : a));
    const d = trip ? trip.left : train.ahead(next!.s);
    const step = train.drive(dt, Math.min(trip ? HURRY : TOP, Math.sqrt(2 * BRAKE * Math.max(0, d)) + 0.12), BRAKE, !!trip);
    if (d <= Math.max(step, 0.03)) {
      train.at = train.wrap(train.at + d);
      train.speed = 0;
      here = trip?.to ?? next!;
      stand = STOPS;
      if (train.near(26)) sfx('bell');
      if (trip) { train.place(); me.stand(); trip.left = 0; toast(phrase`${here.st.name}!`); leaveMode(); }
    } else {
      train.at = train.wrap(train.at + step);
      if (trip) trip.left -= step;
    }
  }
  train.show(dt, !!trip);
  if (trip) train.carry(1, 0, -0.36, SEAT, seat);
  bathers.forEach((b, i) => { b.position.y = 0.96 + Math.sin(flow.now * 3 + i * 1.7) * 0.03; b.rotation.y = Math.sin(flow.now * 0.6 + i * 2) * 0.7 + i; });
}

const platform = (q: Station): THREE.Vector3 => new THREE.Vector3(q.at[0], 0.16, q.at[1]);
export const trainModule: GameModule = {
  id: 'train',
  words: { vi },
  places: { station: { at: () => platform(stops.reduce((a, b) => (Math.hypot(b.st.x - me.pos.x, b.st.z - me.pos.z) < Math.hypot(a.st.x - me.pos.x, a.st.z - me.pos.z) ? b : a)).st), front: 0.4, arrow: 3.4 } },
  icons() { snap('train', ride('loco', CARS[0], false).g, 0.6, 0.3); },
  init() {
    mapPins.add(() => STATIONS.map((s) => ({ x: s.at[0], z: s.at[1], img: 'train', name: phrase`${s.name} station` })));
    train = new Train('train', CITY_RAIL, CARS);
    mapMovers.add(() => train.onMap());
    for (const [i, [name, x, z, r]] of ([['duckling', -0.3, 0.45, 0.4], ['duckling', 0.28, 0.1, 2], ['duckie', 0, -0.42, 0.2], ['duckling', -0.22, -0.02, 5]] as const).entries()) {
      const d = make(name);
      d.position.set(x, 0.96, z);
      d.rotation.y = r + i;
      if (name === 'duckie') d.scale.setScalar(0.8);
      train.cars[4].g.add(d);
      bathers.push(d);
    }
    for (const [kind, size, turn, car, x, z, y] of [['mouse', 0.8, 0.45, 0, 0, -0.98, 0.8], ['bunny', 0.8, 0.3, 3, -0.24, -0.36, SEAT], ['frog', 0.78, 0.55, 3, 0.26, -0.36, SEAT], ['sheep', 0.8, 0.6, 1, 0, 0.74, SEAT]] as const) train.invite(kind, size, turn, car, x, z, y);
    train.at = train.wrap(stops[0].s - 60);
    train.place();
  },
  reset() { call = null; },
  tick,
  acts: () => (trip ? [] : stops.map((q) => ({ key: `station_${q.st.id}`, at: platform(q.st), r: 2.6, img: 'train', text: 'Train', body: [1.8, 2] as [number, number], run: () => openStation(q) }))),
};

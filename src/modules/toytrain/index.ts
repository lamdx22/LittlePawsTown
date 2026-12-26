// The little train on Daisy Green: around the fountain, all day long, full of children. It never waits at a station;
// one hops on as it comes by, or rings the bell at its stop.
import * as THREE from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { currentMode, enterMode, flow, leaveMode } from '../../core/flow';
import { GREEN_RAIL } from '../../core/lines';
import { GREEN } from '../../core/map';
import type { GameModule } from '../../core/module';
import { me, setDown } from '../../core/player';
import { ride } from '../../core/rides';
import { Train } from '../../core/trains';
import type { Car } from '../../core/trains';
import { toast } from '../../core/ui';
import { snap } from '../../core/view';
import { setObstacles } from '../../core/path';
import { cull, scene } from '../../core/world';
import { mapMovers } from '../../town/slots';
import { count } from '../../town/stats';
import { vi } from './vi';

const CARS: Car[] = [
  { name: 'loco', back: 0, roof: '#4f9fd0', wall: '#fff0d0' },
  { name: 'toycar', back: 3.12, roof: '#e2604c', wall: '#fff0d0' },
  { name: 'toycar', back: 5.84, roof: '#f2b33f', wall: '#fff6e4' },
  { name: 'toycar', back: 8.56, roof: '#6fb35f', wall: '#fff0d0' },
];
const ROUND = 2.6, COMING = 4.6, RIDING = 3.2, BRAKE = 2.4;
const SEAT = 0.86;
/** The bench that is kept free: in the first car, in front. */
const MINE = { car: 1, z: 0.74 };
/** Where the bell hangs, and where the engine stands when the free bench is in front of it. */
const STOP = new THREE.Vector3(GREEN.x + 3.5, 0, GREEN.z - 1.9);
/** Kinds, sizes, clothes, and where they sit. */
const CHILDREN = [['bunny', 0.66, 0.15, 1, -0.36], ['frog', 0.66, 0.55, 2, 0.74], ['mouse', 0.66, 0.4, 2, -0.36], ['sheep', 0.66, 0.6, 3, 0.74], ['fox', 0.66, 0.3, 3, -0.36]] as const;

let train: Train, halt = 0;
let balloons: THREE.Object3D;
let state: 'round' | 'called' | 'aboard' = 'round';
let wait = 0, wave = 4;
const seat = new THREE.Vector3();

function hopOn(): void {
  state = 'aboard';
  wait = 0.7;
  sfx('whistle');
  count('toyrides');
  enterMode({
    id: 'toytrain', ride: true, zoom: 1.05,
    button: () => ({ img: 'toytrain', text: 'Hop off' }),
    press: leaveMode,
    focus: () => seat,
    end: () => {
      state = 'round';
      // onto the grass on the inside of the round
      const { position: p, rotation: r } = train.cars[MINE.car].g, side = r.y + Math.PI / 2;
      setDown(p.x + Math.sin(side) * 1.25, p.z + Math.cos(side) * 1.25);
      me.heading = me.g.rotation.y = side;
    },
  });
  me.sit(0);
}
function tick(dt: number): void {
  if ((wait -= dt) > 0) train.speed = 0;
  else {
    const d = state === 'called' ? train.ahead(halt) : 99;
    const step = train.drive(dt, state === 'aboard' ? RIDING : state === 'called' ? Math.min(COMING, Math.sqrt(2 * BRAKE * d) + 0.12) : ROUND, BRAKE, state === 'aboard');
    if (d <= Math.max(step, 0.03)) {
      train.at = halt;
      train.speed = 0;
      sfx('bell');
      // whoever rang is still there, or has thought of something else
      if (flow.playing && !currentMode() && Math.hypot(me.pos.x - STOP.x, me.pos.z - STOP.z) < 4) hopOn(); else { state = 'round'; wait = 1.5; }
    } else train.at = train.wrap(train.at + step);
  }
  train.show(dt, state === 'aboard');
  if (state === 'aboard') train.carry(MINE.car, 0, MINE.z, SEAT, seat);
  const t = flow.now;
  balloons.rotation.set(-0.1 - train.speed * 0.05 + Math.sin(t * 1.3) * 0.05, Math.sin(t * 0.4) * 0.3, Math.sin(t * 1.7) * 0.07);
  if ((wave -= dt) < 0) { wave = 3 + Math.random() * 3; if (train.near(9)) train.cheer(); }
}

export const toytrainModule: GameModule = {
  id: 'toytrain',
  words: { vi },
  places: { toytrain: { at: () => STOP, front: 0.4, arrow: 2.4 } },
  icons() { snap('toytrain', ride('loco', CARS[0], false).g, 0.6, 0.3); },
  init() {
    train = new Train('toytrain', GREEN_RAIL, CARS);
    mapMovers.add(() => train.onMap());
    for (const [kind, size, turn, car, z] of CHILDREN) train.invite(kind, size, turn, car, 0, z, SEAT);
    balloons = make('balloons');
    balloons.position.set(0, 1.3, -1.0);
    balloons.scale.setScalar(1.25);
    train.cars[3].g.add(balloons);
    const post = make('toystop');
    post.position.copy(STOP);
    // it looks at the track, which runs behind it
    post.rotation.y = Math.PI;
    scene.add(post);
    cull(post, STOP.x, STOP.z, 60);
    setObstacles('toystop', [-0.86, 0.86].map((o) => ({ x: STOP.x + o, z: STOP.z + 0.34, r: 0.12 })));
    halt = train.wrap(GREEN_RAIL.near(STOP.x, STOP.z).s + CARS[MINE.car].back * GREEN_RAIL.size);
    train.at = train.wrap(halt + 6);
    train.place();
  },
  reset() { state = 'round'; },
  tick,
  acts: () => {
    if (state === 'aboard') return [];
    // the car one stands next to, or the engine that waits because one stands in its way
    const away = (i: number): number => Math.hypot(train.cars[i].g.position.x - me.pos.x, train.cars[i].g.position.z - me.pos.z);
    const by = train.cars.map((_, i) => i).reduce((a, b) => (away(b) < away(a) ? b : a));
    return [
      { key: 'toycar', at: train.cars[by].g.position, r: by ? 1.9 : 2.8, img: 'toytrain', text: 'Hop on', body: [0.9, 0.7] as [number, number], run: hopOn },
      ...(state === 'called' ? [] : [{ key: 'toystop', at: STOP, r: 1.7, img: 'toytrain', text: 'Ring the bell', body: [1.9, 1.2] as [number, number], run: () => { state = 'called'; sfx('bell'); toast('The little train is coming!'); } }]),
    ];
  },
};

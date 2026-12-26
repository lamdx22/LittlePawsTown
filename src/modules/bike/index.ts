// The player's own bicycle: twice as fast as walking, and it comes when it is whistled for.
import * as THREE from 'three';
import { make, paint } from '../../core/assets';
import { sfx } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import { currentMode, flow } from '../../core/flow';
import { addTool } from '../../core/hud';
import { kerbside } from '../../core/lines';
import type { GameModule } from '../../core/module';
import { isBusy, me } from '../../core/player';
import { ride } from '../../core/rides';
import type { Ride } from '../../core/rides';
import { slice, touch } from '../../core/save';
import { snap } from '../../core/view';
import { HOME_LOT } from '../../core/map';
import { collide, floor, scene } from '../../core/world';
import { chapter } from '../../town/progress';
import { count, stat } from '../../town/stats';
import { vi } from './vi';

/** The chapter it comes with, from 0. */
const OPENS = 1;
const SADDLE = 0.75, FASTER = 1.9;
/** Inside the fence, right of the path. */
const HERE = { x: HOME_LOT.x + 1.35, z: HOME_LOT.front - 1.85, r: 0.12 };
const bike = slice('bike', () => ({ ...HERE, used: false }), { keep: true });
const DYE = { roof: '#4f9fb5' };
let it: Ride;
let g: THREE.Group;
/** Down while the bicycle is parked. */
let stand: THREE.Object3D;
let tool: HTMLElement;
let riding = false;

function off(): void {
  if (!riding) return;
  riding = false;
  me.stand();
  // beside the player, but never in the way of the vans
  const [x, z] = kerbside(me.pos.x + Math.cos(me.heading) * 0.55, me.pos.z - Math.sin(me.heading) * 0.55);
  Object.assign(bike, { x, z, r: me.heading });
  touch();
}
function on(): void {
  if (riding || currentMode() || isBusy()) return;
  riding = true;
  bike.used = true;
  me.sit(SADDLE, 'ride');
  sfx('ring');
  count('cycled');
}

export const bikeModule: GameModule = {
  id: 'bike',
  words: { vi },
  places: { bike: { at: () => new THREE.Vector3(bike.x, 0, bike.z), front: 0.5, arrow: 2 } },
  icons() { snap('bike', ride('bike', DYE, false).g, 1.15, 0.22); },
  init() {
    it = ride('bike', DYE);
    g = it.g;
    stand = make('bikestand', paint, true);
    g.add(stand);
    scene.add(g);
    tool = addTool('Bicycle', 'bike', () => (riding ? off() : on()));
    addBonus('walk', (v) => (riding ? v * FASTER : v));
  },
  reset() {
    riding = false;
    me.stand();
    // the town may have been rebuilt around it since it was parked
    const [x, z] = kerbside(bike.x, bike.z), p = new THREE.Vector3(x, 0, z);
    collide(p, 0.3);
    bike.x = p.x; bike.z = p.z;
  },
  tick(dt) {
    const has = chapter() >= OPENS;
    tool.hidden = !has;
    g.visible = has;
    tool.classList.toggle('new', has && !bike.used);
    tool.classList.toggle('on', riding);
    // hands are needed for work, and nobody cycles on a train
    if (riding && (isBusy() || currentMode() || !flow.playing)) off();
    stand.visible = !riding;
    if (riding) {
      it.roll(me.speed * dt);
      const h = me.g.rotation.y;
      g.position.set(me.pos.x + Math.sin(h) * 0.3, floor(me.pos.x, me.pos.z), me.pos.z + Math.cos(h) * 0.3);
      g.rotation.set(0, h, 0);
    } else {
      g.position.set(bike.x, floor(bike.x, bike.z), bike.z);
      g.rotation.set(0, bike.r, 0.13);
    }
  },
  acts: () => (chapter() < OPENS || riding ? [] : [{ key: 'bike', at: g.position, r: 1.2, img: 'bike', text: stat('cycled') ? 'Ride' : 'Ride the bicycle', low: true as const, run: on }]),
};

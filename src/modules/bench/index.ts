// Every bench and every chair before a café is for the player, too, and the benches at home and on the farm are for nobody else: sit down, come closer, and watch the town go by.
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { MY_SEATS, SEATS, beforeSeat } from '../../core/city';
import type { Seat } from '../../core/city';
import { enterMode, leaveMode } from '../../core/flow';
import type { GameModule } from '../../core/module';
import { me, setDown } from '../../core/player';
import { shot } from '../../core/view';
import { count } from '../../town/stats';
import { vi } from './vi';

function sit(s: Seat): void {
  s.taken = true;
  me.pos.x = s.x; me.pos.z = s.z;
  me.heading = s.heading;
  me.sit(s.y);
  sfx('tap');
  count('sat');
  enterMode({
    id: 'bench', ride: true, zoom: 0.72,
    press: leaveMode,
    button: () => ({ img: 'bench', text: 'Stand up' }),
    end() { s.taken = false; me.stand(); setDown(...beforeSeat(s)); },
  });
}
const AT = new Map<Seat, THREE.Vector3>();
export const benchModule: GameModule = {
  id: 'bench',
  words: { vi },
  icons() { shot('bench', ['bench'], 0.5, 0.4); },
  acts: () => [...SEATS, ...MY_SEATS].filter((s) => !s.taken && !s.yard && Math.abs(s.x - me.pos.x) < 1.3 && Math.abs(s.z - me.pos.z) < 1.3).map((s) => ({
    key: `seat_${s.x.toFixed(1)}_${s.z.toFixed(1)}`, at: AT.get(s) ?? AT.set(s, new THREE.Vector3(s.x, 0, s.z)).get(s)!, r: 1.25, img: 'bench', text: 'Sit down', low: true as const, run: () => sit(s),
  })),
};

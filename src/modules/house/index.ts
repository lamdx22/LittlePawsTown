// Building on to the player's house: a sun room, an upper floor, a round tower. The steps are in data.ts; the works module sells them.
import { addBonus } from '../../core/bonus';
import { homeAs } from '../../core/city';
import { SIZE } from '../../core/citymap';
import type { Site } from '../../core/farmland';
import { houseMat, make } from '../../core/assets';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { icons } from '../../core/ui';
import { shotNow } from '../../core/view';
import { DOORSTEP, HOME } from '../../core/world';
import { HOME_LOT } from '../../core/map';
import { filled } from '../../town/carpenter';
import { gauges } from '../../town/slots';
import { nextSpot, workLevel, works } from '../../town/works';
import { EXTENSIONS, FIRST } from './data';
import { vi } from './vi';

const [HW, HD] = SIZE[FIRST];
/** All of the house; and the ground on its left, where the sun room goes. */
const WHOLE: Site = { x: HOME.x, z: HOME.z, hw: HW, hd: HD, at: [DOORSTEP.x - 1.7, DOORSTEP.z + 0.25], top: 5 };
const LEFT: Site = { x: HOME.x - 3.25, z: HOME.z, hw: 0.95, hd: 1.35, at: [HOME.x - 3.2, HOME.z + 2.3], top: 3 };

const look = (n: number): string => (n ? EXTENSIONS[n - 1].model : FIRST);
export const houseModule: GameModule = {
  id: 'house',
  words: { vi },
  needs: ['works'],
  places: { house: { at: () => nextSpot('house'), front: 0.4, arrow: 3 } },
  init() {
    works.add({
      id: 'house', group: 'house', site: WHOLE,
      steps: EXTENSIONS.map((e, i) => (i ? e : { ...e, site: LEFT })),
      show(n) {
        setObstacles('house', [...(n > 0 ? filled(LEFT.x, LEFT.hw, LEFT.z - LEFT.hd, LEFT.z + LEFT.hd) : []), ...(n > 2 ? [{ x: HOME.x + 2.42, z: HOME.z - 1, r: 1 }] : [])]);
        return homeAs(look(n));
      },
      picture(n) {
        const id = `house${n}`;
        if (!icons[id]) shotNow(id, [look(n)], 0.45, 0.25, (p) => make(p, houseMat, false, { roof: HOME_LOT.roof, wall: HOME_LOT.wall }));
        return id;
      },
    });
    EXTENSIONS.forEach(({ perk }, i) => addBonus(perk.key, (v) => (workLevel('house') > i ? v * perk.by : v)));
    gauges.add({ stat: 'house', now: () => workLevel('house'), done: () => workLevel('house') >= EXTENSIONS.length });
  },
};

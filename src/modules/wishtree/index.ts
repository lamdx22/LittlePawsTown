// The wish tree by the garden: one can of water a day, a wish for it, and every few days it has grown.
import * as THREE from 'three';
import { make, treeMat } from '../../core/assets';
import { sfx } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import { flow } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import { HUB } from '../../core/hub';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { celebrate, me, walkTo, work } from '../../core/player';
import { slice, touch } from '../../core/save';
import { button, closePanel, coin, el, icon, openPanel, toast } from '../../core/ui';
import { shot } from '../../core/view';
import { scene } from '../../core/world';
import { addCoins } from '../../town/bag';
import { level } from '../../town/levels';
import { link, row, tick } from '../../town/cells';
import { stallNotes, todayParts } from '../../town/slots';
import { count } from '../../town/stats';
import { today } from '../../town/today';
import { DRAWS, DROPS, STAGES, STAGE_NAMES, WISHES } from './data';
import { vi } from './vi';
import './style.css';
import { phrase } from '../../core/words';

const tree = slice('wishtree', () => ({ /** the day it was watered last, and on how many days it was */ day: 0, days: 0 }), { keep: true });
const AT = new THREE.Vector3(HUB.wishtree.x, 0, HUB.wishtree.z);
const thirsty = (): boolean => tree.day !== today.day;
const stage = (days = tree.days): number => STAGES.filter((n) => n <= days).length - 1;
const more = (n: number): string => phrase`${n - tree.days} more ${n - tree.days === 1 ? 'day' : 'days'}`;

const spot = new THREE.Group();
let shown = -1;
let pop = 0;
function draw(): void {
  if (shown === stage()) return;
  if (shown >= 0) pop = 1;
  shown = stage();
  spot.clear();
  spot.add(make(`wish${shown}`, treeMat));
  setObstacles('wishtree', [{ x: AT.x, z: AT.z, r: 0.78 }]);
}

function openWish(got = 0): void {
  const s = stage(), next = STAGES[s + 1];
  openPanel('The wish tree', (b) => b.append(
    ...(thirsty() ? [] : [el('p', { class: 'end tale' }, `“${WISHES[(tree.days + today.day) % WISHES.length]}”`)]),
    ...(got ? [el('p', { class: 'aside-note' }, 'Something falls out of the leaves: ', coin(), ` ${got}`)] : []),
    el('div', { class: 'stages' }, ...STAGES.map((n, i) => el('div', { class: i <= s ? 'on' : '' }, icon(`wish${i}`), el('small', {}, i <= s ? STAGE_NAMES[i] : phrase`${n} days`))))),
  {
    img: `wish${s}`, tone: 'var(--pink)',
    sub: thirsty() ? 'It is thirsty. One can of water a day is all it asks for.' : next ? phrase`${more(next)} until it grows` : 'People come from far away to see it',
    foot: () => [button(thirsty() ? 'Keep playing' : 'See you tomorrow', closePanel, 'main')],
  });
}
function water(): void {
  if (!thirsty()) return;
  const before = stage(), coins = DROPS[stage(tree.days + 1)];
  tree.day = today.day;
  tree.days++;
  addCoins(coins);
  count('wished');
  touch();
  draw();
  const grew = stage() > before;
  burst(AT, ['#ff9fc0', '#ffd9e6', '#ffffff', '#ffe07a'], grew ? 60 : 26, { y: 1.2 + stage() * 0.5, up: 2.2, out: 1.8, size: 0.06, life: 2, g: 3, flat: true, spread: 0.5 });
  sfx(grew ? 'win' : 'heart');
  if (grew) { celebrate(); burst(AT, CONFETTI, 40, { y: 1.5, up: 5, out: 2.4, size: 0.08, life: 1.8, g: 7, flat: true }); toast(phrase`The wish tree has grown: ${STAGE_NAMES[stage()].toLowerCase()}`); }
  setTimeout(() => { if (flow.playing && me.pos.distanceTo(AT) < 4) openWish(coins); }, grew ? 1300 : 700);
}

export const wishtreeModule: GameModule = {
  id: 'wishtree',
  words: { vi },
  places: { wish: { at: () => AT, front: 1.3, arrow: 3.2 } },
  icons() { STAGES.forEach((_, i) => shot(`wish${i}`, [`wish${i}`], 0.4, 0.2)); },
  init() {
    spot.position.copy(AT);
    scene.add(spot);
    addBonus('customers', (v) => v * (1 + DRAWS * stage()));
    stallNotes.add(() => (stage() ? phrase`The wish tree brings ${Math.round(DRAWS * stage() * 100)}% more customers.` : null));
    todayParts.add({
      waiting: thirsty,
      draw: () => (thirsty()
        ? link(`wish${stage()}`, 'Water the wish tree', STAGES[stage() + 1] ? phrase`${more(STAGES[stage() + 1])} until it grows` : 'Full of lights, for everybody to see', () => { closePanel(); walkTo(AT.x, AT.z + 1.3); })
        : row(`wish${stage()}`, 'Wish tree watered', STAGES[stage() + 1] ? phrase`${more(STAGES[stage() + 1])} until it grows` : 'Full of lights, for everybody to see', tick())),
    }, 10);
  },
  reset() { shown = -1; draw(); pop = 0; },
  tick(dt) {
    if (pop <= 0) return;
    pop = Math.max(0, pop - dt * 1.4);
    const k = 1 + Math.sin(pop * 12) * pop * 0.16;
    spot.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
  },
  acts: () => [{
    key: 'wish', at: AT, r: 1.9, img: thirsty() ? (level('can') ? 'can2' : 'can') : `wish${stage()}`, text: thirsty() ? 'Water the tree' : 'Wish tree', body: [0.8 + stage() * 0.5, 0.7],
    run: () => { if (!thirsty()) { openWish(); return; } me.face(AT.x, AT.z); work('water', level('can') ? 'can2' : 'can', 0.8, water); },
  }],
};

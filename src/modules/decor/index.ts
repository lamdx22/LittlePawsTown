// Decorating the town: buy something, walk to the spot, put it down; pick it up again and get the money back.
import * as THREE from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import { enterMode, leaveMode } from '../../core/flow';
import { burst } from '../../core/fx';
import { addTool, quick } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { me } from '../../core/player';
import { slice } from '../../core/save';
import { closePanel, coin, el, fly, icon, openPanel, price, toast } from '../../core/ui';
import { shot } from '../../core/view';
import { HOME, floor, isFree, scene } from '../../core/world';
import { addCoins, bag, pay } from '../../town/bag';
import { stallNotes } from '../../town/slots';
import { count } from '../../town/stats';
import { CHARM, DECOR, MAX_DECOR } from './data';
import { phrase } from '../../core/words';
import { vi } from './vi';


interface Placed { k: string; x: number; z: number; r: number }
const decor = slice('decor', () => ({ placed: [] as Placed[] }));
const WALL = new THREE.Vector3(HOME.x + 2.05, 0, HOME.z + 2.75);
const charm = (): number => Math.min(CHARM.most, decor.placed.length * CHARM.each);

const meshes = new THREE.Group();
function draw(): void {
  meshes.clear();
  for (const d of decor.placed) {
    const m = make(d.k);
    m.position.set(d.x, floor(d.x, d.z), d.z);
    m.rotation.y = d.r;
    meshes.add(m);
  }
  // a fence is long and thin: three small circles instead of one
  setObstacles('decor', decor.placed.flatMap((d) => (d.k === 'fence'
    ? [-0.75, 0, 0.75].map((s) => ({ x: d.x + Math.cos(d.r) * s, z: d.z - Math.sin(d.r) * s, r: 0.2 }))
    : [{ x: d.x, z: d.z, r: DECOR[d.k].r * 0.8 }])));
}
function pickUp(d: Placed): void {
  decor.placed.splice(decor.placed.indexOf(d), 1);
  const back = DECOR[d.k].price;
  addCoins(back);
  count('placed', -1);
  draw();
  sfx('pop');
  fly(`+${back}`, me.pos, coin());
}
const fits = (k: string, x: number, z: number): boolean => {
  const { r } = DECOR[k];
  return isFree(x, z, r) && !decor.placed.some((q) => Math.hypot(q.x - x, q.z - z) < (q.k === 'fence' && k === 'fence' ? 0.9 : (DECOR[q.k].r + r) * 0.85));
};

const okMat = new THREE.MeshLambertMaterial({ color: '#b8f08a', transparent: true, opacity: 0.75 });
const noMat = new THREE.MeshLambertMaterial({ color: '#ff8a7a', transparent: true, opacity: 0.65 });
/** Carry it in front of the player until it is put down, as often as there is money. */
function carry(k: string): void {
  const { price: cost, r } = DECOR[k], ghost = make(k, okMat, false);
  let ok = false;
  const follow = (): void => {
    const d = 1.1 + r;
    ghost.position.set(Math.round((me.pos.x + Math.sin(me.heading) * d) * 2) / 2, 0, Math.round((me.pos.z + Math.cos(me.heading) * d) * 2) / 2);
    ghost.position.y = floor(ghost.position.x, ghost.position.z) + 0.25;
    ok = fits(k, ghost.position.x, ghost.position.z);
    ghost.traverse((o) => { if (o instanceof THREE.Mesh) o.material = ok ? okMat : noMat; });
  };
  const turn = (): void => { ghost.rotation.y = (ghost.rotation.y + Math.PI / 4) % (Math.PI * 2); sfx('tap'); };
  const buttons = (): HTMLElement => el('div', { class: 'row' }, quick('btn plain', 'Done', leaveMode, 'Done'), quick('btn plain', 'Turn', turn, 'Turn'));
  scene.add(ghost);
  enterMode({
    id: 'decor',
    button: () => ({ img: k, text: phrase`Place, ${cost}`, off: !ok, extra: { sig: '', draw: buttons } }),
    focus: () => ghost.position,
    tick: follow,
    press() {
      follow();
      if (!ok) { sfx('bad'); toast('Something is in the way there'); return; }
      if (!pay(cost)) { leaveMode(); return; }
      decor.placed.push({ k, x: ghost.position.x, z: ghost.position.z, r: ghost.rotation.y });
      count('placed');
      burst(ghost.position, ['#e9dcc0', '#cdb98f'], 12, { out: 1.8, up: 1.2 });
      sfx('dig');
      draw();
      if (bag.coins < cost) leaveMode();
    },
    end: () => { scene.remove(ghost); },
  });
  follow();
  toast('Walk to choose the spot');
}

function openDecor(): void {
  openPanel('Decorate the town', (b) => {
    const full = decor.placed.length >= MAX_DECOR;
    b.append(
      el('div', { class: 'grid' }, ...Object.entries(DECOR).map(([k, d]) => el('button', { class: 'cell', style: bag.coins < d.price ? 'opacity:.5' : '', disabled: bag.coins < d.price || full, onclick: () => { closePanel(); carry(k); } },
        icon(k), el('span', {}, d.name), el('small', {}, price(d.price))))),
      el('p', { class: 'aside-note' }, 'Stand next to something you placed to pick it up again. You get its price back.'));
  }, { img: 'planter', tone: 'var(--leaf)', spend: true, sub: phrase`Pretty streets bring more customers. ${decor.placed.length} of ${MAX_DECOR} placed.` });
}

export const decorModule: GameModule = {
  id: 'decor',
  words: { vi },
  places: { home: { at: () => WALL, front: 0 } },
  icons() { for (const k of Object.keys(DECOR)) shot(k, [k], 0.5, 0.35); },
  init() {
    scene.add(meshes);
    addTool('Decorate', 'planter', openDecor);
    addBonus('customers', (v) => v * (1 + charm()));
    stallNotes.add(() => (decor.placed.length ? phrase`Your decorations bring ${Math.round(charm() * 100)}% more customers.` : null));
  },
  reset() {
    // the town was rebuilt since: what stands inside a wall or in a garden bed now goes back, and so does its price
    setObstacles('decor', []);
    const lost = decor.placed.filter((d) => !isFree(d.x, d.z, DECOR[d.k].r * 0.6));
    if (lost.length) {
      decor.placed = decor.placed.filter((d) => !lost.includes(d));
      addCoins(lost.reduce((sum, d) => sum + DECOR[d.k].price, 0));
      count('placed', -lost.length);
    }
    draw();
  },
  acts: () => [
    { key: 'home', at: WALL, r: 1.1, img: 'planter', text: 'Decorate', run: openDecor },
    ...decor.placed.map((d, i) => ({ key: `decor${i}`, at: new THREE.Vector3(d.x, 0, d.z), r: 0.75 + DECOR[d.k].r, img: d.k, text: 'Pick up', low: true as const, run: () => pickUp(d) })),
  ],
};

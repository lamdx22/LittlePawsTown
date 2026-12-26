// The beds on the player's farm: plant, water, wait, harvest.
import * as THREE from 'three';
import type { Act } from '../../core/acts';
import { cropMat, make, paint, treeMat, wetMat } from '../../core/assets';
import { sfx } from '../../core/audio';
import { bonus } from '../../core/bonus';
import { matOf } from '../../core/city';
import { bedAt } from '../../core/farmland';
import { flow } from '../../core/flow';
import { burst } from '../../core/fx';
import { quick, redrawActs } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { me, work } from '../../core/player';
import { slice, touch } from '../../core/save';
import { el, fly, icon, icons, toast } from '../../core/ui';
import { shot } from '../../core/view';
import { scene } from '../../core/world';
import { PITCH, solid } from '../../core/yards';
import { give, has, take, worth } from '../../town/bag';
import { label, seedOf } from '../../town/items';
import { level } from '../../town/levels';
import { chapter } from '../../town/progress';
import { gardens, makes, means, storeGoods, upgrades } from '../../town/slots';
import { count } from '../../town/stats';
import { BEDS, BED_COSTS, CROPS, CROP_IDS, LAYOUT, NOOK } from './data';
import type { CropId } from './data';
import { vi } from './vi';
import './style.css';
import { phrase } from '../../core/words';

/** `t`: seconds grown since it was watered. */
interface Bed { crop: CropId; wet: boolean; t: number }
const farm = slice('farm', () => ({ beds: [] as (Bed | null)[], seed: 'carrot' as CropId }));

const bedCount = (): number => BEDS[level('beds')];
const speed = (): number => bonus('growth', 1);
const spot = (i: number): THREE.Vector3 => { const { x, z } = bedAt(LAYOUT[i][0], LAYOUT[i][1]); return new THREE.Vector3(x, 0, z); };
const grown = (b: Bed | null | undefined): number => (b?.wet ? Math.min(1, b.t / CROPS[b.crop].grow) : 0);

// ───────── what stands in the beds ─────────
interface Plot { soil: THREE.Group; crop: THREE.Group | null; sig: string; pop: number }
const plots: Plot[] = [];
function drawBed(i: number, dt: number): void {
  const b = farm.beds[i], g = grown(b);
  let p = plots[i];
  if (!p) {
    p = plots[i] = { soil: make('bed'), crop: null, sig: '-', pop: 0 };
    p.soil.position.copy(spot(i));
    scene.add(p.soil);
  }
  const sig = !b ? '' : !b.wet ? 'seed' : g < 0.35 ? 'sprout' : `${b.crop}${g < 1 ? 1 : 2}`;
  if (sig !== p.sig) {
    p.sig = sig;
    if (p.crop) scene.remove(p.crop);
    p.crop = sig ? make(`crop_${sig}`, cropMat) : null;
    if (p.crop) { p.crop.position.copy(p.soil.position); scene.add(p.crop); }
    p.pop = 1;
  }
  (p.soil.children[0] as THREE.Mesh).material = b?.wet && g < 1 ? wetMat : paint;
  if (!p.crop) return;
  p.pop = Math.max(0, p.pop - dt * 2.6);
  const k = 1 + Math.sin(p.pop * 9) * p.pop * 0.22 + (g >= 1 ? Math.sin(flow.now * 3 + i) * 0.025 : 0);
  p.crop.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
}
/** Where nobody has dug yet there are tall flowers and hay, and wild ones grow in between; all of it makes room for the beds. */
const rests: THREE.Object3D[] = [], wild: THREE.Object3D[] = [];
let drawn = -1;
function drawNook(beds: number): void {
  if (drawn === beds) return;
  drawn = beds;
  const n = level('beds'), there = NOOK.filter((p) => n >= (p.from ?? 0) && n < p.until);
  NOOK.forEach((p, i) => {
    if (!rests[i]) {
      const o = rests[i] = make(p.name, matOf(p), true, p.dye ? { roof: p.dye, wall: p.wall } : undefined);
      o.position.set(p.x, 0, p.z);
      o.rotation.y = p.r;
      o.scale.setScalar(p.s);
      scene.add(o);
    }
    rests[i].visible = there.includes(p);
  });
  setObstacles('farm', there.flatMap(solid));
  LAYOUT.forEach((_, i) => {
    if (!wild[i]) {
      const o = wild[i] = make(`wild${(i * 2) % 3}`, treeMat);
      o.position.copy(spot(i));
      o.rotation.y = i * 2.4;
      scene.add(o);
    }
    wild[i].visible = i >= beds && !there.some((p) => Math.hypot(p.x - spot(i).x, p.z - spot(i).z) < 0.62);
  });
}
function dropBed(p: Plot): void { scene.remove(p.soil); if (p.crop) scene.remove(p.crop); }

// ───────── working them ─────────
const ownSeeds = (): CropId[] => CROP_IDS.filter((c) => has(seedOf(c)));
/** The chosen seed while there is some, otherwise any other. */
const nextSeed = (): CropId | undefined => (has(seedOf(farm.seed)) ? farm.seed : ownSeeds()[0]);

function plant(i: number, crop: CropId): void {
  if (farm.beds[i] || !take(seedOf(crop))) return;
  farm.beds[i] = { crop, wet: false, t: 0 };
  farm.seed = crop;
  touch();
  count('planted');
  burst(spot(i), ['#7d5238', '#94693f'], 9);
  burst(spot(i), ['#f3dfa6'], 5, { y: 0.7, up: 0.5, out: 0.6, size: 0.035 });
  sfx('dig');
}
function water(i: number): void {
  const at = spot(i);
  for (let k = 0; k < bedCount(); k++) {
    const b = farm.beds[k];
    // the copper can reaches the beds around it too
    if (!b || b.wet || (k !== i && (!level('can') || spot(k).distanceTo(at) > PITCH * 1.5))) continue;
    soak(k, b, k !== i);
  }
  sfx('water');
}
function soak(i: number, b: Bed, rain: boolean): void {
  b.wet = true;
  count('watered');
  burst(spot(i), ['#8fd6ef', '#d8f3ff'], rain ? 12 : 6, { y: rain ? 0.9 : 0.3, up: rain ? 0.6 : 1.4, out: 0.9, size: 0.04, spread: 0.35 });
  touch();
}
/** With a water tower the beds are watered by themselves, a moment after somebody planted: how long each has been thirsty. */
const thirst: number[] = [];
const SOON = 1.6;
function sprinkle(i: number, b: Bed | null | undefined, dt: number): void {
  thirst[i] = b && !b.wet && bonus('sprinkle', 0) > 0 ? (thirst[i] ?? 0) + dt : 0;
  if (thirst[i] < SOON) return;
  soak(i, b!, true);
  if (spot(i).distanceTo(me.pos) < 9) sfx('water');
}
/** What falls from the rose while the can is tipped. */
function pour(): void {
  if (me.pose !== 'water' || me.t < 0.2 || me.t > 0.56) return;
  const at = me.toolPoint(0, -0.05, 0.47);
  if (at) burst(at, ['#8fd6ef', '#d8f3ff', '#ffffff'], 4, { y: 0, up: 0.5, out: 0.85, size: 0.04, spread: 0.07, life: 0.6 });
}
function harvest(i: number, b: Bed): void {
  if (farm.beds[i] !== b) return;
  const [lo, hi] = CROPS[b.crop].yield, n = lo + Math.floor(Math.random() * (hi - lo + 1)), at = spot(i);
  farm.beds[i] = null;
  give(b.crop, n);
  count('harvest', n);
  count(`harvest_${b.crop}`, n);
  fly(`+${n}`, at, b.crop);
  burst(at, ['#86b444', '#4f8a35', '#7d5238'], 12);
  sfx('pop');
}

/** Somebody has been busy here: these beds are awake already. It does not count as the player's own work, which is still to be learned. */
function sow(crop: CropId, beds: number): void {
  for (let i = 0; i < bedCount() && beds > 0; i++) {
    if (farm.beds[i]) continue;
    farm.beds[i] = { crop, wet: true, t: CROPS[crop].grow * 0.2 };
    beds--;
  }
  touch();
}
/** Where a paw is needed: a ripe bed, a dry one, an empty one there are seeds for. The nearest of its kind, so that nobody who stands there is led away. */
function nextBed(): number {
  const need = (b: Bed | null | undefined): number => (!b ? (nextSeed() ? 2 : 3) : !b.wet ? 1 : grown(b) >= 1 ? 0 : 3);
  const all = Array.from({ length: bedCount() }, (_, i) => ({ i, n: need(farm.beds[i]), d: spot(i).distanceToSquared(me.pos) }));
  return all.sort((a, b) => a.n - b.n || a.d - b.d)[0].i;
}

/** Little packets over the action button, to choose what to plant. */
function seedRow(own: CropId[], chosen: CropId): HTMLElement {
  return el('div', { class: 'row seeds' }, ...own.map((c) => quick(`seed${c === chosen ? ' sel' : ''}`, label(seedOf(c)),
    () => { farm.seed = c; touch(); sfx('tap'); }, icon(seedOf(c)), el('span', { class: 'n' }, `${has(seedOf(c))}`))));
}

function bedAct(i: number): Act {
  const b = farm.beds[i], at = spot(i);
  const act = { key: `bed${i}`, at, r: 1.05, tile: true } as const;
  const doing = (pose: 'dig' | 'water', tool: string, seconds: number, done: () => void) => (): void => {
    if (Math.hypot(at.x - me.pos.x, at.z - me.pos.z) > 0.2) me.face(at.x, at.z);
    work(pose, tool, seconds, done);
  };
  if (!b) {
    const c = nextSeed(), own = ownSeeds();
    if (!c) return { ...act, img: 'seed_carrot', text: 'No seeds left', off: true, run: () => toast('Bruno sells seeds at the store with the red roof') };
    return {
      ...act, img: seedOf(c), text: 'Plant', run: doing('dig', 'trowel', 0.4, () => plant(i, c)),
      extra: own.length > 1 ? { sig: c + own.map((q) => q + has(seedOf(q))).join(), draw: () => seedRow(own, c) } : undefined,
    };
  }
  if (!b.wet) return { ...act, img: level('can') ? 'can2' : 'can', text: 'Water', run: doing('water', level('can') ? 'can2' : 'can', 0.62, () => water(i)) };
  if (grown(b) < 1) return { ...act, img: b.crop, text: phrase`Growing, ${Math.ceil((CROPS[b.crop].grow - b.t) / speed())}s`, off: true, run: () => {} };
  return { ...act, img: b.crop, text: 'Harvest', run: doing('dig', '', 0.34, () => harvest(i, b)) };
}

/** Seed packets: the crop printed on paper. */
function drawPacket(c: CropId): void {
  const id = seedOf(c), img = new Image();
  img.src = icons[id] = icons[c];
  void img.decode().then(() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 160;
    const x = cv.getContext('2d')!;
    x.translate(80, 80); x.rotate(-0.08); x.translate(-80, -80);
    x.fillStyle = '#9a6238'; x.beginPath(); x.roundRect(27, 9, 106, 142, 10); x.fill();
    x.fillStyle = '#fff3d6'; x.beginPath(); x.roundRect(32, 14, 96, 132, 7); x.fill();
    x.fillStyle = '#5c8a3a'; x.fillRect(32, 30, 96, 13); x.fillRect(32, 126, 96, 8);
    x.drawImage(img, 36, 44, 88, 80);
    icons[id] = cv.toDataURL('image/png');
    redrawActs();
  });
}

export const farmModule: GameModule = {
  id: 'farm',
  words: { vi },
  // beside the bed, not on it
  places: { farm: { at: () => spot(nextBed()).add(new THREE.Vector3(PITCH / 2, 0, 0)), front: 0 } },
  icons() {
    CROP_IDS.forEach(drawPacket);
    shot('up_beds', ['bed'], 0.5, 0.7);
    shot('can', ['can'], 1.2, 0.35);
    shot('can2', ['can2'], 0.9, 0.45);
    icons.up_can = icons.can2;
  },
  init() {
    makes.add(CROP_IDS);
    gardens.add((crop, beds) => { const c = CROP_IDS.find((q) => q === crop); if (c) sow(c, beds); });
    means.add(() => farm.beds.some(Boolean) || ownSeeds().length > 0);
    storeGoods.add(() => CROP_IDS.filter((c) => CROPS[c].from <= chapter()).map((c) => {
      const { seed, grow, yield: [lo, hi] } = CROPS[c];
      return { id: seedOf(c), cost: seed, text: phrase`Ripe in ${grow}s, ${lo}–${hi} per bed, sells for ${worth(c)}` };
    }));
    upgrades.add({ id: 'beds', name: 'More beds', text: BEDS.slice(1).map((n) => phrase`${n} beds`), cost: BED_COSTS, bought: (n) => toast(phrase`Your farm has ${BEDS[n]} beds now`) }, 0);
    upgrades.add({ id: 'can', name: 'Copper watering can', text: ['Waters the neighbouring beds too'], cost: [140] }, 20);
  },
  // what was watered kept growing while the player was away
  away(seconds) { for (const b of farm.beds) if (b?.wet) b.t += seconds; },
  tick(dt) {
    pour();
    const n = bedCount();
    for (let i = 0; i < n; i++) {
      const b = farm.beds[i];
      sprinkle(i, b, dt);
      if (b?.wet && grown(b) < 1) { b.t += dt * speed(); touch(); }
      drawBed(i, dt);
    }
    // starting a chapter over can take beds away again
    plots.splice(n).forEach(dropBed);
    drawNook(n);
  },
  acts: () => Array.from({ length: bedCount() }, (_, i) => bedAct(i)),
};

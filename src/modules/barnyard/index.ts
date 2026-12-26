// The farm around the beds: hens, bees, apple trees and cows that give something all by themselves, a tower that waters,
// a glasshouse and a mill. What it costs and gives is in data.ts, who walks about there in animals.ts, where it stands in core/farmland.ts.
import * as THREE from 'three';
import { houseMat, make, model, paint } from '../../core/assets';
import { sfx } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import { PETALS, pieceOf } from '../../core/city';
import { HIVES, ORCHARD, PADDOCK, PADDOCK_FENCE, SITES, STANDINS, YARD } from '../../core/farmland';
import type { SiteId } from '../../core/farmland';
import { flow } from '../../core/flow';
import { burst } from '../../core/fx';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { me, work } from '../../core/player';
import { slice, touch } from '../../core/save';
import { el, fly, icon, icons, tag, untag } from '../../core/ui';
import type { Tag } from '../../core/ui';
import { shotNow } from '../../core/view';
import { HAZE, cull, moving, scene, uncull } from '../../core/world';
import { names, phrase } from '../../core/words';
import { solid } from '../../core/yards';
import type { Piece } from '../../core/yards';
import { give } from '../../town/bag';
import { filled } from '../../town/carpenter';
import { ITEMS } from '../../town/items';
import type { ItemId } from '../../town/items';
import { gauges, makes, mapHouses } from '../../town/slots';
import { count } from '../../town/stats';
import { nextSpot, workLevel, works } from '../../town/works';
import type { Ground } from '../../town/works';
import { Bees, Chick, Cow, Hen } from './animals';
import { BARNS, NAMES, HENS } from './data';
import { vi } from './vi';

const IDS = Object.keys(BARNS) as SiteId[];
/** How much of what each of them gives is waiting, with the part that is still on its way. */
const barnyard = slice('barnyard', () => ({ stock: {} as Partial<Record<SiteId, number>> }));

const has = (id: SiteId): boolean => workLevel(id) > 0;
const GIVERS = IDS.filter((id) => BARNS[id].gives);
/** Its present rhythm: seconds for one, and how many keep. */
const rate = (id: SiteId): { item: ItemId; every: number; keeps: number } => { const { item, every, keeps } = BARNS[id].gives!, n = workLevel(id) - 1; return { item, every: every[n], keeps: keeps[n] }; };
const ready = (id: SiteId): number => (has(id) ? Math.floor(barnyard.stock[id] ?? 0) : 0);
function grow(seconds: number): void {
  for (const id of GIVERS) if (has(id)) {
    const { every, keeps } = rate(id), was = barnyard.stock[id] ?? 0;
    if (was < keeps) { barnyard.stock[id] = Math.min(keeps, was + seconds / every); touch(); }
  }
}
const place = (id: SiteId): THREE.Vector3 => new THREE.Vector3(SITES[id].at[0], 0, SITES[id].at[1]);
function gather(id: SiteId): void {
  const n = ready(id), { item } = rate(id), at = place(id);
  if (!n) return;
  barnyard.stock[id]! -= n;
  give(item, n);
  count('gathered', n);
  count(`gathered_${item}`, n);
  fly(`+${n}`, at, item);
  burst(at, ['#fff4dc', '#ffd566', '#86b444'], 12, { y: 0.7 });
  sfx('pop');
}

// ───────────────────────── what stands there ─────────────────────────
/** Buildings one cannot walk through; the rest is in the way as `solid` says. */
const BUILT: Partial<Record<SiteId, Piece>> = {
  coop: { name: 'coop', x: SITES.coop.x, z: SITES.coop.z, r: 0, s: 1 },
  tower: { name: 'watertower', x: SITES.tower.x, z: SITES.tower.z, r: 0, s: 1 },
  barn: { name: 'barn', x: SITES.barn.x, z: SITES.barn.z, r: 0, s: 1 },
  greenhouse: { name: 'greenhouse', x: SITES.greenhouse.x, z: SITES.greenhouse.z, r: 0, s: 0.93 },
};
/** What else comes with it, after `n` steps. */
const AROUND: Partial<Record<SiteId, (n: number) => Piece[]>> = {
  coop: (n) => [{ name: 'haystack', x: 52.4, z: 70.4, r: 0.4, s: 0.7 }, ...(n > 1 ? [{ name: 'crate2', x: 56.2, z: 70.6, r: 0.3, s: 0.9 }] : [])],
  hives: (n) => [...HIVES.slice(0, n + 1).map(([x, z, r]) => ({ name: 'beehive', x, z, r, s: 0.95 })), { name: 'hydrangea', x: 48.4, z: 86.5, r: 0.3, s: 0.85, dye: '#c39cf0' }],
  orchard: (n) => [...ORCHARD.slice(0, n ? undefined : 1).map(([x, z, s]) => ({ name: 'appletree', x, z, r: x, s })), ...(n ? [{ name: 'crate2', x: 63.6, z: 87.4, r: 0.4, s: 1 }, { name: 'crate2', x: 61.4, z: 87.9, r: -0.3, s: 0.9 }] : [])],
  tower: () => [[56.8, 74.5], [56.8, 77.7], [70.1, 74.5], [70.1, 77.7]].map(([x, z]) => ({ name: 'sprinkler', x, z, r: x, s: 1 })),
  barn: (n) => [...PADDOCK_FENCE, { name: 'trough', x: 42.8, z: 74.2, r: 0.1, s: 1 }, { name: 'haybale', x: 36.9, z: 73.2, r: 0.5, s: 0.9 }, { name: 'trough', x: 35.4, z: 80, r: 0, s: 1 }, ...(n > 1 ? [{ name: 'haybale', x: 35.4, z: 72.6, r: 1.5, s: 0.8 }] : [])],
};
let sails: THREE.Object3D | null = null;
const stand = new Map<SiteId, THREE.Group>();
function show(id: SiteId, n: number, ground: Ground): THREE.Object3D {
  const { x, z, hw, hd } = SITES[id], was = stand.get(id), g = new THREE.Group();
  if (was) { scene.remove(was); uncull(was); }
  g.position.set(x, 0, z);
  const things = [...(n || id === 'orchard' ? AROUND[id]?.(n) ?? [] : []), ...(!n && ground === 'wild' ? STANDINS[id] : [])], house = n ? BUILT[id] : undefined;
  things.forEach((q, i) => { g.add(pieceOf({ ...q, x: q.x - x, z: q.z - z }, PETALS[i % PETALS.length])); });
  if (house) { const o = make(house.name, houseMat); o.scale.setScalar(house.s); g.add(o); }
  if (id === 'windmill') {
    sails = null;
    if (n) { sails = make('windmill_blades'); sails.position.copy(model('windmill_blades').pivot); g.add(make('windmill_body', houseMat), sails); }
  }
  if (!n && ground === 'lot') { const o = make('lot', paint); o.scale.set(hw / 2.3, 0.8, hd / 1.9); g.add(o); }
  scene.add(g);
  cull(g, x, z, HAZE);
  stand.set(id, g);
  setObstacles(`barnyard_${id}`, [...things.flatMap(solid), ...(house || (n && id === 'windmill') ? filled(x, hw, z - hd, z + hd) : [])]);
  return g;
}
const picture = (id: SiteId, n: number): string => { const name = `farm_${id}${n}`; if (!icons[name]) shotNow(name, BARNS[id].look[n - 1], 0.55, 0.3); return name; };

// ───────────────────────── who lives there ─────────────────────────
let hens: Hen[] = [], chicks: Chick[] = [], cows: Cow[] = [], bees: Bees | null = null, lives = '';
/** Whoever belongs to what stands now. */
function settle(): void {
  const now = `${workLevel('coop')} ${workLevel('barn')} ${workLevel('hives')}`;
  if (now === lives) return;
  lives = now;
  for (const b of [...hens, ...chicks, ...cows]) b.leave();
  bees?.leave();
  hens = Array.from({ length: HENS.many[workLevel('coop')] }, (_, i) => new Hen(HENS.feathers[i]));
  chicks = workLevel('coop') > 1 ? Array.from({ length: HENS.chicks }, (_, i) => new Chick(hens[4], i)) : [];
  cows = Array.from({ length: workLevel('barn') }, (_, i) => new Cow(i ? 0.9 : 1));
  bees = has('hives') ? new Bees(workLevel('hives') + 1) : null;
  if (!cows.length) moving.delete('cows');
  // their pictures, for the button
  if (hens.length) picture('coop', 2);
  if (cows.length) picture('barn', 2);
}

const bubbles = new Map<SiteId, Tag>();
/** Seconds until somebody is glad to be stroked again. */
const shy = new Map<string, number>();
function stroke(key: string, at: THREE.Vector3, sound: 'cluck' | 'moo'): void {
  me.face(at.x, at.z);
  me.strike('talk');
  sfx(sound);
  if (shy.has(key)) return;
  shy.set(key, 20);
  count('stroked');
  burst(at, ['#ff8fb0', '#ffc2d4'], 7, { y: 0.9, up: 1.6, out: 0.5, size: 0.07, life: 1 });
}
const MIDDLE = new THREE.Vector3((PADDOCK.x0 + SITES.windmill.x) / 2, 0, YARD.z1);

export const barnyardModule: GameModule = {
  id: 'barnyard',
  words: { vi },
  needs: ['works'],
  places: {
    /** where the next building can stand */
    site: { at: () => nextSpot('farm'), front: 0.4, arrow: 2.6 },
    /** where most is waiting */
    produce: { at: () => place([...GIVERS].filter(has).sort((a, b) => ready(b) / rate(b).keeps - ready(a) / rate(a).keeps)[0] ?? 'coop'), front: 0.3 },
  },
  init() {
    names(NAMES);
    for (const id of IDS) {
      const { steps, gives, perk } = BARNS[id];
      works.add({
        id, group: 'farm', steps, site: SITES[id],
        show: (n, ground) => show(id, n, ground),
        picture: (n) => picture(id, n),
        news: gives && (() => (has(id) ? phrase`${ITEMS[gives.item].name}: ${ready(id)} of ${rate(id).keeps} waiting` : null)),
      });
      if (perk) addBonus(perk.key, (v, about) => (has(id) && (!perk.about || perk.about.includes(about as ItemId)) ? (v || 1) * perk.by : v));
    }
    makes.add((item) => GIVERS.some((id) => BARNS[id].gives!.item === item && has(id)));
    gauges.add({ stat: 'farm_buildings', now: () => IDS.filter(has).length, done: () => IDS.every(has) });
    mapHouses.add(() => (['coop', 'barn', 'greenhouse', 'windmill', 'tower'] as const).filter(has).map((id) => ({ m: id, x: SITES[id].x, z: SITES[id].z, size: [SITES[id].hw, SITES[id].hd], roof: { coop: '#5fa8a0', barn: '#c9503f', greenhouse: '#bfe6e2', windmill: '#e0a34c', tower: '#7f9cb5' }[id] })));
  },
  // hens do not stop laying when nobody looks
  away: grow,
  reset() { lives = ''; settle(); },
  tick(dt) {
    grow(dt);
    settle();
    for (const [k, t] of shy) if (t > dt) shy.set(k, t - dt); else shy.delete(k);
    const near = me.pos.distanceTo(MIDDLE) < 60;
    for (const b of [...hens, ...chicks, ...cows]) { b.g.visible = near; if (near) b.tick(dt); }
    if (near) bees?.tick(flow.now);
    if (cows.length) moving.set('cows', near ? cows.map((c) => ({ x: c.g.position.x, z: c.g.position.z, r: 0.55 })) : []);
    if (sails) sails.rotation.z -= dt * 0.55;
    for (const id of GIVERS) {
      const due = near && has(id) && ready(id) * 2 >= rate(id).keeps, b = bubbles.get(id);
      if (due && !b) bubbles.set(id, tag(el('div', { class: 'bubble due' }, icon(rate(id).item)), new THREE.Vector3(SITES[id].x, SITES[id].top, SITES[id].z)));
      else if (!due && b) { untag(b); bubbles.delete(id); }
    }
  },
  acts: () => [
    ...GIVERS.filter(has).map((id) => {
      const n = ready(id), { item, every } = rate(id), at = place(id), one = { key: `barn_${id}`, at, r: id === 'orchard' ? 1.9 : 1.6, img: item, body: [1.8, 1.4] as [number, number] };
      return n
        ? { ...one, text: phrase`Collect ${n}`, run: () => { me.face(SITES[id].x, SITES[id].z); work('dig', '', 0.34, () => gather(id)); } }
        : { ...one, text: phrase`${ITEMS[item].name} in ${Math.ceil((1 - (barnyard.stock[id] ?? 0)) * every)}s`, off: true, run: () => {} };
    }),
    ...hens.map((h, i) => ({ key: `hen${i}`, at: h.g.position, r: 0.9, img: 'farm_coop2', text: 'Stroke the hen', low: true as const, run: () => stroke(`hen${i}`, h.g.position, 'cluck') })),
    ...cows.map((c, i) => ({ key: `cow${i}`, at: c.g.position, r: 1.7, img: 'farm_barn2', text: phrase`Stroke ${NAMES[i]}`, body: [1.2, 1] as [number, number], run: () => stroke(`cow${i}`, c.g.position, 'moo') })),
  ],
};

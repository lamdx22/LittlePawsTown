// Hot-air balloons: the quick way from one end of the city to the other, with a view.
import * as THREE from 'three';
import { make, paint } from '../../core/assets';
import { sfx } from '../../core/audio';
import { BALLOONS, DISTRICTS } from '../../core/citymap';
import { enterMode, flow, leaveMode } from '../../core/flow';
import { burst } from '../../core/fx';
import type { GameModule } from '../../core/module';
import { me, setDown } from '../../core/player';
import { closePanel, coin, el, openPanel } from '../../core/ui';
import { shot } from '../../core/view';
import { deck, floor, put, scene, wall } from '../../core/world';
import { bag, pay } from '../../town/bag';
import { link, roof } from '../../town/cells';
import { mapPins } from '../../town/slots';
import { count } from '../../town/stats';
import { phrase } from '../../core/words';
import { vi } from './vi';

const FARE = 5, BASKET = 0.42, COLOURS = ['#e2604c', '#4f9fb5', '#f2b54a', '#e87f9a', '#e0763c', '#6aa862'];
const docks = BALLOONS.map((b, i) => ({ ...b, about: Object.values(DISTRICTS).find((d) => d.name === b.name)?.about ?? 'Home, the garden and the stall', y: 0, dye: { roof: COLOURS[i % COLOURS.length] }, g: null as unknown as THREE.Group }));
type Dock = (typeof docks)[number];
let flight: { from: Dock; to: Dock; t: number; time: number } | null = null;
const smooth = (t: number): number => t * t * (3 - 2 * t);

const sway = (d: Dock, i: number): void => {
  d.g.position.set(d.x, d.y + 0.1 + Math.sin(flow.now * 0.9 + i) * 0.05, d.z);
  d.g.rotation.set(Math.sin(flow.now * 0.6 + i) * 0.02, 0, Math.cos(flow.now * 0.5 + i) * 0.02);
};
function land(): void {
  if (!flight) return;
  const { to } = flight;
  flight = null;
  setDown(to.x + 0.3, to.z + 1.75);
  for (const d of docks) d.g.visible = true;
}
function fly(from: Dock, to: Dock): void {
  if (!pay(FARE)) return;
  closePanel();
  flight = { from, to, t: 0, time: 5 + Math.hypot(to.x - from.x, to.z - from.z) / 16 };
  to.g.visible = false;
  count('flights');
  sfx('gift');
  me.heading = me.g.rotation.y = 0.2;
  enterMode({
    id: 'balloon', ride: true, zoom: 1.65,
    button: () => ({ img: 'balloon', text: phrase`To ${to.name}`, off: true }),
    press() { /* nobody gets off up there */ },
    focus: () => from.g.position,
    end: land,
  });
}
function openDock(from: Dock): void {
  openPanel('Where to?', (b) => {
    b.append(el('div', { class: 'list' }, ...docks.filter((d) => d !== from).map((d) => { const e = link(roof(d.dye.roof!), d.name, d.about, () => fly(from, d)); e.toggleAttribute('disabled', bag.coins < FARE); return e; })));
  }, { img: 'balloon', tone: 'var(--gold)', spend: true, sub: () => el('span', {}, 'Up, across the roofs, and down again for ', coin(), ` ${FARE}`) });
}

export const balloonModule: GameModule = {
  id: 'balloon',
  words: { vi },
  places: { balloon: { at: () => new THREE.Vector3(docks[0].x, 0, docks[0].z), front: 1.6, arrow: 6.4 } },
  icons() { shot('balloon', ['balloon'], 0.4, 0.1, (p) => make(p, paint, false, docks[0].dye)); },
  init() {
    mapPins.add(() => docks.map((d) => ({ x: d.x, z: d.z + 1.7, img: 'balloon', name: phrase`Balloon, ${d.name}` })));
    for (const d of docks) {
      d.y = floor(d.x, d.z);
      put('balloondeck', d.x, d.z, 0, 1, paint, d.y);
      deck({ x: d.x, z: d.z, r: 1.3, h: d.y + 0.16 });
      wall(d.x, d.z, 0.55);
      d.g = make('balloon', paint, true, d.dye);
      scene.add(d.g);
    }
  },
  tick(dt) {
    docks.forEach((d, i) => { if (flight?.from !== d) sway(d, i); d.g.visible = flight?.to !== d && Math.hypot(d.x - me.pos.x, d.z - me.pos.z) < 100; });
    if (!flight) return;
    const { from, to, time } = flight, was = flight.t / time;
    flight.t += dt;
    const f = Math.min(1, flight.t / time), way = smooth(Math.min(1, Math.max(0, (f - 0.12) / 0.76))), up = smooth(Math.min(1, f / 0.3)) * smooth(Math.min(1, (1 - f) / 0.3));
    from.g.position.set(from.x + (to.x - from.x) * way, from.y + (to.y - from.y) * way + 0.1 + up * 9.5 + Math.sin(flow.now) * 0.1, from.z + (to.z - from.z) * way);
    from.g.rotation.set(0, 0, Math.sin(flow.now * 0.8) * 0.04);
    me.pos.copy(from.g.position);
    me.pos.y += BASKET;
    if (Math.floor(was * 9) !== Math.floor(f * 9) && f < 0.6) { sfx('water'); burst(from.g.position.clone().setY(from.g.position.y + 2), ['#ffd75c', '#ff9a3c'], 8, { up: 2, out: 0.2, size: 0.07, life: 0.5, g: -1, y: 0 }); }
    if (f >= 1) leaveMode();
  },
  acts: () => (flight ? [] : docks.map((d, i) => ({ key: `balloon${i}`, at: new THREE.Vector3(d.x, d.y, d.z), r: 2.1, img: 'balloon', text: 'Balloon', body: [5, 1.5] as [number, number], run: () => openDock(d) }))),
};

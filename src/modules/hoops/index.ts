// Ribbon runs: a board with a watch in three districts. Press it, and hoops of flowers stand along the way; one runs through them all.
// The watch only counts up. There is no time to beat but one's own.
import * as THREE from 'three';
import { make, paintOf } from '../../core/assets';
import { sfx } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import { between } from '../../core/clock';
import { enterMode, flow, leaveMode } from '../../core/flow';
import { CONFETTI, burst } from '../../core/fx';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { celebrate, me } from '../../core/player';
import { slice, touch } from '../../core/save';
import { coin, el, fly, toast } from '../../core/ui';
import { shot } from '../../core/view';
import { phrase } from '../../core/words';
import { put, scene } from '../../core/world';
import { addCoins } from '../../town/bag';
import { happenings, mapPins } from '../../town/slots';
import { count } from '../../town/stats';
import { AGAIN, BETTER, COURSES, FASTER, FIRST, LOST } from './data';
import type { Course } from './data';
import { vi } from './vi';

const HOURS: [number, number] = [6, 20];
const best = slice('runs', (): Record<string, number> => ({}), { keep: true });
const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

let running = false;
/** The flowers of the hoop that comes next are golden. */
const NEXT = { roof: '#ffbf2e', bold: true as const }, LATER = { roof: '#ffc4d6' };
/** They look along the way, but never quite edge-on to us. */
const facing = (dx: number, dz: number): number => Math.atan2(dx, dz + (dz < 0 ? -0.75 : 0.75) * Math.abs(dx));
function run(c: Course): void {
  const list = c.hoops.map(([x, z], i) => {
    const [ax, az] = c.hoops[i - 1] ?? c.post, [bx, bz] = c.hoops[i + 1] ?? [2 * x - ax, 2 * z - az], o = make('flowerhoop', undefined, true, LATER);
    o.position.set(x, 0, z);
    o.rotation.y = facing(bx - ax, bz - az);
    o.scale.setScalar(0.01);
    scene.add(o);
    return { o, x, z, size: 0, gone: false };
  });
  const watch = el('b'), tally = el('span'), board = el('div', { class: 'tally' }, tally, watch);
  let at = 0, t = 0, idle = 0, shown = '';
  const draw = (): void => { const now = `${at}|${clock(t)}`; if (now === shown) return; shown = now; watch.textContent = clock(t); tally.textContent = phrase`${at} of ${list.length}`; };
  const finish = (): void => {
    const was = best[c.id], better = was === undefined || t < was;
    const prize = was === undefined ? FIRST : better ? BETTER : AGAIN;
    if (better) { best[c.id] = Math.round(t * 10) / 10; touch(); }
    leaveMode();
    addCoins(prize);
    count('runs');
    celebrate();
    sfx(better ? 'win' : 'good');
    burst(me.pos, CONFETTI, 46, { y: 1.4, up: 3.6, out: 2.4, size: 0.07, life: 1.6, g: 6, flat: true });
    fly(`+${prize}`, me.pos, coin());
    toast(was !== undefined && better ? phrase`A new best: ${clock(t)}!` : phrase`Done in ${clock(t)}!`, 3200);
  };
  draw();
  running = true;
  sfx('bell');
  enterMode({
    id: 'run', zoom: 1.12,
    press: leaveMode,
    button: () => ({ img: 'runpost', text: 'Stop', extra: { sig: c.id, draw: () => board } }),
    tick(dt) {
      // the watch waits for the first step
      if (me.speed > 0 || t > 0) t += dt;
      idle += dt;
      draw();
      list.forEach((h, i) => {
        // only the next few are there; the one that is next moves a little
        const want = h.gone ? 0 : i < at + 3 ? 1 + (i === at ? 0.06 + Math.sin(flow.now * 6) * 0.05 : 0) : 0;
        h.size += (want - h.size) * Math.min(1, dt * 9);
        h.o.visible = h.size > 0.02;
        h.o.scale.setScalar(h.size);
        (h.o.children[0] as THREE.Mesh).geometry = paintOf('flowerhoop', i === at ? NEXT : LATER)!;
      });
      const h = list[at], d = Math.hypot(h.x - me.pos.x, h.z - me.pos.z);
      if (d < 1.05) {
        h.gone = true;
        idle = 0;
        sfx('pop');
        burst(new THREE.Vector3(h.x, 0, h.z), ['#ffd05a', '#fff6e0', '#ffb3cc'], 18, { y: 1.1, up: 2, out: 1.8, size: 0.06, life: 0.9, g: 4, flat: true });
        if (++at === list.length) finish();
      } else if (d > 17 || idle > LOST) { leaveMode(); toast('The ribbon waits for another time'); }
    },
    end() { running = false; for (const q of list) q.o.removeFromParent(); },
  });
}

const POSTS = COURSES.map((c) => ({ c, at: new THREE.Vector3(c.post[0], 0, c.post[1]) })), open = (): boolean => between(...HOURS);
const nearest = (): THREE.Vector3 => [...POSTS].sort((p, q) => p.at.distanceTo(me.pos) - q.at.distanceTo(me.pos))[0].at;
export const hoopsModule: GameModule = {
  id: 'hoops',
  words: { vi },
  places: { hoops: { at: nearest, front: 1, arrow: 2.3 } },
  icons() { shot('runpost', ['runpost'], 0.3, 0.15); shot('flowerhoop', ['flowerhoop'], 0.5, 0.2, (p) => make(p, undefined, false, LATER)); },
  init() {
    for (const { post: [x, z, r] } of COURSES) put('runpost', x, z, r);
    setObstacles('hoops', COURSES.map(({ post: [x, z] }) => ({ x, z, r: 0.2 })));
    addBonus('walk', (v) => (running ? v * FASTER : v));
    happenings.add({ name: 'Ribbon run', text: 'Through every hoop of flowers. The nearest course starts on the farm', img: 'flowerhoop', hours: HOURS, at: 'hoops' }, 5);
    mapPins.add(() => COURSES.map(({ name, post: [x, z] }) => ({ x, z, img: 'runpost', name })));
  },
  acts: () => (open() ? POSTS.map(({ c, at }) => ({ key: `run_${c.id}`, at, r: 1.35, img: 'flowerhoop', text: 'Run', body: [1.7, 0.5] as [number, number], run: () => run(c), extra: best[c.id] === undefined ? undefined : { sig: `${best[c.id]}`, draw: () => el('div', { class: 'tally' }, phrase`Best: ${clock(best[c.id])}`) } })) : []),
};

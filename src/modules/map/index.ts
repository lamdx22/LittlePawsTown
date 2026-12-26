// The map of the valley: a little one in the corner, and a large one with every name on it, where a tap walks there.
import { Actor } from '../../core/actors';
import { sfx } from '../../core/audio';
import { PLACES } from '../../core/map';
import type { GameModule } from '../../core/module';
import { me, walkTo } from '../../core/player';
import { closePanel, el, icon, icons, openPanel } from '../../core/ui';
import { aerial, fromMap, skyline, toMap } from '../../core/view';
import { mapPins } from '../../town/slots';
import { addMini, drawMini } from './mini';
import { vi } from './vi';
import './style.css';

/** A folded map with a river and a pin. */
const FOLDED = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M6 16l17-6v42L6 58z" fill="#a9d56c"/><path d="M23 10l18 6v42l-18-6z" fill="#c9e58e"/><path d="M41 16l17-6v42l-17 6z" fill="#a9d56c"/><path d="M6 40c10-9 13 1 17-5s9 5 18 1 9-13 17-12v10c-8-1-9 8-17 11s-13-5-18-1-8-2-17 6z" fill="#5fc0cf"/><path d="M6 16l17-6 18 6 17-6v42l-17 6-18-6-17 6z" fill="none" stroke="#fffdf4" stroke-width="3" stroke-linejoin="round"/><path d="M44 7a9.500 9.500 0 019.500 9.500C53.500 24 44 34 44 34s-9.500-10-9.500-17.500A9.500 9.500 0 0144 7z" fill="#d9534a"/><circle cx="44" cy="16.500" r="3.800" fill="#fffdf4"/></svg>';
const LEGEND: Record<string, string> = { train: 'Station', balloon: 'Balloon' };
let picture = '';
let drawn = -1;
const spot = (x: number, z: number): string => { const [u, v] = toMap(x, z); return `left:${(u * 100).toFixed(1)}%;top:${(v * 100).toFixed(1)}%`; };

function openMap(): void {
  // taken when it is asked for, and again after something was built: it draws the whole valley at once
  if (drawn !== skyline.v) picture = aerial(1100, [...Actor.all].map((a) => a.g));
  drawn = skyline.v;
  const pins = mapPins.all().flatMap((f) => f());
  const go = (x: number, z: number): void => { sfx('tap'); closePanel(); walkTo(x, z); };
  openPanel('Around the town', (b) => {
    const sheet = el('div', { class: 'atlas' },
      el('div', { class: 'map', onclick: (e: MouseEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); go(...fromMap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)); } },
        el('img', { src: picture, alt: '', draggable: 'false' }),
        ...pins.map((p) => el('button', { class: `pin ${p.img}`, style: spot(p.x, p.z), 'aria-label': p.name, title: p.name, onclick: (e: Event) => { e.stopPropagation(); go(p.x, p.z); } }, icon(p.img))),
        ...PLACES.map((p) => el('button', { style: spot(...p.pin), onclick: (e: Event) => { e.stopPropagation(); go(...p.to); } }, p.name)),
        el('i', { style: spot(me.pos.x, me.pos.z), title: 'You are here' })));
    b.append(sheet,
      el('div', { class: 'legend' }, el('span', {}, el('i', {}), 'You'), ...[...new Map(pins.map((p) => [p.img, p])).values()].map((p) => el('span', {}, icon(p.img), LEGEND[p.img] ?? p.name))));
    // the map may be larger than the page: begin where the player is
    requestAnimationFrame(() => { const [u, v] = toMap(me.pos.x, me.pos.z); sheet.scrollLeft = u * sheet.scrollWidth - sheet.clientWidth / 2; b.scrollTop = v * sheet.clientHeight - b.clientHeight / 2; });
  }, { wide: true, tone: 'var(--blue)', sub: 'Touch any spot to walk there' });
}

export const mapModule: GameModule = {
  id: 'map',
  words: { vi },
  icons() { icons.map = `data:image/svg+xml,${encodeURIComponent(FOLDED)}`; },
  init() { addMini(openMap); },
  tick: drawMini,
};

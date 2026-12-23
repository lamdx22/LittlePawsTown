// The map of the valley: where everything is, where you are, and a tap to walk there.
import { sfx } from '../../core/audio';
import { addTool } from '../../core/hud';
import { PLACES } from '../../core/map';
import type { GameModule } from '../../core/module';
import { me, walkTo } from '../../core/player';
import { closePanel, el, openPanel } from '../../core/ui';
import { aerial, fromMap, toMap } from '../../core/view';
import { folk } from '../../town/folk';
import './style.css';

const FOLDED = 'M8.600 3.300L3.500 5.200A1 1 0 002.800 6.100v13a1 1 0 001.350.94L8.600 18.400l6.800 2.300 5.100-1.900a1 1 0 00.7-.9v-13a1 1 0 00-1.350-.94L15.400 5.600zm.9 2.500l5 1.700v10.700l-5-1.700z';
let picture = '';
const spot = (x: number, z: number): string => { const [u, v] = toMap(x, z); return `left:${(u * 100).toFixed(1)}%;top:${(v * 100).toFixed(1)}%`; };

function openMap(): void {
  // taken the first time it is asked for: it draws the whole valley at once
  picture ||= aerial(1100, [me.g, ...folk.map((f) => f.a.g)]);
  const go = (x: number, z: number): void => { sfx('tap'); closePanel(); walkTo(x, z); };
  openPanel('Around the town', (b) => {
    b.append(
      el('div', { class: 'map', onclick: (e: MouseEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); go(...fromMap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)); } },
        el('img', { src: picture, alt: '', draggable: 'false' }),
        ...PLACES.map((p) => el('button', { style: spot(...p.pin), onclick: (e: Event) => { e.stopPropagation(); go(...p.to); } }, p.name)),
        el('i', { style: spot(me.pos.x, me.pos.z), title: 'You are here' })),
      el('p', {}, el('small', {}, 'Tap a place, or any spot, to walk there.')));
  }, { wide: true });
}

export const mapModule: GameModule = {
  id: 'map',
  init() { addTool('Map', FOLDED, openMap); },
};

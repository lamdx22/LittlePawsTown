// The purse in the corner and the basket behind its button.
import { addTool, corner } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { coin, el, openPanel } from '../../core/ui';
import { bag, has } from '../../town/bag';
import { cell } from '../../town/cells';
import { ITEM_IDS, seedOf } from '../../town/items';

const BASKET = 'M7 9l3.2-5.6a1 1 0 011.7 1L9.300 9h5.400l-2.600-4.600a1 1 0 011.700-1L17 9h4a1 1 0 011 1.200l-1.900 8.600A2.500 2.500 0 0117.700 21H6.300a2.500 2.500 0 01-2.400-2.200L2 10.200A1 1 0 013 9zm1 3v5h1.800v-5zm3.100 0v5h1.800v-5zm3.100 0v5H16v-5z';
const purse = el('div', { class: 'purse' });
let shown = NaN;

function openBag(): void {
  openPanel('Your basket', (b) => {
    const things = [...ITEM_IDS, ...ITEM_IDS.map(seedOf)].filter((i) => has(i));
    if (!things.length) b.append(el('p', {}, 'Empty for now. Plant something, or see what bites at the pond.'));
    b.append(el('div', { class: 'grid' }, ...things.map((i) => cell(i, has(i)))));
  });
}

export const bagModule: GameModule = {
  id: 'bag',
  init() {
    corner.append(purse);
    addTool('Basket', BASKET, openBag);
  },
  tick() {
    if (shown === bag.coins) return;
    shown = bag.coins;
    purse.replaceChildren(coin(), `${shown}`);
  },
};

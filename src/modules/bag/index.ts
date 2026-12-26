// What the player has: the purse in the corner, and the basket one opens by touching it.
import { corner, openFromHud } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { coin, el, icon, openPanel } from '../../core/ui';
import { shot } from '../../core/view';
import { bag, has } from '../../town/bag';
import { cell } from '../../town/cells';
import { ITEM_IDS, seedOf } from '../../town/items';
import { vi } from './vi';

const sum = el('b');
const purse = el('button', { class: 'purse', 'aria-label': 'Basket', onclick: () => openFromHud(openBag) }, coin(), sum);
let shown = NaN;

function openBag(): void {
  openPanel('Your basket', (b) => {
    const things = [...ITEM_IDS, ...ITEM_IDS.map(seedOf)].filter((i) => has(i));
    for (const [name, list] of [['Goods', things.filter((i) => !i.startsWith('seed_'))], ['Seeds', things.filter((i) => i.startsWith('seed_'))]] as const) if (list.length) b.append(el('h3', {}, name), el('div', { class: 'grid' }, ...list.map((i) => cell(i, has(i)))));
  }, { img: 'basket', tone: '#e0954a', sub: () => ([...ITEM_IDS, ...ITEM_IDS.map(seedOf)].some((i) => has(i)) ? '' : 'Empty for now. Plant something, or see what bites at the pond.') });
}

export const bagModule: GameModule = {
  id: 'bag',
  words: { vi },
  icons() { shot('basket', ['crate0'], 0.5, 0.5); },
  init() {
    purse.append(icon('basket'));
    corner.prepend(purse);
  },
  tick() {
    if (shown === bag.coins) return;
    shown = bag.coins;
    sum.textContent = `${shown}`;
    sum.classList.remove('more');
    void sum.offsetWidth;
    sum.classList.add('more');
  },
};

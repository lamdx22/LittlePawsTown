// The "Upgrades" tab of the store. Each upgrade is described by the module it improves; the boots are nobody's, so they are here.
import { sfx } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import type { GameModule } from '../../core/module';
import { button, el, price } from '../../core/ui';
import { shot } from '../../core/view';
import { bag, pay } from '../../town/bag';
import { row, tick } from '../../town/cells';
import { level, raise } from '../../town/levels';
import { gauges, storeTabs, upgrades } from '../../town/slots';
import { count } from '../../town/stats';
import { vi } from './vi';

export const upgradesModule: GameModule = {
  id: 'upgrades',
  words: { vi },
  needs: ['store'],
  icons() { shot('up_boots', ['cat_legL', 'cat_legR'], 0.7, 0.35); },
  init() {
    upgrades.add({ id: 'boots', name: 'Soft boots', text: ['Walk 15% faster', 'Walk 30% faster'], cost: [80, 200] }, 30);
    addBonus('walk', (v) => v * (1 + 0.15 * level('boots')));
    // nothing left to buy counts as bought
    gauges.add({ stat: 'upgrades', done: () => upgrades.all().every((u) => level(u.id) >= u.cost.length) });
    storeTabs.add({
      id: 'upgrades',
      name: 'Upgrades',
      draw(b, redraw) {
        b.append(el('div', { class: 'list' }, ...upgrades.all().map((u) => {
          const n = level(u.id), cost = u.cost[n];
          if (!cost) return row(`up_${u.id}`, u.name, 'All yours', tick());
          return row(`up_${u.id}`, u.name, u.text[n], button(price(cost), () => {
            if (!pay(cost)) return;
            count('upgrades');
            sfx('good');
            const now = raise(u.id);
            u.bought?.(now);
            redraw();
          }, '', bag.coins < cost));
        })));
      },
    }, 10);
  },
};

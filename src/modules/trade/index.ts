// The player's trade: one thing they are better at than anybody else in town.
import { sfx } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import type { BonusKey } from '../../core/bonus';
import type { GameModule } from '../../core/module';
import { slice, touch } from '../../core/save';
import { button, el, price } from '../../core/ui';
import { bag, pay } from '../../town/bag';
import { row } from '../../town/cells';
import { ITEMS } from '../../town/items';
import type { ItemId } from '../../town/items';
import { chapter } from '../../town/progress';
import { gauges, storeTabs } from '../../town/slots';

/** The first chapter (0-based) with trades, and what changing costs. */
const OPENS = 3;
const SWITCH = 100;

interface Trade { name: string; text: string; icon: ItemId; changes: Partial<Record<BonusKey, (value: number, about: string) => number>> }
/** A new trade is one entry here. */
const TABLE = {
  farmer: { name: 'Farmer', text: 'Crops grow a third faster', icon: 'carrot', changes: { growth: (v) => v * 1.34 } },
  baker: { name: 'Baker', text: 'One extra portion from every pot', icon: 'cake', changes: { portions: (v) => v + 1 } },
  angler: {
    name: 'Angler', text: 'Fish bite sooner and sell for 40% more', icon: 'trout',
    changes: { biteWait: (v) => v * 0.6, reelEase: (v) => v * 1.25, price: (v, item) => (ITEMS[item as ItemId].kind === 'fish' ? v * 1.4 : v) },
  },
} satisfies Record<string, Trade>;
type TradeId = keyof typeof TABLE;
const TRADES: Record<TradeId, Trade> = TABLE;
const IDS = Object.keys(TRADES) as TradeId[];

const trade = slice('trade', () => ({ career: '' as TradeId | '' }));

export const tradeModule: GameModule = {
  id: 'trade',
  needs: ['store'],
  init() {
    for (const id of IDS) for (const [key, change] of Object.entries(TRADES[id].changes)) addBonus(key as BonusKey, (v, about) => (trade.career === id ? change(v, about) : v));
    gauges.add({ stat: 'career', now: () => (trade.career ? 1 : 0) });
    storeTabs.add({
      id: 'trade',
      name: 'Trade',
      shown: () => chapter() >= OPENS,
      first: () => !trade.career,
      draw(b, redraw) {
        const cost = trade.career ? SWITCH : 0;
        b.append(
          el('p', {}, trade.career ? `Changing your trade costs ${SWITCH} coins.` : 'Pick what you want to be known for. You can still do everything else.'),
          el('div', { class: 'list' }, ...IDS.map((id) => {
            const t = TRADES[id];
            return row(t.icon, t.name, t.text, trade.career === id ? el('b', {}, 'You') : button(cost ? price(cost) : 'Choose', () => {
              if (cost && !pay(cost)) return;
              trade.career = id;
              touch();
              sfx('win');
              redraw();
            }, '', bag.coins < cost));
          })));
      },
    }, 20);
  },
};

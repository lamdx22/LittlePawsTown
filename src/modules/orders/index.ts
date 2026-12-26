// What the neighbours ask for: a bubble over the head, a better price than at the stall, and a friend for it.
import { sfx } from '../../core/audio';
import { place } from '../../core/module';
import type { GameModule } from '../../core/module';
import { slice, touch } from '../../core/save';
import { button, el, icon, price } from '../../core/ui';
import { earn, has, take, worth } from '../../town/bag';
import { folk, showBubble } from '../../town/folk';
import { befriend, hearts } from '../../town/friends';
import { ITEMS, ITEM_IDS } from '../../town/items';
import type { ItemId } from '../../town/items';
import { NPCS } from '../../town/people';
import type { NpcId } from '../../town/people';
import { chapter } from '../../town/progress';
import { canMake, errands } from '../../town/slots';
import { count } from '../../town/stats';
import { phrase } from '../../core/words';
import { vi } from './vi';

interface Order { item: ItemId; n: number; pay: number }
const orders = slice('orders', (): Partial<Record<NpcId, Order>> => ({}));
/** How many wait at once, by chapter. */
const wanted = (): number => (chapter() < 1 ? 0 : chapter() < 5 ? 2 : 3);
const isReady = (o: Order | undefined): o is Order => !!o && has(o.item) >= o.n;
const pick = <T>(list: T[]): T => list[(Math.random() * list.length) | 0];

let next = 0;
function newOrder(): void {
  const free = folk.filter((f) => !orders[f.id]);
  const known = ITEM_IDS.filter((i) => !ITEMS[i].noSale && !ITEMS[i].rare && ITEMS[i].from <= chapter() && canMake(i));
  if (!free.length || !known.length) return;
  const { id } = pick(free);
  const liked = known.filter((i) => NPCS[id].likes.includes(i));
  const item = pick(liked.length && Math.random() < 0.55 ? liked : known);
  const n = ITEMS[item].price > 30 ? 1 : 1 + ((Math.random() * 3) | 0);
  orders[id] = { item, n, pay: Math.ceil(worth(item) * n * 1.5) + 4 + hearts(id) * 3 };
  touch();
}
function deliver(id: NpcId): boolean {
  const o = orders[id];
  if (!o || !take(o.item, o.n)) return false;
  delete orders[id];
  earn(o.pay);
  count('delivered');
  befriend(id, 3);
  sfx('coin');
  return true;
}

export const ordersModule: GameModule = {
  id: 'orders',
  words: { vi },
  // whoever can be served now stands first there
  places: { order: { at: () => place('town')!.at() } },
  needs: ['neighbours'],
  init() {
    errands.add({
      open: (id) => !!orders[id],
      ready: (id) => { const o = orders[id]; return isReady(o) ? o.item : null; },
      draw(id, say, redraw) {
        const o = orders[id];
        if (!o) return null;
        const ok = isReady(o);
        const done = (): void => { if (deliver(id)) say('Just what I was hoping for. Thank you!'); redraw(); };
        return el('div', { class: 'item' }, icon(o.item), el('div', {}, el('b', {}, phrase`${o.n} × ${ITEMS[o.item].name}`), el('small', {}, phrase`You have ${has(o.item)}`)), button(price(o.pay), done, ok ? 'main' : '', !ok));
      },
    });
  },
  reset() { next = 0; },
  tick(dt) {
    if ((next -= dt) <= 0) {
      const open = Object.keys(orders).length;
      if (open < wanted()) newOrder();
      next = open + 1 < wanted() ? 0.5 : 9;
    }
    for (const f of folk) {
      const o = orders[f.id];
      showBubble(f, o ? `${o.item}${o.n}${isReady(o)}` : '', () => el('div', { class: `bubble${isReady(o) ? ' ready' : ''}` }, icon(o!.item), o!.n > 1 && el('span', { class: 'n' }, `${o!.n}`)));
    }
  },
};

// Bruno's store. What it sells, and its other tabs, come from the modules that need them sold.
import { sfx } from '../../core/audio';
import type { GameModule } from '../../core/module';
import { button, coin, el, openPanel, price, toast } from '../../core/ui';
import { bag, give, goods, has, pay } from '../../town/bag';
import { row } from '../../town/cells';
import { beside, personOf, talkKey } from '../../town/folk';
import { label } from '../../town/items';
import { means, storeGoods, storeTabs } from '../../town/slots';
import type { Good, StoreTab } from '../../town/slots';
import { count } from '../../town/stats';
import { phrase } from '../../core/words';
import { vi } from './vi';

const onSale = (): Good[] => storeGoods.all().flatMap((f) => f());

const goodsTab: StoreTab = {
  id: 'goods',
  name: 'Goods',
  draw(b, redraw) {
    const buy = (g: Good, n: number): HTMLElement => button(el('span', {}, n > 1 ? phrase`${n} for ` : '', coin(), ` ${g.cost * n}`),
      () => { if (pay(g.cost * n)) { give(g.id, n); count('bought', n); sfx('coin'); redraw(); } }, n > 1 ? 'plain' : '', bag.coins < g.cost * n);
    b.append(el('div', { class: 'list' }, ...onSale().map((g) => row(g.id, phrase`${label(g.id)}${has(g.id) ? ` (${has(g.id)})` : ''}`, g.text, buy(g, 1), buy(g, 5)))));
  },
};

function openStore(): void {
  // nobody gets stuck: Bruno helps out
  if (bag.coins < Math.min(...onSale().map((g) => g.cost)) && !goods().length && !means.all().some((f) => f())) {
    give('seed_carrot', 3);
    toast('Bruno slips you three carrot seeds. "Pay me in carrots."');
  }
  const tabs = [goodsTab, ...storeTabs.all().filter((t) => t.shown?.() ?? true)];
  let tab = tabs.find((t) => t.first?.()) ?? goodsTab;
  openPanel('Bruno\'s store', (b, redraw) => {
    if (tabs.length > 1) b.append(el('div', { class: 'tabs' }, ...tabs.map((t) => el('button', { class: t === tab ? 'sel' : '', onclick: () => { tab = t; sfx('tap'); redraw(); } }, t.name))));
    tab.draw(b, redraw);
  }, { img: 'face_bear', tone: 'var(--gold)', spend: true });
}

const bruno = personOf.bind(null, 'bear');
export const storeModule: GameModule = {
  id: 'store',
  words: { vi },
  places: { shop: { at: () => bruno().a.pos } },
  // the other button is for Bruno himself, or for a neighbour who stands nearer
  acts: () => [{ key: 'shop', at: bruno().a.pos, r: 2.1, img: 'seed_carrot', text: 'Store', pair: talkKey((beside() ?? bruno()).id), body: [1.5, 0.62], run: openStore }],
};

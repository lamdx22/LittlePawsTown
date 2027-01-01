// Bruno's store, and the stand he keeps at the player's farm: the same goods, and a tin for the coins. What is sold, and the other tabs, come from the modules that need them sold.
import { Vector3 } from 'three';
import { sfx } from '../../core/audio';
import { MARKET } from '../../core/farmland';
import type { GameModule } from '../../core/module';
import { me } from '../../core/player';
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

const bruno = personOf.bind(null, 'bear');
const STAND = new Vector3(MARKET.seeds.x, 0, MARKET.seeds.z + 0.45);
/** Where the player would buy now: at the stand on the farm when that is nearer. */
const atStand = (): boolean => me.pos.distanceTo(STAND) < me.pos.distanceTo(bruno().a.pos);

function openStore(): void {
  // nobody gets stuck: Bruno helps out
  if (bag.coins < Math.min(...onSale().map((g) => g.cost)) && !goods().length && !means.all().some((f) => f())) {
    give('seed_carrot', 3);
    toast(atStand() ? 'Three carrot seeds and a note from Bruno: "Pay me in carrots."' : 'Bruno slips you three carrot seeds. "Pay me in carrots."');
  }
  const tabs = [goodsTab, ...storeTabs.all().filter((t) => t.shown?.() ?? true)];
  let tab = tabs.find((t) => t.first?.()) ?? goodsTab;
  openPanel('Bruno\'s store', (b, redraw) => {
    if (tabs.length > 1) b.append(el('div', { class: 'tabs' }, ...tabs.map((t) => el('button', { class: t === tab ? 'sel' : '', onclick: () => { tab = t; sfx('tap'); redraw(); } }, t.name))));
    tab.draw(b, redraw);
  }, { img: 'face_bear', tone: 'var(--gold)', spend: true, sub: atStand() ? 'Take what you need, and leave the coins in the tin.' : undefined });
}

export const storeModule: GameModule = {
  id: 'store',
  words: { vi },
  places: { shop: { at: () => (atStand() ? STAND : bruno().a.pos) } },
  // the other button is for Bruno himself, or for a neighbour who stands nearer
  acts: () => [atStand() ? { key: 'shop', at: STAND, r: 2, img: 'seed_carrot', text: 'Store', body: [2.2, 1.1], run: openStore } : { key: 'shop', at: bruno().a.pos, r: 2.1, img: 'seed_carrot', text: 'Store', pair: talkKey((beside() ?? bruno()).id), body: [1.5, 0.62], run: openStore }],
};

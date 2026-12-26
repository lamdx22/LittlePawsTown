// Truffle's stove: pick a recipe, stir well, get portions.
import { Vector3 } from 'three';
import { sfx } from '../../core/audio';
import { bonus } from '../../core/bonus';
import { burst } from '../../core/fx';
import { POT } from '../../core/hub';
import type { GameModule } from '../../core/module';
import { celebrate, me } from '../../core/player';
import { button, closePanel, el, fly, icon, openPanel } from '../../core/ui';
import { STOVE } from '../../core/world';
import { give, has, take } from '../../town/bag';
import { row } from '../../town/cells';
import { ITEMS } from '../../town/items';
import type { ItemId } from '../../town/items';
import { chapter } from '../../town/progress';
import { role } from '../../town/role';
import { canMake, makes, storeGoods } from '../../town/slots';
import { count } from '../../town/stats';
import { HELPER, OPENS, RECIPES } from './data';
import type { Recipe } from './data';
import { stirPot } from './stir';
import { phrase } from '../../core/words';
import { vi } from './vi';

const helps = (): boolean => role.id === HELPER;
const isOpen = (): boolean => chapter() >= OPENS || helps();
const parts = (r: Recipe): [ItemId, number][] => Object.entries(r.need) as [ItemId, number][];
/** Eggs, milk and apples come from the player's own farm: without them nobody asks for it. */
const possible = (r: Recipe): boolean => parts(r).every(([i]) => ITEMS[i].kind !== 'yard' || canMake(i));
const hasAll = (r: Recipe): boolean => parts(r).every(([i, n]) => has(i) >= n);

function cook(r: Recipe): void {
  if (!hasAll(r)) return;
  for (const [i, n] of parts(r)) take(i, n);
  me.face(...POT);
  me.strike('stir');
  me.tool('ladle');
  stirPot(ITEMS[r.out].name, r.out, r.broth, (portions) => {
    const n = bonus('portions', portions);
    give(r.out, n);
    count('cooked', n);
    count(`cooked_${r.out}`, n);
    celebrate();
    fly(`+${n}`, me.pos, r.out);
    burst(new Vector3(POT[0], 0, POT[1]), ['#fff6ea', '#f0b83e'], 14, { y: 1.2 });
    sfx('good');
  });
}
/** What goes into the pot, as pictures; what is missing stands out. */
const needs = (r: Recipe): HTMLElement => el('span', { class: 'needs' }, ...parts(r).map(([i, n]) => el('span', { class: has(i) < n ? 'less' : '', title: ITEMS[i].name }, icon(i), has(i) < n ? `${has(i)}/${n}` : `${n}`)));
function openKitchen(): void {
  openPanel('Truffle\'s stove', (b) => {
    const list = RECIPES.filter((r) => possible(r) && (r.from <= chapter() || (r.known && helps()))).sort((x, y) => Number(hasAll(y)) - Number(hasAll(x)));
    b.append(el('div', { class: 'list' }, ...list.map((r) => {
      const e = row(r.out, ITEMS[r.out].name, needs(r), button('Cook', () => { closePanel(); cook(r); }, '', !hasAll(r)));
      if (!hasAll(r)) e.classList.add('later');
      return e;
    })));
  }, { img: 'face_pig', tone: '#e0954a', sub: 'The better you stir, the more portions you get' });
}

export const kitchenModule: GameModule = {
  id: 'kitchen',
  words: { vi },
  places: { kitchen: { at: () => STOVE } },
  init() {
    makes.add((id) => RECIPES.some((r) => r.out === id && possible(r)));
    storeGoods.add(() => (isOpen() ? [
      { id: 'sugar', cost: ITEMS.sugar.price, text: 'For jam, cakes and pies' },
      ...(['wheat', 'strawberry'] as const).map((id) => ({ id, cost: Math.round(ITEMS[id].price * 1.7), text: 'From the next valley, for busy cooks' })),
    ] : []), 10);
  },
  acts: () => [{ key: 'stove', at: STOVE, r: 1.7, img: 'stew', text: isOpen() ? 'Cook' : phrase`Opens in chapter ${OPENS + 1}`, off: !isOpen(), body: [1.5, 0.75], run: () => { if (isOpen()) openKitchen(); } }],
};

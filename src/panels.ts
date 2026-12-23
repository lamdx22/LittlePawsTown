// What the panels show and what their buttons do.
import { sfx } from './audio';
import {
  BEDS, CAREERS, CAREER_FROM, CAREER_SWITCH, CHAPTERS, CROPS, CROP_IDS, DECOR, ITEMS, ITEM_IDS, MAX_DECOR, MAX_HEARTS, NPCS, POINTS_PER_HEART, PRICES, RECIPES, TRAY_SIZE, UPGRADES,
} from './data';
import type { CareerId, ItemId, NpcId, Recipe, UpgradeId } from './data';
import { drawShelf } from './folk';
import { S, charm, count, earn, give, has, hearts, pay, take, touch, trayCount, worth } from './state';
import { button, closePanel, coin, el, icon, openPanel, price, toast } from './ui';

/** Filled in by game.ts: the parts of an action that happen in the world. */
export const hooks = {
  cook: (_r: Recipe): void => {},
  decorate: (_k: string): void => {},
  bedsChanged: (): void => {},
  restart: (): void => {},
  next: (): void => {},
  sound: (_on: boolean): void => {},
  cheer: (_id: NpcId): void => {},
};

export const label = (id: string): string => (id.startsWith('seed_') ? `${ITEMS[id.slice(5) as ItemId].name} seeds` : ITEMS[id as ItemId].name);
const cell = (id: string, n: number, onclick?: () => void, note?: string): HTMLElement =>
  el(onclick ? 'button' : 'div', { class: 'cell', ...(onclick ? { onclick } : {}), title: label(id) }, icon(id), el('span', {}, note ?? label(id)), el('span', { class: 'n' }, `${n}`));
const goods = (): ItemId[] => ITEM_IDS.filter((id) => ITEMS[id].sell && has(id) > 0);

export function openBag(): void {
  openPanel('Your basket', (b) => {
    const things = [...ITEM_IDS.filter((i) => has(i)), ...CROP_IDS.map((c) => `seed_${c}`).filter((i) => has(i))];
    if (!things.length) b.append(el('p', {}, 'Empty for now. Plant something, or see what bites at the pond.'));
    b.append(el('div', { class: 'grid' }, ...things.map((i) => cell(i, has(i)))));
  });
}

export function openStall(): void {
  openPanel('Your stall', (b, redraw) => {
    const put = (id: ItemId): void => {
      let t = S.trays.find((q) => q.item === id && q.n < TRAY_SIZE);
      if (!t) {
        if (S.trays.length >= trayCount()) { toast('Every tray is taken'); return; }
        const last = S.trays.find((q) => q.item === id);
        t = { item: id, n: 0, price: last?.price ?? 1 };
        S.trays.push(t);
      }
      const n = Math.min(has(id), TRAY_SIZE - t.n);
      take(id, n);
      t.n += n;
      sfx('pop');
      drawShelf();
      redraw();
    };
    const trays = el('div', { class: 'trays' });
    for (let i = 0; i < trayCount(); i++) {
      const t = S.trays[i];
      if (!t) { trays.append(el('div', { class: 'tray none' }, 'Empty tray')); continue; }
      trays.append(el('div', { class: 'tray' },
        cell(t.item, t.n, () => { give(t.item, t.n); S.trays.splice(i, 1); touch(); drawShelf(); sfx('tap'); redraw(); }, `${Math.round(worth(t.item) * PRICES[t.price].mul)} each`),
        el('div', { class: 'seg', role: 'group', 'aria-label': 'Price' }, ...PRICES.map((p, k) => el('button', { class: k === t.price ? 'sel' : '', onclick: () => { t.price = k; touch(); sfx('tap'); redraw(); } }, p.name)))));
    }
    b.append(trays, el('h3', {}, 'In your basket. Tap to put on the stall'));
    const g = goods();
    if (!g.length) b.append(el('p', {}, 'Nothing to sell yet.'));
    b.append(el('div', { class: 'grid' }, ...g.map((i) => cell(i, has(i), () => put(i)))));
    b.append(el('p', {}, el('small', {}, S.decor.length ? `Your decorations bring ${Math.round(charm() * 100)}% more customers.` : 'Tap a tray to take the goods back.')));
  });
}

type Tab = 'goods' | 'up' | 'trade';
export function openShop(first: Tab = 'goods'): void {
  let tab = first;
  // nobody gets stuck: Bruno helps out
  if (S.coins < CROPS.carrot.seed && !goods().length && !S.trays.length && !S.beds.some(Boolean) && !CROP_IDS.some((c) => has(`seed_${c}`))) {
    give('seed_carrot', 3);
    toast('Bruno slips you three carrot seeds. "Pay me in carrots."');
  }
  openPanel('Bruno\'s store', (b, redraw) => {
    const set = (t: Tab): void => { tab = t; sfx('tap'); redraw(); };
    b.append(el('div', { class: 'tabs' },
      el('button', { class: tab === 'goods' ? 'sel' : '', onclick: () => set('goods') }, 'Goods'),
      el('button', { class: tab === 'up' ? 'sel' : '', onclick: () => set('up') }, 'Upgrades'),
      S.chapter >= CAREER_FROM && el('button', { class: tab === 'trade' ? 'sel' : '', onclick: () => set('trade') }, 'Trade')));
    b.append(el('p', {}, 'You have ', price(S.coins)));
    const list = el('div', { class: 'list' });
    b.append(list);
    const row = (img: string, name: string, text: string, ...btn: (HTMLElement | false)[]): void => { list.append(el('div', { class: 'item' }, icon(img), el('div', {}, el('b', {}, name), el('small', {}, text)), el('div', { class: 'row' }, ...btn))); };
    if (tab === 'goods') {
      const sell = (id: string, cost: number, text: string): void => {
        const b1 = (n: number): HTMLElement => button(el('span', {}, n > 1 ? `${n}× ` : '', coin(), ` ${cost * n}`), () => { if (pay(cost * n)) { give(id, n); sfx('coin'); redraw(); } }, n > 1 ? 'plain' : '', S.coins < cost * n);
        row(id, `${label(id)}${has(id) ? ` (${has(id)})` : ''}`, text, b1(1), b1(5));
      };
      for (const c of CROP_IDS) if (CROPS[c].from <= S.chapter) sell(`seed_${c}`, CROPS[c].seed, `Ripe in ${CROPS[c].grow}s, ${CROPS[c].yield[0]}–${CROPS[c].yield[1]} per bed, sells for ${worth(c)}`);
      if (S.chapter >= 2) {
        sell('sugar', ITEMS.sugar.price, 'For jam, cakes and pies');
        for (const id of ['wheat', 'strawberry'] as const) sell(id, Math.round(ITEMS[id].price * 1.7), 'From the next valley, for busy cooks');
      }
    } else if (tab === 'up') {
      for (const u of Object.keys(UPGRADES) as UpgradeId[]) {
        const d = UPGRADES[u], n = S.up[u], cost = d.cost[n];
        row(`up_${u}`, d.name, cost ? d.text[n] : 'All yours', cost ? button(price(cost), () => {
          if (!pay(cost)) return;
          S.up[u]++;
          count('upgrades');
          sfx('good');
          if (u === 'beds') toast(`Your garden has ${BEDS[S.up.beds]} beds now`);
          hooks.bedsChanged();
          drawShelf();
          redraw();
        }, '', S.coins < cost) : el('b', {}, '✓'));
      }
    } else {
      b.insertBefore(el('p', {}, S.career ? `Changing your trade costs ${CAREER_SWITCH} coins.` : 'Pick what you want to be known for. You can still do everything else.'), list);
      for (const c of Object.keys(CAREERS) as CareerId[]) {
        const d = CAREERS[c], mine = S.career === c, cost = S.career ? CAREER_SWITCH : 0;
        row(d.icon, d.name, d.text, mine ? el('b', {}, 'You') : button(cost ? price(cost) : 'Choose', () => { if (cost && !pay(cost)) return; S.career = c; touch(); sfx('win'); redraw(); }, '', S.coins < cost));
      }
    }
  });
}

export function openKitchen(): void {
  openPanel('Truffle\'s stove', (b) => {
    const list = el('div', { class: 'list' });
    b.append(el('p', {}, 'The better you stir, the more portions you get.'), list);
    for (const r of RECIPES) {
      if (r.from > S.chapter) continue;
      const need = Object.entries(r.need) as [ItemId, number][];
      const ok = need.every(([i, n]) => has(i) >= n);
      list.append(el('div', { class: 'item' }, icon(r.out),
        el('div', {}, el('b', {}, ITEMS[r.out].name), el('small', {}, need.map(([i, n]) => `${ITEMS[i].name} ${Math.min(has(i), 99)}/${n}`).join(', ')), el('small', {}, `Sells for ${worth(r.out)}`)),
        button('Cook', () => { closePanel(); hooks.cook(r); }, 'red', !ok)));
    }
  });
}

const lastTalk: Partial<Record<NpcId, number>> = {};
const lastGift: Partial<Record<NpcId, number>> = {};
function befriend(id: NpcId, n: number): void {
  const before = hearts(id);
  S.hearts[id] = Math.min(MAX_HEARTS * POINTS_PER_HEART, (S.hearts[id] ?? 0) + n);
  touch();
  if (hearts(id) > before) { sfx('heart'); toast(`${NPCS[id].name} likes you more: ${hearts(id)} ${hearts(id) === 1 ? 'heart' : 'hearts'}`); }
}

export function openTalk(id: NpcId, onClose: () => void): void {
  const n = NPCS[id];
  let line = n.lines[(Math.random() * n.lines.length) | 0];
  let gifting = false;
  const now = Date.now();
  if (now - (lastTalk[id] ?? 0) > 45_000) { lastTalk[id] = now; befriend(id, 1); }
  if (hearts(id) >= 1 && Math.random() < 0.45) line = `Between us? Nothing beats ${ITEMS[n.likes[(Math.random() * n.likes.length) | 0]].name.toLowerCase()}.`;
  openPanel(n.name, (b, redraw) => {
    const o = S.orders[id];
    b.append(el('div', { class: 'who' }, icon(`face_${id}`), el('div', {},
      el('small', {}, n.job),
      el('div', { class: 'hearts', 'aria-label': `${hearts(id)} of ${MAX_HEARTS} hearts` }, el('b', {}, '♥'.repeat(hearts(id))), '♥'.repeat(MAX_HEARTS - hearts(id))),
      el('p', { class: 'say' }, line))));
    if (gifting) {
      b.append(el('h3', {}, 'Give one as a present'), el('div', { class: 'grid' }, ...goods().map((i) => cell(i, has(i), () => {
        take(i);
        lastGift[id] = Date.now();
        const love = n.likes.includes(i);
        line = love ? `${ITEMS[i].name}! How did you know?` : 'For me? That is kind of you.';
        befriend(id, love ? 5 : 2);
        hooks.cheer(id);
        sfx(love ? 'heart' : 'good');
        gifting = false;
        redraw();
      }))));
      b.append(el('div', { class: 'foot' }, button('Back', () => { gifting = false; redraw(); }, 'plain')));
      return;
    }
    const foot = el('div', { class: 'foot' });
    if (o) {
      const ok = has(o.item) >= o.n;
      b.append(el('div', { class: 'item' }, icon(o.item), el('div', {}, el('b', {}, `${o.n} × ${ITEMS[o.item].name}`), el('small', {}, `You have ${has(o.item)}`)), button(price(o.pay), () => {
        if (!take(o.item, o.n)) return;
        delete S.orders[id];
        earn(o.pay);
        count('delivered');
        line = 'Just what I was hoping for. Thank you!';
        befriend(id, 3);
        hooks.cheer(id);
        sfx('coin');
        redraw();
      }, ok ? '' : 'plain', !ok)));
    }
    const wait = Date.now() - (lastGift[id] ?? 0) < 60_000;
    foot.append(button(wait ? 'Gift given' : 'Give a gift', () => { gifting = true; sfx('tap'); redraw(); }, 'plain', wait || !goods().length));
    foot.append(button('Bye!', closePanel));
    b.append(foot);
  }, { onClose });
}

export function openDecor(): void {
  openPanel('Decorate the town', (b) => {
    b.append(el('p', {}, 'You have ', price(S.coins), `. ${S.decor.length} of ${MAX_DECOR} placed.`));
    b.append(el('div', { class: 'grid' }, ...Object.entries(DECOR).map(([k, d]) => {
      const c = el('button', { class: 'cell', disabled: S.coins < d.price || S.decor.length >= MAX_DECOR, onclick: () => { closePanel(); hooks.decorate(k); } }, icon(k), el('span', {}, d.name), el('span', {}, price(d.price)));
      if (S.coins < d.price) c.style.opacity = '.5';
      return c;
    })));
    b.append(el('p', {}, el('small', {}, 'Stand next to something you placed to pick it up again; you get its price back.')));
  });
}

export function openMenu(): void {
  let sure = false;
  openPanel('Little Paws Town', (b, redraw) => {
    b.append(el('p', {}, `Chapter ${S.chapter + 1}: ${CHAPTERS[S.chapter].title}. ${CHAPTERS[S.chapter].intro}`));
    b.append(el('p', {}, el('small', {}, 'Drag anywhere to walk, or tap where you want to go. On a keyboard: arrows or WASD, and Space to act.')));
    b.append(el('div', { class: 'foot' },
      button(S.sound ? 'Sound: on' : 'Sound: off', () => { S.sound = !S.sound; touch(); hooks.sound(S.sound); redraw(); }, 'plain'),
      button(sure ? 'Yes, start it over' : 'Start chapter over', () => { if (!sure) { sure = true; redraw(); return; } closePanel(); hooks.restart(); }, sure ? 'red' : 'plain'),
      button('Keep playing', closePanel)));
    if (sure) b.append(el('p', { class: 'end' }, 'Everything since this chapter began will be undone.'));
  });
}

export function openChapterEnd(prize: number): void {
  const last = S.chapter === CHAPTERS.length - 1;
  openPanel(last ? 'The whole town came!' : 'Chapter complete', (b) => {
    const nx = CHAPTERS[S.chapter + 1];
    b.append(el('div', { class: 'end' },
      el('p', {}, CHAPTERS[S.chapter].title),
      el('div', { class: 'prize' }, coin(), `+${prize}`),
      el('p', {}, nx ? `Next: ${nx.title}. ${nx.intro}` : 'Your stall is the talk of the valley, and next season is already being planned.'),
      el('div', { class: 'foot' }, button(last ? 'Another fair season' : 'Next chapter', () => hooks.next(), 'red big'))));
  }, { fixed: true });
}

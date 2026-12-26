// The player's trade: one thing they are better at than anybody else in town.
// It is chosen on the first morning (morning.ts), or later on in Bruno's store.
import type { Object3D } from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import type { BonusKey } from '../../core/bonus';
import { currentMode, flow } from '../../core/flow';
import { miniOpen } from '../../core/mini';
import { place } from '../../core/module';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { slice, touch } from '../../core/save';
import { button, closePanel, el, icon, openPanel, panelOpen, price, toast } from '../../core/ui';
import { shot } from '../../core/view';
import { scene } from '../../core/world';
import { bedAt } from '../../core/yards';
import { bag, give, pay } from '../../town/bag';
import { row, tick } from '../../town/cells';
import { befriend } from '../../town/friends';
import { chapter } from '../../town/progress';
import { role } from '../../town/role';
import { gardens, gauges, prologue, smallTalk, storeTabs } from '../../town/slots';
import { FREED, GIFTS, IDS, REMEMBER, START, TRADES } from './data';
import type { TradeId } from './data';
import { firstMorning } from './morning';
import { phrase } from '../../core/words';
import { vi } from './vi';

/** The first chapter (0-based) that sells other trades, and what changing costs. */
const OPENS = 3;
const SWITCH = 100;
/** As many beds as a farmer waters on the first morning. */
const WATERED = 3;

const trade = slice('trade', () => ({ career: '' as TradeId | '' }));
/** Grandpa's letter is opened once; whoever stops in the middle of it finds it again next time. */
const letter = slice('letter', () => ({ open: false, /** what was chosen then: starting the first chapter over must not take it away */ first: '' as TradeId | '', /** a fish went home */ freed: false }), { keep: true });

/** The sign Mochi painted that morning stands before the first two beds for good. */
let sign: Object3D | null = null;
function putSign(): void {
  if (sign || letter.first !== 'farmer') return;
  const [a, b] = [bedAt(0, 3), bedAt(1, 3)], x = (a.x + b.x) / 2, z = a.z + 0.9;
  sign = make('gardensign');
  sign.position.set(x, 0, z);
  sign.rotation.y = 0.12;
  scene.add(sign);
  setObstacles('trade', [{ x, z, r: 0.2 }]);
}

/** Seconds since the chapter began: its title goes first, and a look at the street. */
let since = 0;
const TITLE = 4.4;

/** Nobody has worked here yet, so somebody comes to the gate with a key. */
const expected = (): boolean => !letter.open && !trade.career && chapter() === 0;
const offered = (): TradeId[] => IDS.filter((id) => !TRADES[id].needs || place(TRADES[id].needs!));
function begin(id: TradeId): void {
  role.id = trade.career = letter.first = id;
  // what was watered that morning is what grows in the garden now
  if (id === 'farmer') { for (const sow of gardens.all()) sow('carrot', WATERED); putSign(); }
}
function morning(): void {
  firstMorning(START, offered(), {
    left() {
      letter.open = true;
      // whoever has nothing to choose is what they are, scene or no scene
      if (START) begin(START); else toast('Bruno\'s store has trades to choose from, later on');
      touch();
    },
    chosen(id, kept) {
      letter.open = true;
      begin(id);
      letter.freed = id === 'angler' && !kept;
      const t = TRADES[id], gift = letter.freed ? null : GIFTS[id];
      if (gift) give(gift[0], gift[1]); else befriend('frog', 4);
      touch();
      sfx('win');
      openPanel(phrase`You are ${id === 'angler' ? 'an' : 'a'} ${t.name.toLowerCase()} now`, (b) => {
        b.append(el('div', { class: 'prize-trade' }, icon(t.icon), el('p', {}, phrase`${t.text}. You can still do everything else, whenever you like.`)),
          el('div', { class: 'list' }, gift ? row(gift[0], gift[2], gift[3]) : row('face_frog', 'A friend in the brook', 'Puddle likes you more'), row('stallkey', 'The key to your stall', 'By the square, under the striped roof')));
      }, { img: 'stallkey', tone: 'var(--gold)', foot: () => [button(t.out, closePanel, 'main')] });
    },
  });
}

export const tradeModule: GameModule = {
  id: 'trade',
  words: { vi },
  needs: ['store'],
  icons() { shot('stallkey', ['stallkey'], 0.25, 0.1); shot('lily', ['lily'], 0.4, 0.75); },
  init() {
    for (const id of IDS) for (const [key, change] of Object.entries(TRADES[id].changes)) addBonus(key as BonusKey, (v, about) => (trade.career === id ? change(v, about) : v));
    smallTalk.add((id) => (letter.freed && id === 'frog' ? FREED : letter.first && REMEMBER[letter.first][0] === id ? REMEMBER[letter.first][1] : null));
    prologue.add(expected);
    gauges.add({ stat: 'career', now: () => (trade.career ? 1 : 0) });
    storeTabs.add({
      id: 'trade',
      name: 'Trade',
      shown: () => chapter() >= OPENS,
      first: () => !trade.career,
      draw(b, redraw) {
        const cost = trade.career ? SWITCH : 0;
        b.append(
          el('p', {}, trade.career ? phrase`Changing your trade costs ${SWITCH} coins.` : 'Pick what you want to be known for. You can still do everything else.'),
          el('div', { class: 'list' }, ...offered().map((id) => {
            const t = TRADES[id];
            return row(t.icon, t.name, t.text, trade.career === id ? tick() : button(cost ? price(cost) : 'Choose', () => {
              if (cost && !pay(cost)) return;
              role.id = trade.career = id;
              touch();
              sfx('win');
              redraw();
            }, '', bag.coins < cost));
          })));
      },
    }, 20);
  },
  reset() {
    since = 0;
    if (!trade.career && letter.first) trade.career = letter.first;
    // the title of the chapter comes before the letter, and belongs to the trade as well
    role.id = trade.career || (expected() && START) || '';
    putSign();
  },
  tick(dt) {
    if (letter.open || !flow.playing) return;
    // whoever has worked here before knows what they like doing
    if (!expected()) { letter.open = true; return; }
    if (currentMode()) return;
    if ((since += dt) > TITLE && !miniOpen() && !panelOpen()) morning();
  },
};

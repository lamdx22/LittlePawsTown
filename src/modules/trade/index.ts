// The player's trade: one thing they are better at than anybody else in town.
// It is chosen on the first morning (morning.ts), or later on in Bruno's store.
import { sfx } from '../../core/audio';
import { addBonus } from '../../core/bonus';
import type { BonusKey } from '../../core/bonus';
import { currentMode, flow } from '../../core/flow';
import { miniOpen } from '../../core/mini';
import type { GameModule } from '../../core/module';
import { slice, touch } from '../../core/save';
import { button, closePanel, el, icon, openPanel, panelOpen, price, toast } from '../../core/ui';
import { shot } from '../../core/view';
import { bag, give, pay } from '../../town/bag';
import { row, tick } from '../../town/cells';
import { befriend } from '../../town/friends';
import { chapter } from '../../town/progress';
import { gauges, smallTalk, storeTabs, visitors } from '../../town/slots';
import { FREED, IDS, REMEMBER, TRADES } from './data';
import type { TradeId } from './data';
import { firstMorning } from './morning';

/** The first chapter (0-based) that sells other trades, and what changing costs. */
const OPENS = 3;
const SWITCH = 100;

const trade = slice('trade', () => ({ career: '' as TradeId | '' }));
/** Grandpa's letter is opened once; whoever stops in the middle of it finds it again next time. */
const letter = slice('letter', () => ({ open: false, /** what was chosen then: starting the first chapter over must not take it away */ first: '' as TradeId | '', /** a fish went home */ freed: false }), { keep: true });

/** Seconds since the chapter began: its title goes first. */
let since = 0;
const TITLE = 3.4;

/** Nobody has worked here yet, so somebody comes with a key. */
const expected = (): boolean => !letter.open && !trade.career && chapter() === 0;
function morning(): void {
  firstMorning({
    left() { letter.open = true; touch(); toast('You can choose a trade at Bruno\'s store later on'); },
    chosen(id, kept) {
      letter.open = true;
      trade.career = letter.first = id;
      letter.freed = id === 'angler' && !kept;
      const t = TRADES[id], gift: [string, number, string, string] | null = id === 'farmer' ? ['seed_carrot', 4, '4 more carrot seeds', 'From Mochi\'s own tin'] : id === 'baker' ? ['cake', 1, 'Half a cake', 'It sells well at your stall'] : kept ? ['trout', 1, 'One speckled trout', 'It sells well at your stall'] : null;
      if (gift) give(gift[0], gift[1]); else befriend('frog', 4);
      touch();
      sfx('win');
      openPanel(`You are ${id === 'angler' ? 'an' : 'a'} ${t.name.toLowerCase()} now`, (b) => {
        b.append(el('div', { class: 'prize-trade' }, icon(t.icon), el('p', {}, `${t.text}. You can still do everything else, whenever you like.`)),
          el('div', { class: 'list' }, gift ? row(gift[0], gift[2], gift[3]) : row('face_frog', 'A friend in the brook', 'Puddle likes you more'), row('stallkey', 'The key to your stall', 'By the square, under the striped roof')));
      }, { img: 'stallkey', tone: 'var(--gold)', foot: () => [button('To the garden', closePanel, 'main')] });
    },
  });
}

export const tradeModule: GameModule = {
  id: 'trade',
  needs: ['store'],
  icons() { shot('stallkey', ['stallkey'], 0.25, 0.1); shot('lily', ['lily'], 0.4, 0.75); },
  init() {
    for (const id of IDS) for (const [key, change] of Object.entries(TRADES[id].changes)) addBonus(key as BonusKey, (v, about) => (trade.career === id ? change(v, about) : v));
    smallTalk.add((id) => (letter.freed && id === 'frog' ? FREED : letter.first && REMEMBER[letter.first][0] === id ? REMEMBER[letter.first][1] : null));
    // he knocks when the game begins inside the house; otherwise he comes by in the street (`tick`)
    visitors.add({ img: 'face_raccoon', name: 'Somebody at the door', line: 'Knock, knock! Are you up? I have a letter for you, from your grandpa!', waiting: expected, come: morning });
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
            return row(t.icon, t.name, t.text, trade.career === id ? tick() : button(cost ? price(cost) : 'Choose', () => {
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
  reset() { since = 0; if (!trade.career && letter.first) trade.career = letter.first; },
  tick(dt) {
    if (letter.open || !flow.playing) return;
    // whoever has worked here before knows what they like doing
    if (!expected()) { letter.open = true; return; }
    if ((since += dt) > TITLE && !miniOpen() && !panelOpen() && !currentMode()) morning();
  },
};

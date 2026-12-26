// Talking to the neighbours, and giving them presents.
import { sfx } from '../../core/audio';
import type { GameModule } from '../../core/module';
import { me } from '../../core/player';
import { button, closePanel, el, icon, openPanel } from '../../core/ui';
import { goods, has, take } from '../../town/bag';
import { cell } from '../../town/cells';
import { folk, talkKey } from '../../town/folk';
import type { Folk } from '../../town/folk';
import { MAX_HEARTS, befriend, hearts } from '../../town/friends';
import { ITEMS } from '../../town/items';
import type { ItemId } from '../../town/items';
import { NPCS } from '../../town/people';
import type { NpcId } from '../../town/people';
import { errands, gauges, smallTalk } from '../../town/slots';
import { count } from '../../town/stats';
import { vi } from './vi';
import './style.css';
import { phrase } from '../../core/words';

/** Milliseconds until a chat, or a present, counts again. */
const CHAT_AGAIN = 45_000, GIFT_AGAIN = 60_000;
const lastTalk: Partial<Record<NpcId, number>> = {};
const lastGift: Partial<Record<NpcId, number>> = {};
const since = (when: number | undefined): number => Date.now() - (when ?? 0);
const pick = <T>(list: T[]): T => list[(Math.random() * list.length) | 0];

const ready = (id: NpcId): string | null => { for (const e of errands.all()) { const img = e.ready(id); if (img) return img; } return null; };

function talk(f: Folk): void {
  const { id, a } = f, n = NPCS[id];
  me.face(a.pos.x, a.pos.z);
  f.busy = true;
  if (!a.perch) a.strike('talk');
  if (since(lastTalk[id]) > CHAT_AGAIN) { lastTalk[id] = Date.now(); befriend(id, 1); count('talked'); }
  const news = smallTalk.all().map((q) => q(id)).filter((s) => s !== null);
  let line = news.length && Math.random() < 0.6 ? pick(news) : hearts(id) >= 1 && Math.random() < 0.45 ? phrase`Between us? Nothing beats ${ITEMS[pick(n.likes)].name.toLowerCase()}.` : pick(n.lines);
  // whoever is stopped at work likes to talk about it
  if (f.there && f.doing?.says && Math.random() < 0.6) line = pick(f.doing.says);
  let gifting = false;

  const present = (item: ItemId): void => {
    if (!take(item)) return;
    lastGift[id] = Date.now();
    const love = n.likes.includes(item);
    line = love ? phrase`${ITEMS[item].name}! How did you know?` : 'For me? That is kind of you.';
    befriend(id, love ? 5 : 2);
    a.strike('cheer');
    count('gifted');
    sfx(love ? 'heart' : 'good');
    gifting = false;
  };
  openPanel(n.name, (b, redraw) => {
    b.append(el('p', { class: 'say' }, line));
    if (gifting) {
      b.append(el('h3', {}, 'Give one as a present'), el('div', { class: 'grid' }, ...goods().map((i) => cell(i, has(i), () => { present(i); redraw(); }))));
      return;
    }
    const asked = errands.all().map((e) => e.draw(id, (s) => { line = s; a.strike('cheer'); }, redraw)).filter((e) => e !== null);
    if (asked.length) b.append(el('div', { class: 'list' }, ...asked));
  }, {
    img: `face_${id}`, tone: 'var(--leaf)',
    sub: () => el('span', {}, n.job, el('span', { class: 'hearts', role: 'img', 'aria-label': phrase`${hearts(id)} of ${MAX_HEARTS} hearts` }, el('b', {}, '♥'.repeat(hearts(id))), '♥'.repeat(MAX_HEARTS - hearts(id)))),
    foot: (redraw) => {
      if (gifting) return [button('Back', () => { gifting = false; redraw(); })];
      const wait = since(lastGift[id]) < GIFT_AGAIN;
      if (wait || !goods().length) return [button('Bye!', closePanel)];
      // the coloured button is the order when there is something to deliver, else the present
      return [button('Bye!', closePanel, 'plain'), button('Give a gift', () => { gifting = true; sfx('tap'); redraw(); }, ready(id) ? '' : 'main')];
    },
    onClose: () => { f.busy = false; if (a.pose === 'talk' || a.pose === 'cheer') a.strike('none'); } });
}

export const neighboursModule: GameModule = {
  id: 'neighbours',
  words: { vi },
  // to whoever can be made happy now, else to whoever waits for something, else to Mochi
  places: { town: { at: () => (folk.find((f) => ready(f.id)) ?? folk.find((f) => errands.all().some((e) => e.open(f.id))) ?? folk.find((f) => f.id === 'bunny')!).a.pos } },
  init() { gauges.add({ stat: 'friends', now: () => folk.filter((f) => hearts(f.id) >= 2).length }); },
  acts: () => folk.map((f) => {
    const img = ready(f.id);
    return { key: talkKey(f.id), at: f.a.pos, r: 1.6, img: img ?? `face_${f.id}`, text: img ? 'Deliver' : 'Talk', body: [1.5, 0.62], run: () => talk(f) };
  }),
};

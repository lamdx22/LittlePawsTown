// Plays the script in data.ts: scenes while one works, letters in the mailbox, and Grandpa's way home.
import * as THREE from 'three';
import type { Act } from '../../core/acts';
import { Actor } from '../../core/actors';
import { inOtherClothes, make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { flow } from '../../core/flow';
import { burst } from '../../core/fx';
import { GRANDPA_SPOT, SISTER_SPOT } from '../../core/hub';
import type { GameModule } from '../../core/module';
import { findPath, follow } from '../../core/path';
import { me } from '../../core/player';
import { slice, touch } from '../../core/save';
import { speak, talking } from '../../core/talk';
import type { Line } from '../../core/talk';
import { button, closePanel, coin, el, icon, openPanel } from '../../core/ui';
import { shot } from '../../core/view';
import { MAILBOX as BOX, scene } from '../../core/world';
import { addCoins } from '../../town/bag';
import { personOf } from '../../town/folk';
import { NPCS } from '../../town/people';
import { chapter, progress } from '../../town/progress';
import { role } from '../../town/role';
import { link } from '../../town/cells';
import { endNotes, menuParts, prologue, smallTalk } from '../../town/slots';
import { count, stat } from '../../town/stats';
import { ARRIVAL, GRANDPA, HOMECOMING, MARIGOLD, NEWS, STORY } from './data';
import type { Part, Said, Speaker } from './data';
import { vi } from './vi';
import './style.css';
import { phrase } from '../../core/words';

const story = slice('story', () => ({ /** scenes that were heard to the end */ seen: [] as string[], /** Grandpa came back */ home: false, /** and so did his sister */ sister: false, /** letters that were opened, by chapter */ read: [] as number[] }), { keep: true });

const nameOf = (s: Speaker): string => (s === 'grandpa' ? 'Grandpa' : s === 'marigold' ? 'Marigold' : NPCS[s].name);
const lineOf = ([who, text]: Said): Line => ({ img: `face_${who}`, name: nameOf(who), text });
/** How far the colours of her clothes are turned from his. */
const SISTER = 0.42;
/** A chapter of the script, as it is told to somebody of the player's trade. */
const tale = (i: number): Part => ({ ...STORY[i], ...STORY[i].as?.[role.id] });
const part = (): Part => tale(Math.min(STORY.length - 1, Math.max(0, chapter())));

// ───────── Grandpa, and later his sister ─────────
interface Elder { id: 'grandpa' | 'marigold'; /** the scene that brings them, where they come from and where they stay */ scene: string; from: THREE.Vector3; spot: THREE.Vector3; says: string[]; here(): boolean; came(): void; a: Actor; way: THREE.Vector3[]; told: number }
const elder = (id: Elder['id'], scene: string, from: [number, number], spot: [number, number], says: string[], here: () => boolean, came: () => void): Elder =>
  ({ id, scene, from: new THREE.Vector3(from[0], 0, from[1]), spot: new THREE.Vector3(spot[0], 0, spot[1]), says, here, came, a: null!, way: [], told: 0 });
const isHome = (): boolean => story.home;
const elders = [
  // up from the river, where the ferry lands
  elder('grandpa', HOMECOMING, [57.4, 9.4], GRANDPA_SPOT, GRANDPA, isHome, () => { story.home = true; }),
  // around the corner, from Market station
  elder('marigold', ARRIVAL, [95, 21.6], SISTER_SPOT, MARIGOLD, () => story.sister, () => { story.sister = true; }),
];
function settle(e: Elder, at: THREE.Vector3): void {
  e.a.pos.copy(at);
  e.a.g.visible = e.here();
  e.way = [];
}
function tickElder(e: Elder, dt: number): void {
  if (!e.here()) return;
  const { a } = e, d = follow(e.way, a.pos);
  a.speed = 0;
  if (d) a.move(d[0], d[1], 2.6, dt);
  else if (a.pos.distanceTo(me.pos) < 4) a.face(me.pos.x, me.pos.z);
  else a.heading = 0.15;
  if (a.pose !== 'none' && a.t > 2.2) a.strike('none');
  a.update(dt, flow.now);
}
const chat = (e: Elder) => (): void => {
  me.face(e.a.pos.x, e.a.pos.z);
  e.a.strike('talk');
  if (!talking()) speak([lineOf([e.id, e.says[e.told++ % e.says.length]])]);
};

// ───────── scenes ─────────
/** Seconds since the chapter began: its title goes first. */
let since = 0;
let look = 0;
/** Whoever speaks moves while the player can see it. */
function gesture(l: Line): void {
  const id = l.img.slice(5) as Speaker;
  if (id === 'grandpa' || id === 'marigold') { elders.find((e) => e.id === id)!.a.strike('cheer'); return; }
  const f = personOf(id);
  if (!f.task && !f.strolling && !f.a.perch && f.a.pos.distanceTo(me.pos) < 9) { f.a.strike('cheer'); f.a.t = 0.35; }
}
function play(): void {
  if (since < 2.4 || prologue.all().some((f) => f())) return;
  const due = part().scenes.filter((q) => !story.seen.includes(q.id) && (!q.when || stat(q.when[0]) - (progress.base[q.when[0]] ?? 0) >= q.when[1]));
  // neither the ferry nor the train waits until everybody has finished talking
  for (const e of elders) if (!e.here() && due.some((q) => q.id === e.scene)) {
    e.came();
    touch();
    settle(e, e.from);
    e.way = findPath(e.from, e.spot.x, e.spot.z, true);
    sfx('gift');
  }
  const s = due[0];
  if (!s || talking()) return;
  // one that is cut short is played again
  speak(s.lines.map(lineOf), { begin: gesture, done: () => { story.seen.push(s.id); touch(); } });
}

// ───────── letters ─────────
let envelope: THREE.Group;
const unread = (): number | undefined => STORY.findIndex((_, i) => i <= chapter() && !story.read.includes(i)) + 1 || undefined;

function openLetter(i: number): void {
  const { letter } = STORY[i], first = !story.read.includes(i);
  if (first) {
    story.read.push(i);
    addCoins(letter.coins);
    count('letters');
    burst(BOX, ['#fff6e2', '#ffd75c', '#ff9fbd'], 16, { y: 1.3, up: 2.6, size: 0.05 });
  }
  sfx('page');
  openPanel(letter.title, (b) => {
    b.append(
      el('div', { class: 'letter' }, el('p', {}, letter.by ? 'Dear kitten,' : 'Dear little one,'), ...letter.text.map((t) => el('p', {}, t)), el('p', { class: 'sign' }, icon(`face_${letter.by ?? 'grandpa'}`), nameOf(letter.by ?? 'grandpa'))),
      ...(first ? [el('p', { class: 'aside-note' }, 'Under the seal: ', coin(), ` ${letter.coins}`)] : []));
  }, { img: 'letter', tone: 'var(--gold)', foot: () => { const more = unread(); return [!!more && button('Next letter', () => openLetter(more - 1), 'plain'), button('Fold it up', closePanel, 'main')]; } });
}
/** Everything so far, to read again. */
function openJournal(): void {
  openPanel('The story so far', (b) => {
    STORY.slice(0, chapter() + 1).map((_, i) => tale(i)).forEach((p, i) => {
      // of a finished chapter everything, also what was cut short
      const over = i < chapter() || progress.done > i;
      const heard = p.scenes.filter((s) => over || story.seen.includes(s.id)).flatMap((s) => s.lines);
      if (over) heard.push(p.end);
      b.append(el('div', { class: 'chapter' },
        el('h3', {}, phrase`Chapter ${i + 1}`),
        ...heard.map(([who, text]) => el('div', { class: 'quote' }, icon(`face_${who}`), el('p', {}, el('b', {}, nameOf(who)), text))),
        story.read.includes(i) ? el('div', { class: 'list' }, link('letter', p.letter.title, '', () => openLetter(i))) : el('p', { class: 'aside-note' }, 'A letter is waiting in your mailbox.')));
    });
  }, { img: 'letter', tone: 'var(--plum)' });
}

export const storyModule: GameModule = {
  id: 'story',
  words: { vi },
  places: { mail: { at: () => BOX, front: 1, arrow: 2.4 } },
  icons() {
    const bust = ['head', 'eyes', 'body', 'armL', 'armR'].map((p) => `grandpa_${p}`);
    shot('face_grandpa', bust, 0.25, 0.08);
    shot('face_marigold', bust, 0.25, 0.08, (p) => inOtherClothes(p, SISTER));
    shot('letter', ['letter'], 0.25, 0.1);
  },
  init() {
    for (const e of elders) {
      e.a = new Actor('grandpa', e.from.x, e.from.z, e.id === 'grandpa' ? 1.06 : 0.98, e.id === 'grandpa' ? 0 : SISTER);
      e.a.g.visible = false;
    }
    envelope = make('letter');
    envelope.position.copy(BOX);
    scene.add(envelope);
    smallTalk.add((id) => NEWS[id][isHome() ? (chapter() > 8 ? 4 : 3) : chapter() < 3 ? 0 : chapter() < 6 ? 1 : 2]);
    endNotes.add((i) => {
      const [who, text] = tale(i).end;
      return el('div', { class: 'quote last' }, icon(`face_${who}`), el('p', {}, el('b', {}, nameOf(who)), text));
    });
    menuParts.add(() => ({ pages: [{ img: 'letter', name: 'Story so far', open: openJournal }] }));
  },
  reset() {
    since = 0;
    for (const e of elders) { settle(e, e.spot); e.a.strike('none'); }
  },
  tick(dt) {
    if (flow.playing) since += dt;
    for (const e of elders) tickElder(e, dt);
    const mail = unread() !== undefined;
    envelope.visible = mail;
    if (mail) {
      envelope.position.y = 1.62 + Math.sin(flow.now * 2.6) * 0.07;
      envelope.rotation.y = Math.sin(flow.now * 1.3) * 0.5;
    }
    if ((look -= dt) > 0) return;
    look = 0.3;
    if (flow.playing) play();
  },
  acts() {
    const n = unread();
    const list: Act[] = [{ key: 'mail', at: BOX, r: 1.6, img: 'letter', text: n ? 'Read letter' : 'Letters', body: [1.4, 0.6], run: () => (n ? openLetter(n - 1) : openJournal()) }];
    for (const e of elders) if (e.here() && !e.way.length) list.push({ key: e.id, at: e.a.pos, r: 1.35, img: `face_${e.id}`, text: 'Talk', body: [1.4, 0.6], run: chat(e) });
    return list;
  },
};

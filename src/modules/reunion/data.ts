// What is said when the train comes in at four.
import { ICINGS, TOWN_TIME } from '../../town/made';
import type { Bouquet, Cake } from '../../town/made';
import type { NpcId } from '../../town/people';
import { phrase } from '../../core/words';

export type Voice = 'mum' | NpcId;
export type Said = [Voice, string];

/** What Mochi and Truffle bring when the player made nothing: mums, and a round cake without any fuss. */
export const MOCHIS: Bouquet = { stems: [['mum', 0], ['mum', 1], ['mum', 2], ['fern', 3], ['fern', 4]], wrap: '#fff3dc', bow: '#6db36a', note: '', turn: 0, for: 'Pip' };
export const TRUFFLES: Cake = { icing: 'cream', bits: [['strawberry', 0, 0]], time: null, for: 'Pip' };
export const BROUGHT: { bouquet: Said; cake: Said } = {
  bouquet: ['bunny', 'I cut some mums this morning. Just in case. There is always a case.'],
  cake: ['pig', 'And one round cake, without any fuss. Nobody ever stepped off a train and said: no cake, thank you.'],
};

export const START: Said[] = [
  ['mouse', 'You came! Look at the station clock: four minutes to four. So up on my tower it is only eight minutes to four.'],
];
export const QUESTION = 'Should I run back and set my clock right, just this once?';

export const STAY: Said[] = [['mouse', 'All right. My clock can be late without me. Help me with the presents!']];
export const HEARD: Said[] = [['mouse', 'Did you hear that? DID YOU HEAR THAT?']];
export const WINDOW: Said[] = [['mouse', 'There! At the window! The one with the ears! I saw her first!']];
export const HUG: Said[] = [
  ['mum', 'Pip! You have grown. Or is it the hat?'],
  ['mouse', 'It is both, Mum. It is both!'],
];

export const RIDE: Said[] = [['mouse', 'Then quick! Jasper keeps an eye on the presents. Hop on!']];
export const TOWER: Said[] = [
  ['mouse', 'That was the whistle. It is four o\'clock, and my clock says four minutes to.'],
  ['mouse', 'I hold the ladder. You turn the big hand, four minutes on.'],
];
export const BELL: Said[] = [['mouse', 'Four o\'clock! Now the bell, four times. She will hear it at the station.']];
export const FOLLOWED: Said[] = [
  ['mum', 'I followed the bell. Nobody else in the world rings a four like that.'],
  ['mouse', 'MUM!'],
];
export const DELIVERED: Said[] = [['raccoon', 'Two presents and one suitcase, straight from the platform. Sign here. Oh, never mind. Go and hug each other.']];

/** What she says about the bouquet. `on`: Pip stood on the platform. */
export function aboutFlowers(b: Bouquet, own: boolean, on: boolean): Said[] {
  if (!own) return [['mum', 'Mums from Mochi\'s garden! I would know that smell with my eyes shut.'], ['bunny', 'I only cut them. Pip picked the yellowest.']];
  const yellow = b.stems.filter(([f]) => f === 'mum' || f === 'sun').length;
  const first = b.stems.some(([f]) => f === 'mum') ? 'Mums! For a mum. Did you two do that on purpose?'
    : yellow >= 3 ? 'So much yellow! It is like carrying a small morning.' : 'You remembered the yellow. And it fits in one hand, so I still have one for you.';
  const late = b.note.includes('on time');
  return [['mum', first], ['mum', late ? phrase`And a card: “${b.note}”. Pip! Were you really?` : phrase`And a card: “${b.note}”. Well. Now I am.`], ...(late ? [['mouse', on ? 'Four minutes early! Ask anybody!' : 'I was at the tower on time. That counts.'] as Said] : [])];
}
/** And about the cake. */
export function aboutCake(c: Cake, own: boolean): Said[] {
  if (!own || c.time === null) return [['mum', 'Truffle\'s round one! I have been thinking about it since the harbour.'], ['pig', 'No fuss, no secrets. All right, one secret. Nutmeg.']];
  const cream = c.icing ? ICINGS[c.icing].name.toLowerCase() : 'plain';
  return c.time === TOWN_TIME
    ? [['mum', phrase`A clock in ${cream} cream, and it says four minutes to four! Then nobody has to hurry. We have four minutes left to eat it.`]]
    : [['mum', phrase`Four on the dot, in ${cream} cream, just like on my ticket.`], ['mouse', 'And you looked at me first! Did you notice? You looked at me first!']];
}

export const WHY: Said[] = [
  ['mum', 'Do you know why the clock is four minutes late? When you were small, four o\'clock meant piano practice.'],
  ['mum', 'So one day I set it back four minutes. That is how long two people need to finish their ice cream on this platform.'],
  ['mouse', 'But Bruno says the whole town kept it that way because his ice cream is so good!'],
];
/** On the square it was the same platform, only further away. */
export const WHY_THERE = 'So one day I set it back four minutes. That is how long two people need to finish their ice cream at the station.';
export const BRUNO: Said[] = [['bear', 'It IS so good. Here. One each, and four minutes to finish it.']];

export const KEEP = 'You set it right, so you decide. Do we keep the new time, or do I give the town its four minutes back?';
export const KEPT: [Said, Said] = [
  ['mouse', 'Then it is right from now on. We can still eat ice cream slowly.'],
  ['mouse', 'Good. I would have missed them. I will turn it back tonight, when nobody looks.'],
];

export const DILLY: Said[] = [['duck', 'Nobody move! I brought the box that paints by itself. Where shall I put it?']];
export const SPOTS: { name: string; text: string }[] = [
  { name: 'Close by', text: 'Every whisker' }, { name: 'In the daisies', text: 'From way down' }, { name: 'From the ladder', text: 'The whole crowd' },
];
export const CHEESE = 'Everybody is looking somewhere else. Call them!';
export const READY = 'Hold it, hold it. Now!';

/** What Pip says in a chat, before and after. */
export const PIP_WAITS = 'Four o\'clock, platform one. I have checked the ticket so often that the ink is coming off.';
export const PIP_AFTER: [string, string] = ['The clock is four minutes late again. Now I know what they are for.', 'The clock is right now. Mum and I still take four minutes extra. We just do not write them down.'];

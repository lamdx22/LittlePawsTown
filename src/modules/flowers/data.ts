// Who needs flowers, what for, and what they write on the card.
import type { Tint } from '../../town/made';
import type { NpcId } from '../../town/people';

export interface Want { tint: Tint; n: number }
export interface Occasion {
  id: string;
  /** the flower level (1: the first day) */
  from: number;
  ask: string;
  wants: Want[];
  /** one colour that must not be in it */
  no?: Tint;
  /** at least so many kinds of flowers */
  kinds?: number;
  min: number;
  max: number;
  /** two cards to choose from, and what is said about each */
  notes: [string, string];
  thanks: [string, string];
  pay: number;
}
/** For Pip's mother: the bouquet that is there when the train comes. */
export const MUM: Occasion = {
  id: 'mum', from: 1, wants: [{ tint: 'yellow', n: 2 }], min: 3, max: 5, pay: 24,
  ask: 'My mum comes home on the four o\'clock train! She loves yellow. But she carries a suitcase, so it must fit in one hand.',
  notes: ['Welcome home, Mum', 'I was at the station on time'],
  thanks: ['Those are exactly the words. I will practise saying them all the way to the station.', 'On time! She will not believe it. I hardly believe it myself.'],
};
/** The first one ever: easy, and somebody friendly. */
export const FIRST: Occasion = {
  id: 'paint', from: 1, wants: [{ tint: 'white', n: 3 }], min: 3, max: 4, pay: 14,
  ask: 'Three white flowers, please. I want to paint them before they notice.',
  notes: ['Please hold still', 'For my easel'], thanks: ['Ha! I will put that card right next to them.', 'My easel says thank you. It never gets post.'],
};
export const OCCASIONS: Occasion[] = [
  FIRST,
  { id: 'window', from: 1, wants: [{ tint: 'yellow', n: 2 }, { tint: 'green', n: 1 }], min: 3, max: 5, pay: 17, ask: 'My kitchen window faces north. Something sunny, please, with a bit of green!', notes: ['A window full of July', 'Good morning, kitchen'], thanks: ['July, all year round. Wonderful.', 'I will read it out loud every morning.'] },
  { id: 'sorry', from: 1, wants: [{ tint: 'white', n: 2 }], no: 'yellow', min: 3, max: 6, pay: 17, ask: 'I sat on somebody\'s hat. I need flowers that say sorry. White ones, and nothing as cheerful as yellow.', notes: ['I am so sorry', 'It was the wind'], thanks: ['Short and honest. Now I only need courage.', 'Hm. Nobody will believe it, but it will make them laugh.'] },
  { id: 'aunt', from: 2, wants: [], kinds: 3, min: 5, max: 7, pay: 24, ask: 'My aunt is seventy today and she wants it loud! At least three kinds of flowers, please.', notes: ['Seventy and in bloom', 'To the loudest aunt in town'], thanks: ['She will cry, and then she will dance.', 'She will hang that card over her bed.'] },
  { id: 'teacher', from: 2, wants: [{ tint: 'red', n: 3 }], min: 3, max: 5, pay: 20, ask: 'Our teacher found my homework in the pond. Three red ones, please, as red as my ears.', notes: ['Thank you for your patience', 'The fish liked it'], thanks: ['Patience! She has got a whole pond of it.', 'It is true, too. They ate the second page.'] },
  { id: 'cold', from: 2, wants: [{ tint: 'white', n: 2 }, { tint: 'green', n: 2 }], no: 'red', min: 4, max: 6, pay: 21, ask: 'Somebody is in bed with a cold. White and green, please, and no red. Their nose is red enough.', notes: ['Get well soon', 'Soup is on its way'], thanks: ['Flowers first, tea second. That is how one gets well.', 'Now I have to make soup. Good idea!'] },
  { id: 'love', from: 3, wants: [{ tint: 'pink', n: 3 }], min: 3, max: 7, pay: 24, ask: 'They are for somebody whose name I cannot say yet. Pink, please. At least three.', notes: ['From somebody who smiles at you', 'Look out of the window at five'], thanks: ['Oh dear. Now my ears are hot.', 'At five! That leaves me an hour to be nervous.'] },
  { id: 'wedding', from: 4, wants: [{ tint: 'pink', n: 2 }, { tint: 'white', n: 2 }, { tint: 'green', n: 1 }], min: 6, max: 9, pay: 32, ask: 'My brother gets married on the ferry. Pink, white and green, and big enough for the back row!', notes: ['To both of you', 'Hold on to each other, it rocks'], thanks: ['Both of them will read it at the same time. They do everything at the same time.', 'It does rock. It is a very good card.'] },
  { id: 'sleep', from: 5, wants: [{ tint: 'purple', n: 3 }], no: 'red', min: 4, max: 6, pay: 26, ask: 'I count myself to sleep and always miscount. They say lavender helps. Three, and nothing red.', notes: ['Sleep well', 'Ninety-nine sheep, all present'], thanks: ['I feel sleepy already.', 'All of them? Then I can stop counting!'] },
  { id: 'sea', from: 8, wants: [{ tint: 'blue', n: 3 }, { tint: 'white', n: 1 }], min: 4, max: 7, pay: 32, ask: 'My sister lives by the sea and misses it when she is here. Something blue, with a little foam on it.', notes: ['The tide is in', 'Bring a towel'], thanks: ['Blue with foam. She will hear the gulls.', 'She will laugh. Then she will really bring one.'] },
  { id: 'just', from: 6, wants: [{ tint: 'purple', n: 2 }, { tint: 'yellow', n: 2 }], min: 4, max: 8, pay: 28, ask: 'No reason at all! Purple and yellow, because they look good together. Like us.', notes: ['No reason', 'You looked like you needed flowers'], thanks: ['The best reason there is.', 'Everybody does, really.'] },
];
export const COLOUR: Record<Tint, string> = { yellow: 'yellow', white: 'white', green: 'green', red: 'red', pink: 'pink', purple: 'purple', blue: 'blue' };
/** A shift is this many bouquets. */
export const BUNCHES = 3;
export const BOWS: { name: string; color: string }[] = [
  { name: 'Red', color: '#ee5f52' }, { name: 'Pink', color: '#ff8fb4' }, { name: 'Blue', color: '#5a9fd0' }, { name: 'Green', color: '#6db36a' }, { name: 'Violet', color: '#9a78cf' },
];
export const PAPERS = ['#fff3dc', '#ffe0e8', '#dff0ea', '#e6e2fa'];

/** What somebody says who sees it for the first time in their own paws. */
export const LOOKS: Partial<Record<NpcId, string>> = {
  mouse: 'One hand! Look, one hand! And I can still see over it.', duck: 'Hold still, all of you. Perfect.', bear: 'Hm. It smells like my grandmother\'s hallway. That is good.',
  pig: 'I could almost eat it. I will not. Almost.', fox: 'Well built. Good balance, no wobble.', sheep: 'So many textures! I want to knit it.', dog: 'I will steer with one paw all the way home.',
  frog: 'Oh. Oh! It hums.', raccoon: 'This one I deliver myself.',
};

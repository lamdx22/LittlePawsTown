// The language the game speaks. The sources say everything in English; a translation is a list from the English words to the
// others, and every part of the game keeps its own in the `vi.ts` beside it. Whatever goes through `el` is looked up by itself.
// A sentence with something put into it is written phrase`Chapter ${n}`; its key in the list is 'Chapter {0}'. A translation may
// change the order and leave something out; {0~} puts it in with a small first letter.
// `npm run check` (tools/check-words.mjs) finds words that nobody has translated.
import { slice, touch } from './save';

export type Words = Readonly<Record<string, string>>;
export const TONGUES = { en: 'English', vi: 'Tiếng Việt' } as const;
export type Tongue = keyof typeof TONGUES;

/** Empty until the player chooses: then the game speaks as their device does. */
const saved = slice('tongue', () => ({ id: '' as Tongue | '' }), { keep: true });
const books: Record<Tongue, Map<string, string>> = { en: new Map(), vi: new Map() };
/** Names of people stay what they are. */
const called = new Set<string>(['Little Paws Town']);
/** `?lang=vi` asks for a language, whatever was chosen. */
const asked = new URLSearchParams(location.search).get('lang') ?? '';
const known = (id: string): id is Tongue => id in TONGUES;
const wanted = (): Tongue => (known(asked) ? asked : saved.id || (navigator.language.startsWith('vi') ? 'vi' : 'en'));

let now = wanted();
document.documentElement.lang = now;
export const tongue = (): Tongue => now;

/** A part of the game brings its words. */
export function teach(words: Partial<Record<Tongue, Words>>): void {
  for (const id of Object.keys(words) as Tongue[]) for (const [k, v] of Object.entries(words[id]!)) books[id].set(k, v);
}
export function names(list: readonly string[]): void { for (const n of list) called.add(n); }

/** What was looked for in vain; for tests. */
export const missing = new Set<string>();
function find(text: string): string | undefined {
  const s = text.trim(), found = books[now].get(s);
  // what is said already has no accents either, now and then
  if (found === undefined && !missing.has(s) && /[a-z]{2}/i.test(s) && !/[^\x00-\x7f–—‘’“”…·×]/.test(s) && !called.has(s) && ![...books[now].values()].includes(s)) missing.add(s);
  // the spaces around it belong to the sentence it stands in
  return found === undefined ? undefined : text.replace(s, () => found);
}

/** How to say again, in another language, what was said lately; and what was said while the game was put together, before anybody
 * had brought a word: that is kept for good. */
const said = new Map<string, () => string>(), early = new Map<string, () => string>();
let ready = false;
function keep(out: string, again: () => string): string {
  if (!ready) { early.set(out, again); return out; }
  if (said.size > 600) said.delete(said.keys().next().value!);
  said.set(out, again);
  return out;
}
/** The same words in the language of the player. */
export function tr(text: string): string {
  if (now === 'en') return text;
  // a sentence that was put together before
  const again = said.get(text) ?? early.get(text);
  if (again) return again();
  const found = find(text);
  return found === undefined || found === text ? text : keep(found, () => tr(text));
}
const small = (s: string): string => s && s[0].toLowerCase() + s.slice(1);
/** Something put into a sentence. "carrot" is found as "Carrot", and stays small. */
function part(v: string | number): string {
  if (typeof v === 'number') return `${v}`;
  const again = said.get(v) ?? early.get(v);
  if (again) return again();
  if (now === 'en') return v;
  const big = /^[a-z]/.test(v) && !books[now].has(v) && books[now].get(v[0].toUpperCase() + v.slice(1));
  return big ? small(big) : find(v) ?? v;
}
/** The key of a sentence; `bare`: there is no word in it, only what is put in. */
const keys = new WeakMap<TemplateStringsArray, { text: string; bare: boolean }>();
/** A sentence with something in it: phrase`You need ${n} more coins`. */
export function phrase(parts: TemplateStringsArray, ...values: (string | number)[]): string {
  let key = keys.get(parts);
  if (!key) keys.set(parts, key = { text: parts.reduce((s, p, i) => `${s}{${i - 1}}${p}`), bare: !/[a-z]/i.test(parts.join('')) });
  const { text, bare } = key;
  const say = (): string => ((now !== 'en' && !bare && find(text)) || text).replace(/\{(\d)(~?)\}/g, (_, i: string, low: string) => (low ? small : String)(part(values[+i])));
  const out = say();
  // a sentence that is nothing but what was put into it would be its own explanation
  return values.includes(out) ? out : keep(out, say);
}

// ───────── on the screen ─────────
const spoken = new WeakMap<Node, () => string>();
const labels = new WeakMap<Element, Map<string, () => string>>();
const meaning = (text: string): (() => string) => said.get(text) ?? early.get(text) ?? (() => tr(text));
/** Words for the page, which change along with the language. */
export function words(text: string): Text {
  const f = meaning(text), n = document.createTextNode(f());
  spoken.set(n, f);
  return n;
}
/** The same for what a screen reader says, and for what shows under a mouse. */
export function name(e: Element, attr: string, text: string): void {
  const f = meaning(text);
  (labels.get(e) ?? labels.set(e, new Map()).get(e)!).set(attr, f);
  e.setAttribute(attr, f());
}

/** Called after the language has changed, by whoever draws words in a way of their own. */
export const onTongue = new Set<() => void>();
function speak(id: Tongue): void {
  now = id;
  document.documentElement.lang = id;
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  while (walk.nextNode()) {
    const n = walk.currentNode, f = spoken.get(n);
    if (f) n.nodeValue = f();
    labels.get(n as Element)?.forEach((g, attr) => (n as Element).setAttribute(attr, g()));
  }
  for (const f of onTongue) f();
}
/** Every part has brought its words, and the save was read: it may know which language the player likes. */
export function settle(): void { ready = true; missing.clear(); speak(wanted()); }
export function choose(id: Tongue): void { saved.id = id; touch(); if (id !== now) speak(id); }

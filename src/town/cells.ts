// The boxes and rows the panels are made of.
import { coin, el, icon } from '../core/ui';
import { label } from './items';

/** An item with its count; a button when `onclick` is given. */
export const cell = (id: string, n: number, onclick?: () => void, note?: string): HTMLElement =>
  el(onclick ? 'button' : 'div', { class: 'cell', ...(onclick ? { onclick } : {}), title: label(id) }, icon(id), el('span', {}, note ?? label(id)), el('span', { class: 'n' }, `${n}`));

type Kid = Node | string | null | false | undefined;
const words = (name: string, text: Kid | string[]): HTMLElement => el('div', {}, el('b', {}, name), ...(Array.isArray(text) ? text : [text]).map((t) => (t ? (typeof t === 'string' ? el('small', {}, t) : t) : null)));
/** Picture, name, a few words, and what to press. Rows stand together in a `.list`. */
export const row = (img: string, name: string, text: Kid | string[], ...buttons: Kid[]): HTMLElement =>
  el('div', { class: 'item' }, icon(img), words(name, text), el('div', { class: 'row' }, ...buttons));
/** A row that leads somewhere: all of it is the button. `end` stands at its right: a number, say. */
export const link = (img: string | HTMLElement, name: string, text: Kid, run: () => void, end?: Kid): HTMLElement =>
  el('button', { class: 'item link', onclick: run }, typeof img === 'string' ? icon(img) : img, words(name, text), el('span', { class: 'row' }, end));
/** Something that is over and done with. */
export const tick = (): HTMLElement => el('i', { class: 'done', role: 'img', 'aria-label': 'Done' });
/** A little house in the colour of a district, in place of a picture. */
export const roof = (color: string): HTMLElement => el('i', { class: 'roof', style: `--c:${color}` });
/** So many coins, between words. */
export const coins = (n: number | string): HTMLElement => el('span', {}, coin(), ` ${n}`);

// The boxes and rows the panels are made of.
import { el, icon } from '../core/ui';
import { label } from './items';

/** An item with its count; a button when `onclick` is given. */
export const cell = (id: string, n: number, onclick?: () => void, note?: string): HTMLElement =>
  el(onclick ? 'button' : 'div', { class: 'cell', ...(onclick ? { onclick } : {}), title: label(id) }, icon(id), el('span', {}, note ?? label(id)), el('span', { class: 'n' }, `${n}`));

/** Picture, name, a few words, and what to press. */
export const row = (img: string, name: string, text: string | string[], ...buttons: HTMLElement[]): HTMLElement =>
  el('div', { class: 'item' }, icon(img), el('div', {}, el('b', {}, name), ...[text].flat().map((t) => el('small', {}, t))), el('div', { class: 'row' }, ...buttons));

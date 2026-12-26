// DOM helpers: the HUD, floating words over the 3D world, panels. What a panel says and does lives in the module that opens it.
import * as THREE from 'three';
import { TONGUES, choose, name, tongue, tr, words } from './words';
import type { Tongue } from './words';
import './ui.css';

type Attrs = Record<string, unknown>;
/** An element. Its words come out in the language of the player; `translate: 'no'` leaves them as they are. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: (Node | string | null | false | undefined)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag), own = attrs.translate === 'no';
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = String(v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'style') e.setAttribute('style', String(v));
    else if (typeof v === 'boolean') e.toggleAttribute(k, v);
    else if ((k === 'aria-label' || k === 'title' || (k === 'alt' && v)) && !own) name(e, k, String(v));
    else e.setAttribute(k, String(v));
  }
  for (const c of kids) if (c) e.append(typeof c === 'string' && !own ? words(c) : c);
  return e;
}
export const coin = (): HTMLElement => el('span', { class: 'coin' });

export const root = el('div', { id: 'ui' });
export const world = el('div');
export const hudLayer = el('div');
root.append(world, hudLayer);

/** Pictures of the models, drawn once at start-up. */
export const icons: Record<string, string> = {};
export const icon = (id: string): HTMLImageElement => el('img', { src: icons[id] ?? '', alt: '', draggable: 'false' });

// ───────── floating words ─────────
interface Tag { e: HTMLElement; at: THREE.Vector3; life: number }
const tags = new Set<Tag>();
const v = new THREE.Vector3();
export function tag(e: HTMLElement, at: THREE.Vector3, life = Infinity): Tag {
  const w = el('div', { class: 'tag' }, e);
  const t = { e: w, at, life };
  world.append(w);
  tags.add(t);
  return t;
}
export function untag(t: Tag | null | undefined): void { if (t && tags.delete(t)) t.e.remove(); }
export type { Tag };
export function placeTags(cam: THREE.Camera, dt: number): void {
  const w = innerWidth, h = innerHeight;
  for (const t of tags) {
    t.life -= dt;
    if (t.life <= 0) { untag(t); continue; }
    v.copy(t.at).project(cam);
    const off = v.z > 1 || Math.abs(v.x) > 1.25 || Math.abs(v.y) > 1.3;
    t.e.style.visibility = off ? 'hidden' : '';
    if (!off) t.e.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
  }
}
export function fly(text: string, at: THREE.Vector3, img?: string | HTMLElement): void {
  const p = at.clone();
  p.y += 1.7;
  tag(el('div', { class: 'fly' }, typeof img === 'string' ? icon(img) : img, text), p, 1.25);
}

/** English or Vietnamese? Each language is called by its own name, so that everybody finds theirs. */
export function tongues(chosen?: () => void): HTMLElement {
  const all = (Object.keys(TONGUES) as Tongue[]).map((id) => el('button', { role: 'radio', lang: id, translate: 'no', onclick: () => { choose(id); mark(); chosen?.(); } }, TONGUES[id]));
  const mark = (): void => { for (const b of all) b.setAttribute('aria-checked', `${b.lang === tongue()}`); };
  mark();
  return el('div', { class: 'tongues', role: 'radiogroup', 'aria-label': 'Language' }, ...all);
}

let toastEl: HTMLElement | null = null;
let toastTimer = 0;
export function toast(text: string, ms = 2400): void {
  toastEl?.remove();
  clearTimeout(toastTimer);
  toastEl = el('div', { class: 'toast', role: 'status' }, text);
  hudLayer.append(toastEl);
  toastTimer = window.setTimeout(() => toastEl?.remove(), ms);
}
/** A vine with flowers, drawn under the big title. */
export const GARLAND = ((): string => {
  const flower = (x: number, y: number, r: number, c: string): string => Array.from({ length: 6 }, (_, i) => `<ellipse cx="${x}" cy="${y - r}" rx="${r * 0.52}" ry="${r * 0.8}" fill="${c}" transform="rotate(${i * 60} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#ffd34d"/>`;
  const leaf = (x: number, y: number, a: number): string => `<path d="M0 0q8-9 17 0q-9 8-17 0" fill="#a8d65c" transform="translate(${x} ${y}) rotate(${a})"/>`;
  const vine = 'M12 20C40 44 78 6 118 26S180 40 200 28S262 6 282 26S360 44 388 20';
  return `<svg viewBox="0 0 400 56"><path d="${vine}" fill="none" stroke="#fffdf4" stroke-width="9" stroke-linecap="round"/><path d="${vine}" fill="none" stroke="#7bb23c" stroke-width="4" stroke-linecap="round"/>`
    + [[52, 29, 40], [92, 18, -50], [150, 34, 50], [236, 24, -45], [300, 31, 40], [344, 32, -40]].map(([x, y, a]) => leaf(x, y, a)).join('')
    + flower(200, 28, 15, '#ffffff') + flower(118, 26, 10, '#ff9fbd') + flower(282, 26, 10, '#ff9fbd') + flower(66, 25, 7, '#c3abff') + flower(334, 28, 7, '#c3abff') + '</svg>';
})();
let titleEl: HTMLElement | null = null;
export function title(small: string, big: string, line: string): void {
  titleEl?.remove();
  const vine = el('i', { class: 'garland' });
  vine.innerHTML = GARLAND;
  titleEl = el('div', { class: 'title' }, el('small', {}, small), el('strong', {}, big), vine, el('span', {}, line));
  const e = titleEl;
  e.addEventListener('animationend', () => e.remove());
  hudLayer.append(e);
}
export function clearTitle(): void { titleEl?.remove(); toastEl?.remove(); }

// ───────── panels ─────────
let veil: HTMLElement | null = null;
let closed: (() => void) | undefined;
export const panelOpen = (): boolean => !!veil;
export function closePanel(): void {
  veil?.remove();
  veil = null;
  const f = closed;
  closed = undefined;
  f?.();
}
export interface PanelLook {
  /** no way out but the buttons on the page */
  fixed?: boolean;
  wide?: boolean;
  /** the one picture the page is about, by its icon id */
  img?: string | (() => string);
  /** a hint of colour at the top, as a CSS colour or one of the kit's variables: `var(--leaf)` */
  tone?: string;
  /** one line under the heading: what this page is for, or how things stand */
  sub?: string | (() => Node | string);
  /** something can be bought here: the purse stays in sight */
  spend?: boolean;
  /** What to do here, always in sight at the foot of the page. One of them may be a `main` button. */
  foot?: (redraw: () => void) => (HTMLElement | null | false | undefined)[];
  onClose?: () => void;
}
const said = <T>(v: T | (() => T)): T => (typeof v === 'function' ? (v as () => T)() : v);
/** `draw` fills the body. It, the heading and the foot are drawn again by the returned function after something changes. */
export function openPanel(heading: string | (() => string), draw: (body: HTMLElement, redraw: () => void) => void, opts: PanelLook = {}): () => void {
  closePanel();
  closed = opts.onClose;
  const head = el('header'), body = el('div', { class: 'body' }), foot = el('div', { class: 'foot' });
  const panel = el('div', { class: opts.wide ? 'panel wide' : 'panel', role: 'dialog', style: opts.tone ? `--tone:${opts.tone}` : '' }, head, body);
  const redraw = (): void => {
    const y = body.scrollTop, called = said(heading), img = said(opts.img), sub = opts.sub && said<Node | string>(opts.sub);
    panel.setAttribute('aria-label', tr(called));
    head.replaceChildren(...[img && icons[img] ? icon(img) : null, el('h1', {}, called), sub ? el('div', { class: 'sub' }, sub) : null, opts.fixed ? null : el('button', { class: 'x', 'aria-label': 'Close', onclick: closePanel }, '✕')].filter((e) => e !== null));
    body.replaceChildren();
    draw(body, redraw);
    body.scrollTop = y;
    const buttons = (opts.foot?.(redraw) ?? []).filter((e): e is HTMLElement => !!e);
    foot.replaceChildren(...buttons);
    if (buttons.length) panel.append(foot); else foot.remove();
  };
  veil = el('div', { class: opts.spend ? 'veil spend' : 'veil' }, panel);
  // The touch that opened the panel ends with a click, and that click lands on whatever is under the finger by then:
  // ignore clicks until a press has begun on the panel itself (a click from the keyboard or a script has detail 0).
  let pressed: EventTarget | null = null;
  veil.addEventListener('pointerdown', (e) => { pressed = e.target; }, true);
  veil.addEventListener('click', (e) => { if (!pressed && e.detail > 0) { e.stopPropagation(); e.preventDefault(); } }, true);
  if (!opts.fixed) veil.addEventListener('click', (e) => { if (e.target === e.currentTarget && pressed === e.currentTarget) closePanel(); });
  hudLayer.append(veil);
  redraw();
  return redraw;
}
export const button = (label: string | Node, onclick: () => void, cls = '', disabled = false): HTMLButtonElement =>
  el('button', { class: `btn ${cls}`, onclick, disabled }, label);
export const price = (n: number): HTMLElement => el('span', {}, coin(), ` ${n}`);

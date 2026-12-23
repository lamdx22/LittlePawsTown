// DOM helpers: the HUD, floating words over the 3D world, panels. What a panel says and does lives in the module that opens it.
import * as THREE from 'three';
import './ui.css';

type Attrs = Record<string, unknown>;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: (Node | string | null | false | undefined)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = String(v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'style') e.setAttribute('style', String(v));
    else if (typeof v === 'boolean') e.toggleAttribute(k, v);
    else e.setAttribute(k, String(v));
  }
  for (const c of kids) if (c) e.append(c);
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

let toastEl: HTMLElement | null = null;
let toastTimer = 0;
export function toast(text: string, ms = 2400): void {
  toastEl?.remove();
  clearTimeout(toastTimer);
  toastEl = el('div', { class: 'toast', role: 'status' }, text);
  hudLayer.append(toastEl);
  toastTimer = window.setTimeout(() => toastEl?.remove(), ms);
}
let titleEl: HTMLElement | null = null;
export function title(small: string, big: string, line: string): void {
  titleEl?.remove();
  titleEl = el('div', { class: 'title' }, el('small', {}, small), el('strong', {}, big), el('span', {}, line));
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
/** `draw` fills the body and is called again by the returned function after something changes. */
export function openPanel(heading: string, draw: (body: HTMLElement, redraw: () => void) => void, opts: { fixed?: boolean; onClose?: () => void } = {}): () => void {
  closePanel();
  closed = opts.onClose;
  const body = el('div', { class: 'body' });
  const redraw = (): void => {
    const y = body.scrollTop;
    body.replaceChildren();
    draw(body, redraw);
    body.scrollTop = y;
  };
  const panel = el('div', { class: 'panel', role: 'dialog', 'aria-label': heading },
    el('header', {}, el('h1', {}, heading), !opts.fixed && el('button', { class: 'x', 'aria-label': 'Close', onclick: closePanel }, '✕')), body);
  veil = el('div', { class: 'veil' }, panel);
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

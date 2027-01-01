// The frame of the screen: a corner for what modules want to show, the round tools, and the action button.
import * as THREE from 'three';
import { sfx, unlock } from './audio';
import { currentMode, flow, leaveMode } from './flow';
import { miniOpen } from './mini';
import { control, isBusy, primary, reach } from './player';
import { el, hudLayer, icon, panelOpen, root } from './ui';
import { onTongue } from './words';
import { floor, scene } from './world';

/** Top left: modules append their own boxes. */
export const corner = el('div', { class: 'hud' });
const tools = el('div', { class: 'tools' });
/** Top right: where one is and what time it is, and the tools. */
export const dial = el('div', { class: 'dial' });
export const side = el('div', { class: 'side' }, dial, tools);
const actBox = el('div', { class: 'act' });
hudLayer.append(corner, side, actBox);
document.body.append(root);

/** Leave what the player is in the middle of and open something, if the game is in a state for it. */
export function openFromHud(open: () => void): void {
  unlock();
  if (!flow.playing || flow.paused || miniOpen()) return;
  leaveMode();
  sfx('tap');
  open();
}
/** A button at the top right; `img` is an icon that exists by now. The class `new` puts a dot on it, `on` lights it up. */
export function addTool(name: string, img: string, open: () => void): HTMLElement {
  const b = el('button', { class: 'tool', 'aria-label': name, onclick: () => openFromHud(open) }, icon(img));
  tools.append(b);
  return b;
}

/** A button that acts the moment it is touched, and still answers a keyboard or a screen reader. */
export function quick(cls: string, name: string, run: (touched: boolean) => void, ...kids: (Node | string)[]): HTMLElement {
  return el('button', {
    class: cls, 'aria-label': name,
    onpointerdown: (e: Event) => { e.preventDefault(); unlock(); if (!flow.paused) run(true); },
    onclick: (e: MouseEvent) => { if (e.detail === 0 && !flow.paused) run(false); },
  }, ...kids);
}
function big(img: string, text: string, off = false): HTMLElement {
  return quick(`go${off ? ' off' : ''}`, text, (touched) => { control.holding = touched && !currentMode(); primary(); }, el('span', { class: 'ic' }, icon(img)), text);
}

let sig = '';
/** Draw the action button again even if nothing about it changed. */
export function redrawActs(): void { sig = ''; }
onTongue.add(redrawActs);
export function drawActs(): void {
  const hidden = !flow.playing || panelOpen() || miniOpen();
  const m = hidden ? null : currentMode();
  if (!hidden && !m && isBusy()) return;
  const b = m?.button();
  const acts = hidden || m ? [] : reach();
  const extra = b ? b.extra : acts[0]?.extra;
  const now = JSON.stringify([m?.id, b?.img, b?.text, b?.off, extra?.sig, acts.map((a) => [a.key, a.img, a.text, a.off])]);
  if (now === sig) return;
  sig = now;
  actBox.replaceChildren();
  if (extra) actBox.append(extra.draw());
  if (b) actBox.append(big(b.img, b.text, b.off));
  if (acts[1]) actBox.append(quick('btn plain', acts[1].text, () => acts[1].run(), icon(acts[1].img), acts[1].text));
  if (acts[0]) actBox.append(big(acts[0].img, acts[0].text, acts[0].off));
}

// a ring under what the button will touch
const ring = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.62, 36), new THREE.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0.85, depthWrite: false }));
ring.rotation.x = -Math.PI / 2;
export function initHud(): void { scene.add(ring); }
export function drawRing(): void {
  const a = reach()[0];
  ring.visible = !!a && !a.off;
  if (!a) return;
  ring.position.set(a.at.x, a.tile ? 0.2 : floor(a.at.x, a.at.z) + 0.04, a.at.z);
  ring.scale.setScalar((a.tile ? 1.45 : 1) + Math.sin(flow.now * 5) * 0.04);
}

// The memory book: the picture from the platform, and the bouquets and cakes that went out of the player's paws.
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import type { GameModule } from '../../core/module';
import { el, icon, icons, openPanel } from '../../core/ui';
import { snap, snapNow } from '../../core/view';
import { buildBouquet, buildCake, clockSays, made } from '../../town/made';
import type { Bouquet, Cake } from '../../town/made';
import { menuParts, roomThings } from '../../town/slots';
import { vi } from './vi';
import './style.css';
import { phrase } from '../../core/words';

/** `id`: where its picture is kept once it was drawn. */
interface Page { id: string; name: string; text: string; build?(): THREE.Object3D; photo?: string }

const bouquet = (b: Bouquet, extra = ''): Page => ({
  id: `made_${JSON.stringify(b)}`, name: b.for ? phrase`A bouquet for ${b.for}` : 'A bouquet', text: b.note ? phrase`“${b.note}”` : extra || 'Without a card. The flowers said it all.', build: () => buildBouquet(b),
});
const cake = (c: Cake, extra = ''): Page => ({
  id: `made_${JSON.stringify(c)}`, name: c.for ? phrase`A cake for ${c.for}` : 'A cake', text: c.time !== null ? phrase`A clock that says ${clockSays(c.time)}` : extra || 'Not a crumb of it is left', build: () => buildCake(c).g,
});
/** The two for Pip's mum go first, then the newest; one and the same thing is not shown twice. */
function pages(): Page[] {
  const all: Page[] = [];
  if (made.photo) all.push({ id: 'made_photo', name: 'Four minutes', text: 'Everybody at the station, the day Pip\'s mum came', photo: made.photo });
  if (made.bouquet) all.push(bouquet(made.bouquet));
  if (made.cake) all.push(cake(made.cake));
  const b = [...made.bouquets].reverse().map((q) => bouquet(q)), c = [...made.cakes].reverse().map((q) => cake(q));
  for (let i = 0; i < Math.max(b.length, c.length); i++) all.push(...[b[i], c[i]].filter((p) => p));
  return all.filter((p, i) => all.findIndex((q) => q.id === p.id) === i);
}

/** Pictures still to be drawn: one a frame, so that the page opens at once. */
let todo: { p: Page; img: HTMLImageElement }[] = [];
function picture(p: Page): HTMLElement {
  if (p.photo) return el('img', { src: p.photo, alt: '' });
  if (icons[p.id]) return icon(p.id);
  const img = el('img', { alt: '', class: 'blank' }) as HTMLImageElement;
  todo.push({ p, img });
  return img;
}
function drawNext(): void {
  const t = todo.shift();
  if (!t) return;
  if (!t.img.isConnected) return;
  if (!icons[t.p.id]) snapNow(t.p.id, t.p.build!(), 0.25, t.p.id.includes('"stems"') ? 0.5 : 0.62);
  t.img.src = icons[t.p.id];
  t.img.classList.remove('blank');
}

function openBook(): void {
  const all = pages();
  let at = 0;
  openPanel('Memory book', (b, redraw) => {
    const p = all[at];
    todo = [];
    b.append(
      el('figure', { class: p.photo ? 'memory photo' : 'memory' }, picture(p), el('figcaption', {}, el('b', {}, p.name), el('span', {}, p.text))),
      all.length > 1 && el('div', { class: 'shelf' }, ...all.map((q, i) => el('button', { class: i === at ? 'cell on' : 'cell', 'aria-label': q.name, 'aria-pressed': `${i === at}`, onclick: () => { at = i; sfx('page'); redraw(); } }, picture(q)))) || '');
  }, { img: 'memories', tone: 'var(--gold)', sub: 'What went out of your paws' });
}

const any = (): boolean => !!(made.photo || made.bouquet || made.cake || made.bouquets.length || made.cakes.length);
/** The photograph from the platform, in the frame over the shelf at home. */
let print: { of: string; map: THREE.Texture } | null = null;
function framed(): THREE.Object3D[] {
  if (!made.photo) return [];
  if (print?.of !== made.photo) {
    print?.map.dispose();
    print = { of: made.photo, map: new THREE.TextureLoader().load(made.photo) };
    print.map.colorSpace = THREE.SRGBColorSpace;
  }
  return [new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.31), new THREE.MeshBasicMaterial({ map: print.map }))];
}

export const memoriesModule: GameModule = {
  id: 'memories',
  words: { vi },
  icons() {
    const g = new THREE.Group(), c = buildCake({ icing: 'berry', time: null, for: '', bits: [['strawberry', 0, 0.1], ['strawberry', -0.12, -0.06], ['strawberry', 0.12, -0.06]] }).g, f = buildBouquet({ stems: [['mum', 0], ['daisy', 1], ['sun', 2], ['fern', 3], ['daisy', 4]], wrap: '#cfe6f7', bow: '#ee5f52', note: '', turn: 0, for: '' });
    c.position.set(-0.16, 0, 0.12);
    f.position.set(0.24, 0, -0.1);
    f.rotation.z = -0.2;
    f.scale.setScalar(1.15);
    g.add(c, f);
    snap('memories', g, 0.2, 0.35);
  },
  init() {
    menuParts.add(() => ({ pages: any() ? [{ img: 'memories', name: 'Memory book', open: openBook }] : [] }));
    roomThings.add({ spot: 'wall', name: 'Memory book', shown: any, open: openBook, models: framed });
  },
  tick() { drawNext(); },
};

// The menu: the sound, the language, and whatever other modules put there.
import { hasModel } from '../../core/assets';
import { setSound, sfx } from '../../core/audio';
import { addTool } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { slice, touch } from '../../core/save';
import { button, closePanel, el, icons, openPanel, tongues } from '../../core/ui';
import { shot } from '../../core/view';
import { link } from '../../town/cells';
import { menuParts } from '../../town/slots';
import { vi } from './vi';
import './style.css';

const BARS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g fill="#8a5a36"><rect x="12" y="15" width="40" height="8.500" rx="4.250"/><rect x="12" y="28" width="40" height="8.500" rx="4.250"/><rect x="12" y="41" width="40" height="8.500" rx="4.250"/></g></svg>';
const settings = slice('settings', () => ({ sound: true }), { keep: true });

function openMenu(): void {
  const parts = menuParts.all().map((f) => f());
  const switches = [{ name: 'Sound', on: () => settings.sound, flip: () => { settings.sound = !settings.sound; touch(); setSound(settings.sound); } }, ...parts.flatMap((p) => p.switches ?? [])];
  const pages = parts.flatMap((p) => p.pages ?? []);
  openPanel('Little Paws Town', (b, redraw) => {
    b.append(...[
      ...parts.map((p) => p.top?.()),
      pages.length > 0 && el('div', { class: 'list' }, ...pages.map((p) => link(p.img, p.name, '', () => { sfx('tap'); p.open(); }))),
      el('div', { class: 'list flips' }, ...switches.map((w) => el('button', { class: 'item flip', role: 'switch', 'aria-checked': `${w.on()}`, onclick: () => { w.flip(); sfx('tap'); redraw(); } }, el('b', {}, w.name), el('i', { class: 'switch' })))),
      el('div', { class: 'speaks' }, tongues(() => { sfx('tap'); redraw(); })),
      ...parts.flatMap((p) => { const n = p.note?.(); return n ? [el('p', { class: 'aside-note' }, n)] : []; }),
      el('div', { class: 'foot' }, ...parts.flatMap((p) => p.buttons?.(redraw) ?? [])),
    ].filter((e) => !!e));
  }, { img: 'face_cat', sub: () => parts.map((p) => p.text?.() ?? '').join(''), foot: () => [button('Keep playing', closePanel, 'main')] });
}

export const menuModule: GameModule = {
  id: 'menu',
  words: { vi },
  icons() {
    shot('face_cat', ['head', 'eyes', 'body', 'armL', 'armR'].map((p) => `cat_${p}`).filter(hasModel), 0.25, 0.08);
    icons.menu = `data:image/svg+xml,${encodeURIComponent(BARS)}`;
  },
  init() { addTool('Menu', 'menu', openMenu); },
  reset() { setSound(settings.sound); },
};

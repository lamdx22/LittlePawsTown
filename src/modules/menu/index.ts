// The menu: the sound, and whatever other modules put there.
import { setSound, sfx } from '../../core/audio';
import { addTool } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { slice, touch } from '../../core/save';
import { button, closePanel, el, openPanel } from '../../core/ui';
import { menuParts } from '../../town/slots';

const BARS = 'M4 5.500h16a1.400 1.400 0 010 2.800H4a1.400 1.400 0 010-2.800zm0 5.100h16a1.400 1.400 0 010 2.800H4a1.400 1.400 0 010-2.800zm0 5.100h16a1.400 1.400 0 010 2.800H4a1.400 1.400 0 010-2.800z';
const settings = slice('settings', () => ({ sound: true }), { keep: true });

function openMenu(): void {
  const parts = menuParts.all().map((f) => f());
  openPanel('Little Paws Town', (b, redraw) => {
    const flip = (): void => { settings.sound = !settings.sound; touch(); setSound(settings.sound); sfx('tap'); redraw(); };
    b.append(
      ...parts.flatMap((p) => (p.text ? [el('p', {}, p.text())] : [])),
      el('p', {}, el('small', {}, 'Drag anywhere to walk, or tap where you want to go. On a keyboard: arrows or WASD, and Space to act.')),
      el('div', { class: 'foot' }, button(settings.sound ? 'Sound: on' : 'Sound: off', flip, 'plain'), ...parts.flatMap((p) => p.buttons?.(redraw) ?? []), button('Keep playing', closePanel)),
      ...parts.flatMap((p) => { const n = p.note?.(); return n ? [el('p', { class: 'end' }, n)] : []; }));
  });
}

export const menuModule: GameModule = {
  id: 'menu',
  init() { addTool('Menu', BARS, openMenu); },
  reset() { setSound(settings.sound); },
};

// The player's own face, as a picture for buttons and pages, whoever they chose to be (the hero module keeps that).
import { hasModel, inOtherClothes } from '../core/assets';
import { me } from '../core/player';
import { icons } from '../core/ui';
import { shotNow } from '../core/view';

/** The name of the picture in `icons`; it is drawn when somebody asks for it first. */
export function portrait(kind = me.kind, turn = me.turn): string {
  const id = `face_${kind}${turn ? `_${Math.round(turn * 100)}` : ''}`;
  if (!icons[id]) shotNow(id, ['head', 'eyes', 'body', 'armL', 'armR'].map((p) => `${kind}_${p}`).filter(hasModel), 0.25, 0.08, (p) => inOtherClothes(p, p.endsWith('_head') ? 0 : turn));
  return id;
}

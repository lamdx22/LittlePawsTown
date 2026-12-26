// How much the neighbours like the player.
import { sfx } from '../core/audio';
import { slice, touch } from '../core/save';
import { toast } from '../core/ui';
import { NPCS } from './people';
import type { NpcId } from './people';
import { isOn } from './week';
import { phrase } from '../core/words';

const POINTS_PER_HEART = 4;
export const MAX_HEARTS = 5;
const points = slice('friends', (): Partial<Record<NpcId, number>> => ({}));

export const hearts = (id: NpcId): number => Math.min(MAX_HEARTS, Math.floor((points[id] ?? 0) / POINTS_PER_HEART));
export function befriend(id: NpcId, n: number): void {
  const before = hearts(id);
  points[id] = Math.min(MAX_HEARTS * POINTS_PER_HEART, (points[id] ?? 0) + n * (isOn('picnic') ? 2 : 1));
  touch();
  if (hearts(id) > before) { sfx('heart'); toast(phrase`${NPCS[id].name} likes you more: ${hearts(id)} ${hearts(id) === 1 ? 'heart' : 'hearts'}`); }
}

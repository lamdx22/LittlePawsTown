// What the town itself brings, before any gameplay: pictures of the goods, and the neighbours in the street.
import type { GameModule } from '../core/module';
import { shot } from '../core/view';
import { folkService } from './folk';
import { ITEM_IDS } from './items';
import { todayService } from './today';
import { vi } from './vi';

const itemsService: GameModule = {
  id: 'items',
  words: { vi },
  icons() { for (const i of ITEM_IDS) shot(i, [`item_${i}`], 0.35, 0.5); },
};
export const TOWN: GameModule[] = [itemsService, todayService, folkService];

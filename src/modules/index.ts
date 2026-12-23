// Every piece of gameplay, in the order they start and are asked for things.
// Adding one: write its folder, add it here. Taking one out: remove its line. No other file has to change.
import type { GameModule } from '../core/module';
import { bagModule } from './bag';
import { chaptersModule } from './chapters';
import { decorModule } from './decor';
import { farmModule } from './farm';
import { fishingModule } from './fishing';
import { kitchenModule } from './kitchen';
import { mapModule } from './map';
import { menuModule } from './menu';
import { neighboursModule } from './neighbours';
import { ordersModule } from './orders';
import { stallModule } from './stall';
import { storeModule } from './store';
import { tradeModule } from './trade';
import { upgradesModule } from './upgrades';

export const MODULES: GameModule[] = [
  bagModule,
  chaptersModule,
  farmModule,
  stallModule,
  neighboursModule,
  ordersModule,
  storeModule,
  upgradesModule,
  tradeModule,
  kitchenModule,
  fishingModule,
  decorModule,
  mapModule,
  menuModule,
];

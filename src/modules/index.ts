// Every piece of gameplay, in the order they start and are asked for things.
// Adding one: write its folder, add it here. Taking one out: remove its line. No other file has to change.
import type { GameModule } from '../core/module';
import { bagModule } from './bag';
import { ballModule } from './ball';
import { balloonModule } from './balloon';
import { barnyardModule } from './barnyard';
import { benchModule } from './bench';
import { bikeModule } from './bike';
import { cakeModule } from './cake';
import { campfireModule } from './campfire';
import { chaptersModule } from './chapters';
import { citizensModule } from './citizens';
import { cityModule } from './city';
import { clockModule } from './clock';
import { crittersModule } from './critters';
import { dailyModule } from './daily';
import { decorModule } from './decor';
import { farmModule } from './farm';
import { findsModule } from './finds';
import { fishingModule } from './fishing';
import { flowersModule } from './flowers';
import { guideModule } from './guide';
import { heroModule } from './hero';
import { homeModule } from './home';
import { hoopsModule } from './hoops';
import { houseModule } from './house';
import { kitchenModule } from './kitchen';
import { mapModule } from './map';
import { memoriesModule } from './memories';
import { menuModule } from './menu';
import { neighboursModule } from './neighbours';
import { ordersModule } from './orders';
import { reunionModule } from './reunion';
import { rocketsModule } from './rockets';
import { routinesModule } from './routines';
import { seekModule } from './seek';
import { stallModule } from './stall';
import { storeModule } from './store';
import { storyModule } from './story';
import { teaModule } from './tea';
import { toytrainModule } from './toytrain';
import { tradeModule } from './trade';
import { trafficModule } from './traffic';
import { trainModule } from './train';
import { upgradesModule } from './upgrades';
import { welcomeModule } from './welcome';
import { wishtreeModule } from './wishtree';
import { worksModule } from './works';

export const MODULES: GameModule[] = [
  welcomeModule,
  heroModule,
  bagModule,
  clockModule,
  chaptersModule,
  farmModule,
  worksModule,
  barnyardModule,
  houseModule,
  stallModule,
  neighboursModule,
  routinesModule,
  ordersModule,
  storeModule,
  upgradesModule,
  tradeModule,
  kitchenModule,
  fishingModule,
  teaModule,
  flowersModule,
  cakeModule,
  reunionModule,
  decorModule,
  mapModule,
  storyModule,
  memoriesModule,
  dailyModule,
  wishtreeModule,
  findsModule,
  trainModule,
  toytrainModule,
  trafficModule,
  balloonModule,
  cityModule,
  citizensModule,
  bikeModule,
  ballModule,
  crittersModule,
  campfireModule,
  rocketsModule,
  hoopsModule,
  seekModule,
  benchModule,
  homeModule,
  menuModule,
  guideModule,
];

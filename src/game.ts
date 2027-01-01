// Little Paws Town, put together: which modules play, and the FalconGame contract the SDK and Falcon IDE drive.
import { allActs } from './core/acts';
import { boot, pause, resume, whenReady } from './core/app';
import { clock } from './core/clock';
import { currentMode } from './core/flow';
import { miniSet } from './core/mini';
import { modules } from './core/module';
import { goTo, me, primary, reach } from './core/player';
import { flush, slicesByName } from './core/save';
import { camera, renderer } from './core/view';
import { missing, tongue, tr } from './core/words';
import { scene } from './core/world';
import type { FalconGame } from './falcon-game';
import { MODULES } from './modules';
import { chapterCount, events, percent, resumeAt, startChapter, startOver, winChapter } from './modules/chapters';
import { TOWN } from './town';
import { folk, personOf } from './town/folk';
import { fromFirstVersion } from './town/old-save';
import type { NpcId } from './town/people';

const query = new URLSearchParams(location.search);
const testing = import.meta.env.DEV || query.has('mock');

let entered = false;
/** What the SDK and Falcon IDE drive. See falcon-game.ts for every member. */
export const game: FalconGame = {
  getLevelCount: chapterCount,
  startLevel: (index) => whenReady(() => {
    // the first time, go on after a chapter that was already finished, unless a level was asked for
    startChapter(entered || query.has('level') ? index : resumeAt(index));
    entered = true;
  }),
  on: events.on,
  debug: { win: winChapter, lose: startOver },
  pause,
  resume,
  getProgress: percent,
};

// `?off=fishing,decor` plays without some modules, to see that the rest stands on its own (tests only)
void boot([...TOWN, ...MODULES], { off: testing ? query.get('off')?.split(',') : [], olderSaves: fromFirstVersion });

if (testing) {
  // for automated play tests
  Object.assign(window, { __paws: {
    get save() { return slicesByName(); }, flush, get me() { return me; }, get mode() { return currentMode()?.id ?? null; }, folk, clock, goTo, primary, reach, acts: allActs,
    modules: () => modules().map((m) => m.id), info: () => renderer.info.render, scene, camera, get set() { return miniSet(); },
    tr, get tongue() { return tongue(); }, unsaid: () => [...missing],
    screen: (id: NpcId, h: number) => { const q = personOf(id).a.pos.clone().setY(h).project(camera); return [((q.x + 1) / 2) * innerWidth, ((1 - q.y) / 2) * innerHeight]; },
  } });
}

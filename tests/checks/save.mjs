// The save: what the first version of the game wrote, closing and opening, starting a chapter over, and one part that breaks
import { readFileSync } from 'node:fs';
import { ensure, same } from '../player.mjs';

const FIRST = JSON.parse(readFileSync(new URL('../fixtures/first-save.json', import.meta.url), 'utf8'));

export default {
  'a save of the first version': async (t) => {
    const was = FIRST.dev_save.town;
    // written once, before the game looks for it
    const p = await t.open({ off: ['story', 'guide'], before: [(all) => { if (!localStorage.dev_save) for (const [k, v] of Object.entries(all)) localStorage[k] = v; }, { dev_level: FIRST.dev_level, dev_save: JSON.stringify(FIRST.dev_save) }] });
    const s = await p.save();
    same(s.progress.chapter, was.chapter, 'chapter'); same(s.progress.gifts, was.gifts, 'gifts'); same(s.bag, { coins: was.coins, items: was.bag }, 'bag'); same(s.friends, was.hearts, 'hearts');
    same(s.trade.career, was.career, 'trade'); same(s.decor.placed, was.decor, 'decorations'); same(s.upgrades, was.up, 'upgrades'); same(s.settings.sound, was.sound, 'sound');
    same(s.farm.beds.length, was.beds.length, 'beds'); same(s.farm.beds[1].crop, was.beds[1].crop, 'what grows'); ensure(s.farm.beds[1].t >= was.beds[1].t, 'the strawberry shrank');
    ensure(s.stats.sold >= was.stats.sold, 'what was sold is forgotten');
    // starting over goes back to the beginning of that chapter, but leaves the settings alone
    await p.evaluate(() => window.__FALCON_GAME__.debug.lose()); await p.wait(0.4);
    same(await p.evaluate(() => __log.slice(-2)), ['lose', `levelStart${was.chapter}`], 'events');
    same((await p.save('bag')).coins, FIRST.dev_save.townChapterStart.coins, 'coins'); same((await p.save('settings')).sound, false, 'sound afterwards');
  },

  'start a chapter over, close the game, open it': async (t) => {
    let p = await t.open({ off: ['story', 'guide'] });
    await p.grow('carrot');
    await p.press('Menu', '.tools'); await p.press('Sound', '.panel'); await p.press('Start chapter over', '.panel'); await p.press('Yes, start it over', '.panel');
    const s = await p.save();
    same([s.bag.items, s.settings.sound, s.stats.harvest ?? 0], [{ seed_carrot: 6 }, false, 0], 'after starting over'); same(await p.evaluate(() => __log.slice(-2)), ['lose', 'levelStart0'], 'events');
    await p.use('bed0', 'Plant'); await p.press('Water', '.act'); await p.wait(3); await p.close();
    p = await t.open({ context: p.context(), off: ['story', 'guide'] });
    const r = await p.save(); same([r.bag.items.seed_carrot, r.farm.beds.filter(Boolean).length, r.settings.sound], [5, 1, false], 'after opening it again');
    // won, closed on the last page, opened again: the next chapter
    await p.evaluate(() => window.__FALCON_GAME__.debug.win()); await p.wait(0.4); await p.close();
    p = await t.open({ context: p.context(), off: ['story', 'guide'] }); same((await p.save('progress')).chapter, 1, 'chapter (from 0)');
  },

  'one part of the game breaks, the rest goes on': async (t) => {
    t.forgives = true;
    const p = await t.open({ off: ['story', 'guide'] });
    await p.evaluate(() => { __paws.save.bag.items.carrot = 9; __paws.save.farm.beds[0] = { crop: 'nonsense', wet: true, t: 1 }; }); await p.wait(1.5);
    const told = t.errors().length, [x] = await p.where();
    await p.keyboard.down('ArrowRight'); await p.wait(1); await p.keyboard.up('ArrowRight');
    ensure((await p.where())[0] > x + 0.8, 'the cat cannot walk any more');
    await p.sell(); ensure((await p.save('stall')).trays.length > 0, 'the stall is broken, too');
    ensure(told > 0, 'nobody was told about it'); same(t.errors().length, told, 'times it was told');
  },
};

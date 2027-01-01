// The first days: the small jobs with a prize, done one after the other, and left alone by who has played before
import { enter, serve } from '../counter.mjs';
import { ensure, same } from '../player.mjs';

const shown = (p) => p.evaluate(() => { const s = document.querySelector('.strip.tip:not([hidden])'); return s && !document.querySelector('.panel') ? s.querySelector('.job strong')?.textContent ?? '' : ''; });
/** The strip names this job now. */
const asks = (p, title) => p.until((t) => { const s = document.querySelector('.strip.tip:not(.won):not([hidden])'); return s?.querySelector('.job:not([hidden]) strong')?.textContent === t; }, 12, title).catch(async () => same(await shown(p), title, 'the job on the strip'));
const purse = (p) => p.evaluate(() => __paws.save.bag.coins);

export default {
  'a gardener does all nine of them': async (t) => {
    const p = await t.open({ level: 1, off: ['story'], size: [390, 760], scale: 1, touch: true });
    await asks(p, 'Take a few steps'); const before = await purse(p); await p.keyboard.down('ArrowRight'); await p.wait(1); await p.keyboard.up('ArrowRight');
    await asks(p, 'Plant three beds'); same(await purse(p), before + 2, 'coins after the first');
    // one thing at a time: the goal of the chapter waits until the jobs are over
    same(await p.words('.goals'), [], 'goals beside the job'); for (const i of [0, 1, 2]) await p.use(`bed${i}`, 'Plant');
    await asks(p, 'Water them'); for (const i of [0, 1, 2]) await p.use(`bed${i}`, 'Water');
    await asks(p, 'Say hello to a neighbour'); await p.talk('bunny', 'Talk'); await p.wait(0.3); await p.shut();
    await asks(p, 'Pick four carrots'); await p.use('bed3', 'Plant'); await p.use('bed3', 'Water'); await p.wait(0.3);
    await p.evaluate(() => { for (const b of __paws.save.farm.beds) if (b) b.t += 60; }); for (const i of [0, 1, 2, 3]) await p.use(`bed${i}`, 'Harvest');
    await asks(p, 'Lay out your stall'); await p.sell(); await asks(p, 'Sell three carrots');
    await p.won(); await p.next(); await asks(p, 'Buy seeds from Bruno'); await p.buy('Carrot seeds', 1);
    await asks(p, 'Open today\'s gift');
    // the list of all of them, by a touch on the strip
    await p.evaluate(() => document.querySelector('.strip .words').click()); await p.until(() => document.querySelector('.first-days'), 4); same(await p.locator('.first-days .over').count(), 8, 'jobs that are ticked off'); await p.shut();
    const last = await p.save('bag'); await p.press('Today', '.tools'); await p.wait(0.4); await p.press('Open today\'s gift', '.panel'); await p.wait(0.4); await p.shut();
    await p.until(() => __paws.save.guide.settled, 9); await asks(p, 'Fill neighbours\' orders'); const now = await p.save('bag'); ensure(now.coins >= last.coins + 35, `only ${now.coins - last.coins} coins for the last job and for all of them`);
    same((await p.save('guide')).won.length, 9, 'prizes');
  },
  'a tea maker does all of hers': async (t) => {
    const p = await t.open({ level: 1, role: 'tea', off: ['story'], size: [390, 760], scale: 1, touch: true });
    await asks(p, 'Take a few steps'); await p.keyboard.down('ArrowRight'); await p.wait(1); await p.keyboard.up('ArrowRight');
    await asks(p, 'Serve three guests'); await enter(p, 'tea'); same(await serve(p, 'tea'), 3, 'guests of the first shift'); await p.press('Back to town');
    await asks(p, 'Say hello to a neighbour'); await p.talk('bunny', 'Talk'); await p.wait(0.3); await p.shut();
    await asks(p, 'Plant three beds'); for (const i of [0, 1, 2]) await p.use(`bed${i}`, 'Plant'); await asks(p, 'Water them'); for (const i of [0, 1, 2]) await p.use(`bed${i}`, 'Water');
    // the second shift is like the first one (see "shifts")
    await asks(p, 'Serve three more'); await p.evaluate(() => { __paws.save.stats.served_tea = 6; __paws.save.stats.served = 6; });
    await asks(p, 'Harvest three beds'); await p.evaluate(() => { for (const b of __paws.save.farm.beds) if (b) b.t += 60; });
    // a bed gives one carrot or more: with some luck the chapter is won before the third
    for (const i of [0, 1, 2]) if (((await p.save('stats')).harvest ?? 0) < 3) { await p.use(`bed${i}`, 'Harvest'); await p.until((i) => !__paws.save.farm.beds[i], 6, i); }
    // six guests and three beds: that is the first chapter of a tea maker
    await p.won(); await p.next(); await asks(p, 'Sell three carrots'); await p.sell();
    await p.until(() => (__paws.save.stats.sold ?? 0) >= 3, 60); await asks(p, 'Open today\'s gift');
    await p.press('Today', '.tools'); await p.wait(0.4); await p.press('Open today\'s gift', '.panel'); await p.wait(0.4); await p.shut();
    await p.until(() => __paws.save.guide.settled, 9); same((await p.save('guide')).won.length, 9, 'prizes');
  },
  'a baker does all of them, from the first cake to the first sale': async (t) => {
    const p = await t.open({ level: 1, role: 'baker', off: ['story'], size: [844, 390], scale: 1, touch: true });
    await asks(p, 'Take a few steps'); await p.keyboard.down('ArrowRight'); await p.wait(1); await p.keyboard.up('ArrowRight');
    await asks(p, 'Bake two cakes'); await enter(p, 'cake'); same(await serve(p, 'cake'), 2, 'guests of the first shift'); await p.press('Back to town');
    await asks(p, 'Say hello to a neighbour'); await p.talk('bunny', 'Talk'); await p.wait(0.3); await p.shut();
    await asks(p, 'Plant three beds'); for (const i of [0, 1, 2]) await p.use(`bed${i}`, 'Plant'); await asks(p, 'Water them'); for (const i of [0, 1, 2]) await p.use(`bed${i}`, 'Water');
    // paid for with what the two cakes brought in
    await asks(p, 'Buy sugar and wheat'); await p.buy('Sugar', 1); await p.buy('Wheat', 1);
    await asks(p, 'Harvest two beds'); await p.evaluate(() => { for (const b of __paws.save.farm.beds) if (b) b.t += 60; }); for (const i of [0, 1, 2]) await p.use(`bed${i}`, 'Harvest');
    await asks(p, 'Bake a carrot cake'); await p.cook('Carrot cake'); ensure((await p.save('bag')).items.cake >= 2, 'a baker gets one portion more');
    await p.won(); await p.next(); await asks(p, 'Sell a piece of cake'); await p.sell(); await p.until(() => __paws.save.stats.sold_cooked, 60); await asks(p, 'Open today\'s gift');
    await p.press('Today', '.tools'); await p.wait(0.4); await p.press('Open today\'s gift', '.panel'); await p.wait(0.4); await p.shut();
    await p.until(() => __paws.save.guide.settled, 9); same((await p.save('guide')).won.length, 10, 'prizes');
  },
  'whoever knows it all can say so': async (t) => {
    const p = await t.open({ level: 1, off: ['story'], size: [844, 390], scale: 1, touch: true }); await asks(p, 'Take a few steps');
    await p.evaluate(() => document.querySelector('.strip .words').click()); await p.press('I know all this', '.panel'); await p.wait(0.8);
    same([await shown(p), (await p.save('guide')).won.length, (await p.save('bag')).coins], ['', 0, 12], 'job, prizes and coins afterwards');
  },
  'later on a tip tells how the goal is reached, and is never a second thing to do': async (t) => {
    const all = (p) => p.evaluate(() => { const see = (q) => !!document.querySelector(q)?.offsetParent; return { goal: document.querySelector('.goals .lead span')?.textContent, corner: see('.goals .lead'), card: see('.strip.tip') && document.querySelector('.strip .job strong').textContent }; });
    /** The goal is on a card that tells how, or in the corner. */
    const told = async (p, goal, card) => {
      await p.until(([g, c]) => document.querySelector('.goals .lead span')?.textContent === g && !!document.querySelector(c ? '.strip.tip' : '.goals .lead')?.offsetParent, 9, [goal, card]).catch(() => {});
      same(await all(p), { goal, corner: !card, card: card && goal }, 'what there is to do');
    };
    const chapter = async (level, past, steps) => {
      const p = await t.open({ level, off: ['story'], size: [390, 760], scale: 1, touch: true }); await p.evaluate((ids) => __paws.save.guide.past.push(...ids), past);
      await p.evaluate(() => { window.__both = 0; (function look() { if (['.goals .lead', '.strip.tip'].every((q) => document.querySelector(q)?.offsetParent)) __both++; requestAnimationFrame(look); })(); });
      for (const [goal, card, then] of steps) { await told(p, goal, card); if (then === 'Got it') await p.press(then, '.strip'); else if (then) await p.evaluate((o) => { for (const [k, n] of Object.entries(o)) __paws.save.stats[k] = (__paws.save.stats[k] ?? 0) + n; }, then); }
      same(await p.evaluate(() => __both), 0, `pictures of chapter ${level} with two things to do`);
    };
    await Promise.all([
      // done once, it is known
      chapter(2, ['walk', 'plant', 'water', 'hello', 'harvest', 'stock', 'sell', 'seeds', 'gift'], [['Fill neighbours\' orders', true, { delivered: 1 }], ['Fill neighbours\' orders', false, { delivered: 1 }], ['Harvest strawberries', false]]),
      // or waved away; the next goal has a tip of its own
      chapter(4, [], [['Catch fish', true, 'Got it'], ['Catch fish', false, { caught: 3 }], ['Choose a trade at the store', true]]),
      chapter(7, [], [['Harvest pumpkins', true, { harvest_pumpkin: 5 }], ['Bake pumpkin pies', false]]),
    ]);
  },
  'whoever is further on is left alone': async (t) => {
    const p = await t.open({ level: 5, off: ['story'] }); await p.wait(4.5); same(await p.evaluate(() => /First days/.test(document.querySelector('.strip').textContent)), false, 'a job of the first days on the strip'); same((await p.save('guide')).won, [], 'prizes');
  },
};

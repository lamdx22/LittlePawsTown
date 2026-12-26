// The farm and the house: building step by step, what animals and trees give, also while nobody plays; and the plots of the city
import { ensure, same } from '../player.mjs';

const ALL = { coop: 2, hives: 2, orchard: 1, tower: 1, barn: 2, greenhouse: 1, windmill: 1, house: 3 };
/** The page believes that it is so many minutes later than it is. */
const late = (minutes) => [(m) => { const R = Date, off = m * 6e4; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }; }, minutes];

export default {
  'the first building: money, goods, lunch, and hens': async (t) => {
    const p = await t.open({ level: 3, off: ['story', 'guide'] });
    await p.evaluate(() => { __paws.save.bag.coins = 100; __paws.save.bag.items = { carrot: 5, jam: 1 }; });
    // looking at it costs nothing
    await p.stand(56, 81.7); await p.use('work_coop', 'Build here'); await p.wait(0.3); await p.press('Not now'); await p.wait(0.3);
    same((await p.save('bag')).coins, 100, 'coins after a look');
    await p.raise('coop'); same([(await p.save('bag')).coins, (await p.save('bag')).items.carrot], [10, 1], 'coins and carrots left');
    await p.use('work_coop', 'Bring lunch'); await p.until(() => __paws.save.works.done.coop === 1, 6);
    same((await p.save('bag')).items.jam ?? 0, 0, 'jam after lunch');
    await p.until(() => __paws.acts().some((a) => a.key === 'hen0'), 6); await p.use('hen0', 'Stroke the hen');
    await p.evaluate(() => { __paws.save.barnyard.stock.coop = 3; }); await p.use('barn_coop', 'Collect 3'); await p.until(() => __paws.save.bag.items.egg === 3, 5);
    same((await p.save('stats')).gathered, 3, 'things collected');
  },
  'every step of everything': async (t) => {
    const p = await t.open({ level: 12, off: ['story', 'guide'] }); let n = 0;
    await p.evaluate(() => { __paws.save.bag.coins = 9000; }); await p.give({ carrot: 50, wheat: 50, strawberry: 50, sugar: 50, apple: 50, egg: 50, milk: 50, honey: 50, jam: 9, cake: 9, pie: 9 });
    for (const [id, steps] of Object.entries(ALL)) for (let i = 0; i < steps; i++) { await p.raise(id); await p.finish(); await p.until(([id, i]) => __paws.save.works.done[id] === i + 1, 5, [id, i]); n++; }
    await p.press('My farm', '.tools'); ensure((await p.words('.panel')).join().includes(`${n} of ${n} things built`), 'the page does not say that all is built');
    return `${n} steps`;
  },
  'the farm goes on while nobody plays, and starts over with the chapter': async (t) => {
    let p = await t.open({ level: 6, off: ['story', 'guide'] });
    await p.stands({ coop: 1 }); await p.wait(2.4);
    // the carpenter is half way through when the game is closed
    await p.rich(900); await p.give({ strawberry: 3 }); await p.raise('hives'); await p.wait(2.4);
    await p.close();
    p = await t.open({ context: p.context(), off: ['story', 'guide'], before: late(30) });
    await p.until(() => __paws.save.works.done.hives === 1, 6); same(Math.floor((await p.save('barnyard')).stock.coop), 6, 'eggs after half an hour, as many as keep');
    await p.press('Menu', '.tools'); await p.press('Start chapter over', '.panel'); await p.press('Yes, start it over', '.panel'); await p.wait(0.6);
    same((await p.save('works')).done, {}, 'what stands after starting over'); same((await p.acts('hen')).length, 0, 'hens after starting over');
  },
  'the water tower waters, and there is room for 32 beds': async (t) => {
    const p = await t.open({ level: 9, off: ['story', 'guide', 'trade'] });
    await p.stands({ tower: 1 }); await p.evaluate(() => { __paws.save.upgrades.beds = 7; }); await p.wait(0.6);
    await p.stand(64, 81.7); same((await p.acts('bed')).length, 32, 'beds');
    await p.give({ seed_carrot: 3 }); await p.evaluate(() => { __paws.save.farm.seed = 'carrot'; }); await p.use('bed31', 'Plant'); await p.until(() => __paws.save.farm.beds[31]?.wet, 6);
  },
  'whoever likes builds houses for the city, too': async (t) => {
    const p = await t.open({ level: 9, off: ['story', 'guide'] });
    await p.evaluate(() => { __paws.save.bag.coins = 5000; __paws.save.bag.items = { jam: 3 }; });
    for (const id of ['g1', 'g2', 'g3']) await p.build(id);
    await p.use('plot_g2', 'Bring lunch'); same((await p.save('bag')).items.jam, 2, 'jam after lunch');
    await p.finish(); await p.until(() => __paws.save.city.rank === 1, 9);
    await p.houses({ g4: 'townhouse' }); await p.press('Menu', '.tools'); await p.press('My city', '.panel'); await p.press('Collect', '.panel');
  },
};

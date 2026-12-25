// All 12 chapters, played until they are won (crops grow faster, and money and goods are given)
import { ensure, same } from '../player.mjs';

const start = async (t, level) => { const p = await t.open({ level, off: ['story', 'guide'] }); return [p, async () => { await p.won(); await p.next(); }]; };
const orders = async (p) => { while (!(await p.evaluate(() => __log.at(-1) === 'win'))) { await p.deliver(); await p.wait(0.35); } };
/** Everything that has been built is finished at once. */
const finish = (p) => p.evaluate(() => { for (const b of Object.values(__paws.save.city.built)) b.done = Math.min(b.done, Date.now()); });

export default {
  'chapter 1': async (t) => { const [p, won] = await start(t, 1); await p.grow('carrot'); await p.sell(); await won(); },

  'chapter 2': async (t) => {
    const [p, won] = await start(t, 2);
    await p.rich(); await p.buy('Strawberry seeds', 6); await p.grow('strawberry'); await orders(p); await won();
  },

  'chapter 3': async (t) => {
    const [p, won] = await start(t, 3);
    await p.rich(); await p.buy('Sugar', 6); await p.give({ strawberry: 8 });
    for (let i = 0; i < 3; i++) await p.cook('Strawberry jam');
    await p.evaluate(() => { __paws.save.stall.trays.length = 0; __paws.save.bag.items = { jam: 6 }; });
    await p.sell(); await won();
  },

  'chapter 4': async (t) => {
    const [p, won] = await start(t, 4);
    let n = 0;
    for (let i = 0; i < 10 && n < 3; i++) n += await p.fish();
    await p.use('shop', 'Store');
    same(await p.words('.tabs .sel'), ['Trade'], 'the store opens on');
    await p.press('Choose', '.panel'); await p.shut(); await won();
  },

  'chapter 5': async (t) => {
    const [p, won] = await start(t, 5);
    await p.rich();
    // decorations: from an open spot in the old village outwards, wherever there is room
    await p.near('balloon1');
    const [x, z] = await p.where(), placed = async () => (await p.save('decor')).placed.length;
    for (let i = 0; i < 40 && await placed() < 3; i++) {
      await p.stand(x + Math.sin(i * 2.4) * (3 + i * 0.4), z + Math.cos(i * 2.4) * (3 + i * 0.4));
      await p.press('Decorate', '.tools'); await p.press('Topiary', '.panel');
      const before = await placed();
      if (await p.click('Place', '.act')) await p.wait(0.15);
      if (await placed() === before) await p.wait(0.1);
      await p.press('Done', '.act');
    }
    same(await placed(), 3, 'decorations');
    await p.store('Upgrades'); await p.evaluate(() => document.querySelector('.panel .item .btn').click()); await p.shut();
    ensure(Object.values((await p.save('upgrades'))).some((n) => n > 0), 'nothing was upgraded');
    await p.build('g2'); await finish(p); await won();
  },

  'chapter 6': async (t) => {
    const [p, won] = await start(t, 6);
    // one heart away from a friend; a present fills it
    await p.evaluate(() => { __paws.save.friends.bear = 7; __paws.save.friends.pig = 7; __paws.save.bag.items = {}; delete __paws.save.orders.bear; delete __paws.save.orders.pig; });
    await p.talk('pig', 'Talk'); await p.press('Bye', '.panel');
    await p.give({ jam: 3 }); await p.evaluate(() => { delete __paws.save.orders.bear; });
    await p.talk('bear', 'Talk'); await p.press('Give a gift', '.panel'); await p.press('Strawberry jam', '.panel'); await p.press('Bye', '.panel');
    await orders(p); await won();
  },

  'chapter 7': async (t) => {
    const [p, won] = await start(t, 7);
    await p.rich(); await p.buy('Pumpkin seeds', 6); await p.grow('pumpkin');
    ensure((await p.save('bag')).items.pumpkin >= 3, 'too few pumpkins');
    await p.give({ pumpkin: 9, wheat: 9, sugar: 9 });
    // the win comes a moment after the last pie, and then nobody cooks any more
    for (let i = 0; i < 4 && !(await p.won(2).then(() => true, () => false)); i++) await p.cook('Pumpkin pie');
    await won();
  },

  'chapter 8': async (t) => {
    const [p] = await start(t, 8);
    await p.evaluate(() => { const q = __paws.save.stats; q.sold = (q.sold ?? 0) + 14; q.earned = (q.earned ?? 0) + 500; __paws.save.stall.trays.length = 0; __paws.save.bag.items = { pie: 18, cake: 10 }; });
    await p.sell(); await orders(p);
    await p.until(() => document.querySelector('.panel .end'), 8);
    same(await p.words('.panel h1'), ['Chapter complete'], 'the last page');
  },

  'chapter 9': async (t) => {
    const [p, won] = await start(t, 9);
    await p.evaluate(() => { __paws.save.bag.coins = 5000; __paws.save.bag.items = { jam: 3 }; });
    for (const id of ['g1', 'g2', 'g3']) await p.build(id);
    await p.use('plot_g2', 'Bring lunch'); same((await p.save('bag')).items.jam, 2, 'jam after lunch');
    await finish(p); await p.until(() => __paws.save.city.rank === 1, 9);
    await p.greet(4);
    await p.use('station_river', 'Train'); await p.evaluate(() => document.querySelector('.panel .item.link').click());
    await p.until(() => __paws.mode === 'train', 40); await p.until(() => __paws.mode !== 'train', 50);
    await won();
  },

  'chapter 10': async (t) => {
    const [p, won] = await start(t, 10);
    await p.evaluate(() => { __paws.save.bag.coins = 5000; });
    await p.houses({ g1: 'cottage', g2: 'cottage2', g3: 'cottage', g4: 'townhouse', g5: 'cottage', g6: 'cottage2', m1: 'tallhouse' });
    await p.until(() => __paws.save.city.rank >= 1, 15);
    await p.give({ strawberry: 9 });
    await p.build('m2', 'Flower shop'); await finish(p);
    await p.press('My city', '.tools'); await p.press('Collect', '.panel'); await won();
  },

  'chapter 11': async (t) => {
    const [p, won] = await start(t, 11);
    await p.evaluate(() => { __paws.save.bag.coins = 9000; });
    await p.houses(Object.fromEntries(['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'm1', 'm2', 'm3', 'm4', 'm5'].map((id, i) => [id, ['cottage', 'cottage2', 'townhouse', 'tallhouse'][i % 4]])));
    await p.until(() => __paws.save.city.rank === 2, 15);
    await p.give({ strawberry: 9, carrot: 12, trout: 5, cake: 5, pie: 5 });
    await p.build('greenhouse', 'Glasshouse'); await finish(p);
    await p.use('balloon0', 'Balloon'); await p.evaluate(() => document.querySelector('.panel .item.link').click());
    await p.until(() => __paws.mode === 'balloon', 8); await p.until(() => !__paws.mode, 50);
    await won();
  },

  'chapter 12': async (t) => {
    const p = await t.open({ level: 12, off: ['guide'] });
    await p.evaluate(() => { __paws.save.story.home = true; });
    await p.houses(Object.fromEntries(['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'h1', 'h2', 'h3', 'greenhouse'].map((id) => [id, id === 'greenhouse' ? id : 'cottage'])));
    for (let i = 0; i < 40 && await p.click('Skip', '.strip'); i++) await p.wait(0.1);
    await p.greet(8);
    await p.evaluate(() => { __paws.save.stats.earned = (__paws.save.stats.earned ?? 0) + 1500; });
    await p.won(60); await p.until(() => document.querySelector('.panel .end'), 8);
    same(await p.words('.panel h1'), ['A city of your own!'], 'the last page');
    same((await p.save('story')).sister, true, 'Marigold moved in');
  },
};

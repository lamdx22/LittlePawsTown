// The open world: the town's clock, the market on the farm, and every game one plays outdoors, from the first press to the last
import { ensure, same } from '../player.mjs';

const OFF = ['story', 'guide', 'trade'], open = (t, hour, more = {}) => t.open({ level: 4, off: OFF, size: [390, 760], touch: true, ...more }).then(async (p) => { await set(p, hour); await p.evaluate(() => { __paws.save.evening.told = true; }); await p.wait(0.4); return p; });
const set = (p, hour) => p.evaluate((h) => { __paws.clock.h = h; }, hour), now = (p) => p.evaluate(() => __paws.clock.h), coins = (p) => p.evaluate(() => __paws.save.bag.coins), stat = (p, name) => p.evaluate((n) => __paws.save.stats?.[n] ?? 0, name);
const mode = (p) => p.evaluate(() => __paws.mode);

export default {
  'the clock: it runs, it waits while one reads, and one can rest until evening and sleep until morning': async (t) => {
    const p = await open(t, 10); const a = await now(p); await p.wait(4); const b = await now(p); ensure(b > a + 0.05 && b < a + 0.3, `in 4 s it went from ${a} to ${b}`);
    await p.press('A day in town'); await p.wait(0.3); const c = await now(p); await p.wait(1.5); same(await now(p), c, 'the time while the page is open');
    const rows = await p.words('.panel .list b'); for (const name of ['Kick the ball', 'Ribbon run', 'Hide and seek', 'Catch small wings', 'Campfire', 'Rockets over the pond']) ensure(rows.some((r) => r.startsWith(name)), `the page does not tell of "${name}": ${rows.join(', ')}`);
    await p.press('Rest until evening', '.panel'); same(await mode(p), 'rest', 'after the button'); await p.until(() => __paws.mode === null, 8); ensure(Math.abs(await now(p) - 18.5) < 0.2, `it is ${await now(p)} after the rest`);
    await set(p, 22); await p.wait(0.3); await p.press('A day in town'); await p.press('Sleep until morning', '.panel'); await p.until(() => __paws.mode === null, 8); ensure(Math.abs(await now(p) - 7) < 0.2, `it is ${await now(p)} after the night`);
    // something later: rest until then, and on the way there
    await p.press('A day in town'); await p.press('Campfire', '.panel'); await p.until(() => __paws.mode === null, 8); ensure(Math.abs(await now(p) - 18.1) < 0.2, `it is ${await now(p)} for the fire`);
    const [x, z] = await p.where(); await p.wait(1.5); const [x1, z1] = await p.where(); ensure(Math.hypot(x1 - x, z1 - z) > 1, 'nobody sets out for the fire');
  },
  'a market beside the beds: sell and buy on the farm': async (t) => {
    const p = await open(t, 10, { off: [...OFF, 'citizens', 'orders'], size: [844, 390] }); await p.give({ carrot: 12 }); const from = await coins(p);
    await p.stand(64.2, 71.9); await p.wait(0.4); await p.press('Your stall', '.act'); await p.press('Carrot', '.panel .grid'); await p.press('Carrot', '.panel .grid'); await p.press('Open the stall', '.panel');
    await p.until((n) => __paws.save.bag.coins > n, 45, from);
    await p.stand(60.3, 71.9); await p.wait(0.4); await p.press('Store', '.act'); await p.press('Goods', '.tabs'); await p.shut();
    // the one on the square is still there, with the same goods on it
    const [, z] = await p.evaluate(() => { __paws.me.pos.set(78, 0, 14); return [0, 0]; }); await p.wait(0.5); const at = await p.evaluate(() => __paws.acts().find((a) => a.key === 'stall').at.z); ensure(at < 30, `on Market Square the stall is at z ${at}`); return z === 0 ? `${await coins(p) - from} coins on the farm` : '';
  },
  'the ball: a goal, and somebody comes to play': async (t) => {
    const p = await open(t, 10); await p.evaluate(() => { __paws.save.bag.coins = 0; });
    const ball = () => p.evaluate(() => { const a = __paws.acts().find((q) => q.key === 'ball'); return a && [a.at.x, a.at.z]; });
    for (let i = 0; i < 14 && !(await stat(p, 'goals')); i++) { const b = await ball(); if (b) { await p.stand(b[0] + 0.75, b[1]); await p.wait(0.15); await p.click('Kick', '.act'); } await p.wait(1.1); }
    ensure(await stat(p, 'goals') > 0, 'no goal in 14 kicks'); ensure(await coins(p) >= 2, 'a goal is worth nothing');
    await p.stand(39.9, 84.4); await p.until(() => __paws.folk.some((f) => f.task && Math.hypot(f.a.pos.x - 39.9, f.a.pos.z - 84) < 7), 20);
  },
  'small wings: one is caught and comes into the album': async (t) => {
    const p = await open(t, 9); await p.stand(39, 77.6);
    for (let i = 0; i < 60 && !Object.keys(await p.save('critters').then((s) => s.had)).length; i++) {
      await p.evaluate(() => { const a = __paws.acts().find((q) => q.key.startsWith('bug_')); if (a) { __paws.me.pos.set(a.at.x + 0.7, 0, a.at.z + 0.4); } });
      await p.wait(0.12); await p.click('Catch', '.act'); await p.wait(0.8);
    }
    const { had } = await p.save('critters'); ensure(Object.keys(had).length === 1, `caught: ${JSON.stringify(had)}`); ensure(['white', 'lemon', 'lady', 'peacock'].includes(Object.keys(had)[0]), `in the morning there is ${Object.keys(had)[0]}`);
    await p.press('Album', '.panel'); await p.wait(0.3); same((await p.words('.wings .cell')).filter((s) => !s.startsWith('?')).length, 1, 'faces in the album'); await p.shut(); return Object.keys(had)[0];
  },
  'the campfire: unlit by day; in the evening company, and a golden marshmallow': async (t) => {
    const p = await open(t, 12); await p.near('campfire'); same((await p.offered())[0], 'The fire is lit at 18:00', 'the button by day');
    await set(p, 19); await p.evaluate(() => { __paws.save.bag.coins = 0; }); await p.near('campfire'); await p.until(() => __paws.folk.some((f) => f.there && f.a.pose === 'toast'), 30);
    await p.press('Sit by the fire', '.act'); await p.press('Toast a marshmallow', '.act');
    // the mark stands in the golden part of the scale
    await p.until(() => parseFloat(document.querySelector('.heat i')?.style.getPropertyValue('--p')) > 54, 20); await p.press('Take it out', '.act'); await p.wait(0.3); same(await coins(p), 2, 'coins for a golden one'); same((await p.save('campfire')).golden, 1, 'golden ones tonight');
    await p.press('Stand up', '.act'); same(await mode(p), null, 'after standing up'); const [x, z] = await p.where(); await p.keyboard.down('ArrowUp'); await p.wait(0.6); await p.keyboard.up('ArrowUp'); const [x1, z1] = await p.where(); ensure(Math.hypot(x1 - x, z1 - z) > 0.8, 'the cat is stuck at the log');
  },
  'rockets: they wait for the dark, and then fly one after the other': async (t) => {
    const p = await open(t, 12); await p.near('rockets'); same((await p.offered())[0], 'The rockets wait until dark', 'the button by day');
    await set(p, 21); await p.near('rockets'); await p.press('Light the rockets', '.act'); for (let i = 0; i < 4; i++) { await p.wait(0.9); await p.press('Light one', '.act'); } await p.wait(2.6);
    same(await stat(p, 'rockets'), 5, 'rockets'); await p.press('Enough', '.act'); same(await mode(p), null, 'after the last one');
  },
  'ribbon runs: every course can be run on foot, hoop after hoop': async (t) => {
    const p = await open(t, 9, { sources: true }); const said = [];
    for (const { id, hoops } of await p.evaluate(async () => (await import('/src/modules/hoops/data.ts')).COURSES)) {
      await set(p, 9); await p.use(`run_${id}`, 'Run'); await p.evaluate(() => { __paws.save.bag.coins = 0; });
      for (const [i, [x, z]] of hoops.entries()) { await p.evaluate(([x, z]) => __paws.goTo(x, z), [x, z]); await p.until(([x, z]) => __paws.mode === null || Math.hypot(__paws.me.pos.x - x, __paws.me.pos.z - z) < 0.9, 9, [x, z]); if (i < hoops.length - 1) same(await mode(p), 'run', `${id}: after hoop ${i + 1}`); }
      await p.until(() => __paws.mode === null, 4); const best = (await p.save('runs'))[id]; ensure(best > 3, `${id}: no time was kept`); same(await coins(p), 10, `${id}: coins for the first time through`); said.push(`${id} ${best} s`);
      // a key ends the walk to the last hoop
      await p.keyboard.down('ArrowUp'); await p.wait(1.2); await p.keyboard.up('ArrowUp');
    }
    return said.join(', ');
  },
  'hide and seek: count, find all three, and a prize once a day': async (t) => {
    const p = await open(t, 11, { size: [844, 390] }); await p.evaluate(() => { __paws.save.bag.coins = 0; });
    for (const prize of [5, 5]) {
      await p.stand(64, 64.6); await p.until(() => __paws.acts().some((a) => a.key === 'seek'), 15); await p.use('seek', 'Hide and seek'); await p.until(() => __paws.mode === 'seek', 9); await p.press('Listen', '.act');
      for (const [x, z] of [[-10.2, -1.15], [-1.7, -2.45], [1.7, -2.45], [0, -1.75], [-1.7, 0.95], [1.7, 0.95], [5.35, -2], [5.3, 0.3], [-3.5, -2.55], [-3.5, 0.95]]) { if (await mode(p) !== 'seek') break; await p.stand(71 + x, 61.5 + z + 0.5); await p.wait(0.25); }
      same(await mode(p), null, 'after the last one is found'); await p.wait(0.3); same(await coins(p), prize, 'coins');
    }
    same(await stat(p, 'seek'), 2, 'rounds');
  },
  'a bench to sit on, on the farm and in the park': async (t) => {
    const p = await open(t, 12, { off: [...OFF, 'citizens'] });
    for (const [x, z] of [[44.5, 92.1], [122.3, 23.6]]) { await p.stand(x, z); await p.press('Sit down', '.act', 20); same(await mode(p), 'bench', 'sitting'); await p.wait(0.4); await p.press('Stand up', '.act'); same(await mode(p), null, 'standing'); }
  },
};

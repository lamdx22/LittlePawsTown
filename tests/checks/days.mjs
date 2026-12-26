// Two weeks of coming back: gifts, small jobs, the wishing tree and the finds, a missed day, midnight, and a clock turned back
import { same } from '../player.mjs';

/** The page believes that it is `__days` later than it is. */
const clock = [(first) => {
  localStorage.__days ??= first;
  const R = Date, off = () => +localStorage.__days * 864e5;
  window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off()); } static now() { return R.now() + off(); } };
}];
/** Which counter each small job looks at. */
const COUNTS = { harvest: 'harvest', berries: 'harvest_strawberry', water: 'watered', sell: 'sold', talk: 'talked', deliver: 'delivered', gift: 'gifted', find: 'found', cook: 'cooked', jam: 'cooked_jam', fish: 'caught', earn: 'earned', pumpkin: 'harvest_pumpkin', greet: 'greeted', ride: 'rides', fly: 'flights', gather: 'gathered', serve: 'served_tea', bouquet: 'served_flowers', bake: 'served_cake' };

/** Plays from one day to another, and stays away on the days 4 and 5. */
const days = (first, last) => async (t) => {
  let p = await t.open({ level: 5, before: [clock[0], first] });
  if (first) await p.evaluate((d) => { const s = __paws.save; s.today.visits = d - 1; s.today.row = d - 5; s.daily.given = d - 2; s.wishtree.days = d - 2; }, first);
  await p.evaluate(() => { __paws.save.guide.on = false; __paws.save.bag.items = {}; __paws.save.bag.coins = 100; });
  let visits = first < 4 ? first : first - 2;
  for (let d = first; d <= last; d++) {
    if (d === 4 || d === 5) continue;
    if (d > first) {
      await p.wait(2.3); await p.evaluate((d) => { localStorage.__days = d; }, d); await p.close();
      p = await t.open({ context: p.context(), before: [clock[0], first] });
    }
    visits++;
    let s = await p.save(); const on = `on day ${d}`;
    same(s.today.visits, visits, `visits ${on}`); same(s.today.row, d === 6 ? 1 : d > 6 ? d - 5 : visits, `days in a row ${on}`); same(s.daily.given, visits - 1, `gifts so far ${on}`);
    same(new Set(s.daily.jobs.map((j) => j.id)).size, 3, `different jobs ${on}`); same(s.daily.jobs.some((j) => j.paid), false, `a job is paid already ${on}`);
    same([s.finds.out.length, s.finds.out.some((f) => f.got)], [3, false], `things to find ${on}`);
    same(await p.evaluate(() => document.querySelector('.tool[aria-label=Today]').classList.contains('new')), true, `the dot on Today ${on}`);
    // the gift, once
    await p.press('Today', '.tools'); await p.press("Open today's gift", '.panel'); same(await p.click("Open today's gift", '.panel'), false, `a second gift ${on}`);
    // all three jobs, then the box, once
    await p.evaluate((counts) => { for (const j of __paws.save.daily.jobs) { const k = counts[j.id]; if (!k) throw new Error(`Which counter does the new job "${j.id}" look at? Add it to COUNTS in tests/checks/days.mjs`); __paws.save.stats[k] = (__paws.save.stats[k] ?? 0) + 200; } }, COUNTS);
    await p.shut(); await p.press('Today', '.tools'); await p.press('Small jobs', '.panel');
    let paid = 0; while (await p.evaluate(() => { const e = document.querySelector('.panel .job .btn.gold'); e?.click(); return !!e; })) paid++;
    same(paid, 3, `jobs paid ${on}`); await p.press('Open the box', '.panel'); same(await p.click('Open the box', '.panel'), false, `a second box ${on}`); await p.shut();
    // the tree, once
    await p.use('wish', 'Water the tree'); await p.wait(2.3); await p.shut(); await p.wait(0.2);
    same((await p.offered()).includes('Water the tree'), false, `the tree wants water twice ${on}`);
    for (const key of await p.acts('find_')) { await p.use(key, 'Pick up'); await p.wait(1.7); await p.shut(); await p.wait(0.1); }
    s = await p.save(); same(s.finds.out.every((f) => f.got), true, `everything was found ${on}`); same(s.wishtree.days, visits, `days of the tree ${on}`);
  }
  return `${Object.keys((await p.save('finds')).album).length} of 12 things in the album`;
};

export default {
  'days 1 to 7, two of them missed': days(0, 6),
  'days 8 to 11': days(7, 10),
  'days 11 to 15': days(10, 14),
  'midnight while playing, and a clock turned back': async (t) => {
    const p = await t.open({ level: 2, before: [clock[0], 0] }), a = await p.save();
    await p.evaluate(() => { localStorage.__days = 1; }); await p.wait(3);
    const z = await p.save(); same([z.today.visits, z.daily.day, z.finds.day], [a.today.visits + 1, a.daily.day + 1, a.finds.day + 1], 'visits, jobs and finds after midnight');
    await p.evaluate(() => { localStorage.__days = 0; }); await p.wait(2.6); same((await p.save('today')).visits, z.today.visits, 'visits after going back a day');
    // starting a chapter over keeps what the day brought
    await p.evaluate(() => { __paws.save.finds.album.key = 1; }); await p.press('Today', '.tools'); await p.press("Open today's gift", '.panel'); await p.shut();
    await p.evaluate(() => window.__FALCON_GAME__.debug.lose()); await p.wait(0.9);
    const r = await p.save(); same(r.finds.album.key, 1, 'the album'); same(r.daily.gift, r.today.day, 'the day of the last gift');
  },
};

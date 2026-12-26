// Working behind the counters: a whole shift with tea, flowers and cake, as a beginner and with skill, left half way and after a restart
import { SERVE, enter, serve } from '../counter.mjs';
import { ensure, same } from '../player.mjs';

const beginner = (kind, size) => async (t) => {
  const p = await t.open({ level: 4, off: ['story', 'guide'], size, scale: 1, touch: true }), before = await p.save('bag');
  await enter(p, kind); const n = await serve(p, kind);
  ensure(n >= 2, `only ${n} guests`); ensure((await p.save('bag')).coins > before.coins, 'no wages'); same((await p.save('work')).all[kind], 1, 'shifts worked'); return `${n} guests`;
};
const skilled = (kind, size) => async (t) => {
  let p = await t.open({ level: 8, off: ['story', 'guide'], size, scale: 1, touch: true });
  await p.evaluate((k) => { const w = __paws.save.work; w.xp[k] = 520; w.all[k] = 5; }, kind);
  await enter(p, kind); const now = async () => { const s = (await p.save(kind)).shift; return [s.at, s.jobs[s.at].guest?.id]; }, first = await now();
  await p.press('Leave the shift'); await p.wait(0.7); await enter(p, kind); same(await now(), first, 'the same guest after leaving');
  const at = first[0]; await SERVE[kind](p); await p.until(([k, at]) => (__paws.save[k].shift?.at ?? 99) > at, 12, [kind, at]); await p.wait(2.6);
  await p.reload(); await p.ready(); await enter(p, kind); same((await now())[0], at + 1, 'guest after a restart');
  const n = await serve(p, kind); same((await p.save('work')).all[kind], 6, 'shifts worked'); return `${n + 1} guests`;
};
const TALL = [390, 844], WIDE = [844, 390];
export default {
  'tea, a beginner on a phone held upright': beginner('tea', TALL),
  'flowers, a beginner on a phone held sideways': beginner('flowers', WIDE),
  'cake, a beginner on a phone held upright': beginner('cake', TALL),
  'tea, with skill, left half way': skilled('tea', WIDE),
  'flowers, with skill, left half way': skilled('flowers', TALL),
  'cake, with skill, left half way': skilled('cake', WIDE),
  'tea: all tools are there from the start, and a wrong order gets a word': async (t) => {
    const p = await t.open({ level: 4, off: ['story', 'guide'], size: TALL, scale: 1, touch: true }); await enter(p, 'tea');
    const things = await p.evaluate(() => [...document.querySelectorAll('.thing')].filter((b) => !b.hidden).map((b) => b.ariaLabel));
    same(['Tea', 'Milk', 'Strawberries', 'Pearls', 'Ice', 'Lid', 'Thin straw', 'Wide straw'].filter((n) => !things.includes(n)), [], 'missing from the counter');
    await p.take('Thin straw'); await p.until(() => /Lid first/.test(document.querySelector('.stage').textContent), 2);
  },
};

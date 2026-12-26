// Who speaks when: the first minute of a new player, and chapters that end while somebody is still talking
import { ensure, same } from '../player.mjs';

const count = (p, o) => p.evaluate((o) => { for (const [k, n] of Object.entries(o)) __paws.save.stats[k] = (__paws.save.stats[k] ?? 0) + n; }, o);
/** Notes every line that is spoken from now on, and how long it takes until the chapter is won. */
const watch = (p) => p.evaluate(() => {
  window.__said = []; const t0 = performance.now();
  const t = setInterval(() => {
    const s = document.querySelector('.strip');
    if (!s.hidden && !s.classList.contains('tip')) { const x = s.querySelector('p').textContent; if (__said.at(-1) !== x) __said.push(x); }
    if (__log.at(-1) === 'win') { clearInterval(t); window.__won = (performance.now() - t0) / 1000; }
  }, 50);
});
const wonAfter = async (p, least, most) => { await p.until(() => window.__won, 30); const s = await p.evaluate(() => __won); ensure(s >= least && s <= most, `won after ${s.toFixed(1)} s, expected ${least} to ${most}`); return `${s.toFixed(1)} s`; };

export default {
  'a new player: the morning comes, can be left, and then somebody speaks': async (t) => {
    const p = await t.open({ size: [390, 760], morning: true, touch: true });
    await p.press('Start', '.welcome'); await p.press('That is me!', '.who'); await p.until(() => document.querySelector('.scene-foot .words'), 15);
    await p.press('Leave'); await p.until(() => !document.querySelector('.stage, .staged'), 5);
    await p.until(() => { const s = document.querySelector('.strip'); return s && !s.hidden && s.textContent.length > 10; }, 9);
    const [x, z] = await p.where(); await p.keyboard.down('ArrowRight'); await p.wait(1); await p.keyboard.up('ArrowRight');
    const [x1, z1] = await p.where(); ensure(Math.hypot(x1 - x, z1 - z) > 0.8, 'the cat cannot walk');
  },
  'finished while the opening is still being told': async (t) => {
    const p = await t.open({ level: 1 }); await p.wait(3); await count(p, { harvest: 4, sold: 3 }); await watch(p);
    const s = await wonAfter(p, 9, 16); same((await p.evaluate(() => __said)).some((x) => /A carrot!|Was that a coin/.test(x)), false, 'a new scene began');
    await p.wait(0.6); same(await p.evaluate(() => document.querySelector('.strip').hidden), true, 'silence after the win'); await p.next(); await p.wait(0.5);
    await p.press('Menu', '.tools'); await p.press('Story so far', '.panel'); const all = (await p.words('.panel .chapter'))[0];
    same([/all of this is yours now/, /A carrot!/, /Was that a coin/, /old stall is open again/].map((r) => r.test(all)), [true, true, true, true], 'the journal has all of it'); return s;
  },
  'finished while one line is being said': async (t) => {
    const p = await t.open({ level: 1 }); await p.evaluate(() => { __paws.save.story.seen.push('hello'); }); await count(p, { harvest: 1 });
    await p.until(() => /A carrot!/.test(document.querySelector('.strip').textContent), 9); await p.wait(0.8);
    await count(p, { harvest: 3, sold: 3 }); await watch(p); const s = await wonAfter(p, 1.5, 13); same((await p.evaluate(() => __said)).length, 1, 'lines after the end'); return s;
  },
  'finished in silence': async (t) => {
    const p = await t.open({ level: 1 }); await p.evaluate(() => { __paws.save.story.seen.push('hello', 'carrot', 'coin'); }); await p.wait(3);
    await count(p, { harvest: 4, sold: 3 }); await watch(p); return wonAfter(p, 0, 1.5);
  },
  'the town fair in a rush: Grandpa still comes home': async (t) => {
    const p = await t.open({ level: 8 }); await p.wait(3); await count(p, { sold: 20, earned: 800, delivered: 4 }); await watch(p);
    await p.wait(1.2); same((await p.save('story')).home, true, 'he is home'); const s = await wonAfter(p, 4, 17); await p.until(() => document.querySelector('.panel .end'), 6);
    ensure(/I am staying/.test((await p.words('.panel')).join()), 'his last word is missing'); return s;
  },
};

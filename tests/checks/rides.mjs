// Getting about: the little train, the bicycle, and the front door of the cat's house
import { ensure, same } from '../player.mjs';

const walked = async (p, seconds) => { const [x, z] = await p.where(); await p.keyboard.down('ArrowRight'); await p.wait(seconds); await p.keyboard.up('ArrowRight'); const [x1, z1] = await p.where(); return Math.hypot(x1 - x, z1 - z); };
export default {
  'the little train: ring, hop on, hop off': async (t) => {
    const p = await t.open({ level: 5, off: ['story', 'guide', 'trade'], size: [390, 760], touch: true });
    await p.use('toystop', 'Ring the bell');
    await p.until(() => { const b = [...document.querySelectorAll('.act button')].find((e) => e.textContent.trim().startsWith('Hop on')); b?.click(); return !!b; }, 45);
    await p.wait(0.8); same(await p.evaluate(() => __paws.mode !== null), true, 'the cat rides'); const from = await p.where();
    await p.wait(4); const to = await p.where(); ensure(Math.hypot(to[0] - from[0], to[1] - from[1]) > 1, 'the train does not move');
    await p.press('Hop off', '.act'); await p.wait(0.6); same(await p.evaluate(() => __paws.mode), null, 'back on foot');
  },
  'the bicycle is faster than walking': async (t) => {
    const p = await t.open({ level: 4, off: ['story', 'guide', 'trade'] });
    // on the meadow behind the balloon in the old village, where nothing is in the way
    await p.near('balloon1'); const [x, z] = await p.where(); await p.stand(x, z + 3); const foot = await walked(p, 0.8);
    await p.use('bike', 'Ride'); await p.wait(0.4); await p.stand(x, z + 3); const wheels = await walked(p, 0.8);
    ensure(wheels > foot * 1.3, `${wheels.toFixed(1)} m by bicycle, ${foot.toFixed(1)} m on foot`); return `${(wheels / foot).toFixed(1)} times as far`;
  },
  'through the front door and out again': async (t) => {
    const p = await t.open({ level: 5, off: ['story', 'guide', 'trade'], size: [390, 844], touch: true });
    same(await p.evaluate(() => !!document.querySelector('.room')), false, 'the game begins indoors');
    await p.use('indoors', 'Go inside'); await p.until(() => document.querySelector('.room'), 6); await p.wait(1);
    await p.press('Go out'); await p.until(() => !document.querySelector('.room'), 6); await p.near('indoors');
  },
};

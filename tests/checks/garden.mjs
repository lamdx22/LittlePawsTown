// The garden: holding the button works bed after bed, and neighbours never hide the bed underfoot
import { same } from '../player.mjs';

const hold = (touch) => async (t) => {
  const p = await t.open({ level: 1, off: ['guide', 'story', 'trade'], size: [390, 844], touch });
  await p.give({ seed_carrot: 6 }); await p.near('bed0');
  const at = await p.evaluate(() => { const r = document.querySelector('.act button').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), t0 = Date.now();
  if (touch) { await p.mouse.move(...at); await p.mouse.down(); } else await p.keyboard.down('Space');
  await p.until(() => __paws.save.farm.beds.filter((b) => b?.wet).length === 6, 20).catch(async () => same((await p.save('farm')).beds.filter((b) => b?.wet).length, 6, 'beds watered after 20 s'));
  return `${((Date.now() - t0) / 1000).toFixed(1)} s for six beds`;
};
export default {
  'hold the button': hold(true),
  'hold the space bar': hold(false),
  'the way to the garden leads to where a paw is needed': async (t) => {
    const p = await t.open({ level: 1, sources: true, off: ['story', 'guide', 'trade'], size: [500, 300] }); await p.give({ seed_carrot: 6 });
    const lead = (beds) => p.evaluate(async (beds) => {
      const { place } = await import('/src/core/module.ts'), spots = __paws.acts().filter((a) => a.key.startsWith('bed'));
      __paws.save.farm.beds = beds; __paws.me.pos.set(77, 0, 33.9); await new Promise((ok) => setTimeout(ok, 60));
      // it is the bed whose edge one is led to: from there the right button is offered
      const { x, z } = place('farm').at(); __paws.me.pos.set(x, 0, z); await new Promise((ok) => setTimeout(ok, 250));
      return [document.querySelector('.act button')?.textContent, spots.some((s) => Math.hypot(s.at.x - x, s.at.z - z) < 1.05)];
    }, beds);
    const ripe = { crop: 'carrot', wet: true, t: 99 }, dry = { crop: 'carrot', wet: false, t: 0 }, young = { crop: 'pumpkin', wet: true, t: 0 };
    same(await lead([young, young, young, young, ripe, young]), ['Harvest', true], 'one bed is ripe'); same(await lead([young, young, dry, young, young, young]), ['Water', true], 'one bed is dry'); same(await lead([young, young, young, young, young, null]), ['Plant', true], 'one bed is empty');
  },
  'plant with up to three neighbours beside the bed': async (t) => {
    const p = await t.open({ level: 1, off: ['story', 'guide', 'trade', 'routines'], size: [390, 760] });
    for (const n of [0, 1, 2, 3]) {
      await p.near('bed0');
      await p.evaluate((n) => { const { x, z } = __paws.me.pos; __paws.folk.filter((f) => f.id !== 'bear' && f.id !== 'pig').slice(0, n).forEach((f, i) => { f.path = []; f.strolling = false; f.task = null; f.t = 60; f.a.pos.set(x - 1 + i * 0.15, 0, z + 0.1); }); }, n);
      await p.wait(0.35); same((await p.offered()).some((s) => s.startsWith('Plant')), true, `planting is offered with ${n} neighbours`);
    }
    await p.press('Plant', '.act'); await p.wait(1); same((await p.save('farm')).beds.filter(Boolean).length, 1, 'beds planted');
  },
};

// Getting about: the little train, the bicycle, and the front door of the cat's house
import { ensure, same } from '../player.mjs';

const walked = async (p, seconds) => { const [x, z] = await p.where(); await p.keyboard.down('ArrowRight'); await p.wait(seconds); await p.keyboard.up('ArrowRight'); const [x1, z1] = await p.where(); return Math.hypot(x1 - x, z1 - z); };
/** In the cat's room, just behind the door. */
async function indoors(t) {
  const p = await t.open({ level: 5, off: ['story', 'guide', 'trade'], size: [390, 844], touch: true });
  await p.use('indoors', 'Go inside'); await p.until(() => document.querySelector('.room'), 6); await p.wait(1);
  return p;
}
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
  'indoors one never looks out over the walls, on any screen': async (t) => {
    const p = await indoors(t);
    // everything outside is painted pink, but for the pieces of sky and garden in the windows
    await p.evaluate(() => {
      const { scene } = __paws.set;
      scene.background = __paws.scene.background.clone().set('#ff00ff');
      for (const o of scene.children) if (o.position.z < -2.2 || o.geometry?.type === 'PlaneGeometry') o.visible = false;
    });
    const pink = async () => {
      const png = (await p.screenshot()).toString('base64');
      return p.evaluate(async (png) => {
        const i = new Image(); i.src = `data:image/png;base64,${png}`; await i.decode();
        const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), x = c.getContext('2d'), w = i.width, h = Math.round(i.height * 0.6); x.drawImage(i, 0, 0);
        const count = (...at) => { const d = x.getImageData(...at).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] > 170 && d[k + 1] < 90 && d[k + 2] > 170) n++; return n; };
        return [count(0, 0, w, Math.round(i.height * 0.08)), count(0, 0, 3, h), count(w - 3, 0, 3, h)];
      }, png);
    };
    for (const [width, height] of [[390, 844], [335, 697], [390, 1000], [768, 1024], [700, 702], [1024, 768], [844, 390], [1280, 540]]) {
      await p.setViewportSize({ width, height });
      // upright the camera goes along with the cat: at both ends of the room. From the kettle the window may lie on the left edge
      for (const thing of width < height ? ['Kettle', 'Your day'] : ['Kettle']) {
        await p.take(thing); await p.wait(1.6); await p.shut();
        const [above, left, right] = await pink();
        same([above, width < height && thing === 'Kettle' ? 0 : left, right], [0, 0, 0], `${width}x${height}, at "${thing}": the street shows above, on the left, on the right`);
      }
    }
  },
  'two taps on the bed: they sleep in it, and "Go out" gets them up': async (t) => {
    const p = await indoors(t), cat = () => p.evaluate(() => { const { x, z } = __paws.set.scene.getObjectByName('cat_body').parent.position; return [x, z]; });
    await p.take('Bed'); await p.wait(0.3); await p.take('Bed'); await p.wait(1.9);
    const [x, z] = await cat(); ensure(Math.hypot(x + 2.08, z + 1.32) < 0.05, `the cat sleeps at ${x.toFixed(2)}, ${z.toFixed(2)}, beside the bed`);
    await p.press('Go out'); await p.until(() => !document.querySelector('.room'), 6);
  },
  'indoors whoever is called away does not do it from there': async (t) => {
    const p = await indoors(t);
    await p.take('Bed'); await p.wait(0.15); await p.take('Kettle');
    await p.until(() => [...document.querySelectorAll('.stage .fly')].some((e) => e.textContent.includes('cup of tea')), 6);
    ensure(!(await p.words('.stage .fly')).some((s) => s.includes('Five more')), 'they went to bed on the way to the kettle');
  },
};

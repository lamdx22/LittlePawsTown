// The game without one of its modules, once for each: the others play on
import { readFileSync } from 'node:fs';
import { ensure, same } from '../player.mjs';

const list = [...readFileSync(new URL('../../src/modules/index.ts', import.meta.url), 'utf8').matchAll(/from '\.\/(\w+)'/g)].map((m) => m[1]);

export default Object.fromEntries(list.filter((m) => m !== 'chapters').map((m) => [`without ${m}`, async (t) => {
  const p = await t.open({ level: m === 'neighbours' ? 5 : 6, off: [m] });
  await p.wait(1.2);
  const on = await p.evaluate(() => __paws.modules()); ensure(!on.includes(m), 'it is still on');
  for (let i = 0; i < 40 && await p.click('Skip', '.strip'); i++) await p.wait(0.05);
  if (on.includes('stall')) { await p.give({ carrot: 4 }); await p.sell(); same((await p.save('stall')).trays.length > 0, true, 'goods on the stall'); }
  await p.wait(0.4);
  const gone = list.filter((q) => q !== m && !on.includes(q)); return gone.length ? `(also off: ${gone.join(', ')})` : '';
}]));

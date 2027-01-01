// The ten neighbours at work: a chat and back to it, a call to the stall, and 40 seconds of each part of the day
import { ensure, same } from '../player.mjs';

const day = (hour) => async (t) => {
  const p = await t.open({ level: 3, off: ['story', 'guide', 'trade'], size: [390, 700] });
  const LOTS = JSON.parse(process.env.LPT_LOTS);
  // the cat stays where the game begins: whoever finds it standing in their place waits up to 14 s for it to go
  await p.evaluate((h) => { __paws.clock.h = [8, 12, 16, 19][h]; }, hour);
  const wrong = new Set(), did = {}; let looks = 0;
  for (const end = Date.now() + 40_000; Date.now() < end; looks++, await p.wait(0.25)) {
    for (const f of await p.evaluate(() => __paws.folk.map((f) => ({ id: f.id, what: f.task ? 'stall' : f.there ? 'work' : f.doing ? 'going' : 'stroll', far: f.there ? Math.hypot(f.a.pos.x - f.doing.x, f.a.pos.z - f.doing.z) : 0, x: f.a.pos.x, z: f.a.pos.z, late: f.t < -14.5 })))) {
      (did[f.id] ??= new Set()).add(f.what); const at = `at ${f.x.toFixed(0)}, ${f.z.toFixed(0)}`;
      if (f.far > 0.45) wrong.add(`${f.id} works ${f.far.toFixed(1)} m beside their place ${at}`);
      if (f.late) wrong.add(`${f.id} is stuck ${at}`);
      if (LOTS.some((l) => { const [n, s] = [l.front, l.back ?? l.z].sort((a, b) => a - b); return f.x > l.x - (l.left ?? l.half) + 0.4 && f.x < l.x + l.half - 0.4 && f.z > n + 0.4 && f.z < s - 0.4; })) wrong.add(`${f.id} is in somebody's garden ${at}`);
    }
  }
  same([...wrong], [], 'out of place'); ensure(looks > 40, `only ${looks} looks in 40 s: the computer is too busy for this check`);
  return `${Object.values(did).filter((s) => s.has('work')).length} of ${Object.keys(did).length} got to their work`;
};
/** Sells for half a minute, standing (dx, dz) from the middle of the stall. */
const seller = (dx, dz) => async (t) => {
  const p = await t.open({ level: 1, off: ['story', 'guide', 'trade', 'citizens', 'orders'], size: [844, 390] }); await p.wait(1);
  await p.give({ carrot: 12, jam: 6 }); const { x, z } = await p.evaluate(() => __paws.acts().find((a) => a.key === 'stall').at); await p.stand(x + dx, z + dz);
  // the panel says when everything is laid out, and has a button to finish with
  await p.press('Your stall', '.act'); await p.press('Carrot', '.panel .grid'); await p.press('Carrot', '.panel .grid'); await p.press('Strawberry jam', '.panel .grid');
  ensure((await p.words('.panel h3')).includes('All laid out! Now let them look'), 'the panel does not say that all is laid out'); await p.press('Open the stall', '.panel');
  const seen = await p.evaluate(async () => {
    const out = { on: 0, looks: 0, other: [], left: 0 }, { me, folk, save } = __paws;
    for (const end = performance.now() + 32_000; performance.now() < end; await new Promise((ok) => setTimeout(ok, 100))) {
      out.looks++; if (folk.some((f) => f.task && Math.hypot(f.a.pos.x - me.pos.x, f.a.pos.z - me.pos.z) < 0.6)) out.on++;
      const main = [...document.querySelectorAll('.act .go')].map((b) => b.textContent)[0]; if (main !== 'Your stall' && !out.other.includes(main)) out.other.push(main);
    }
    out.left = save.stall.trays.reduce((n, q) => n + q.n, 0); return out;
  });
  same(seen.other, [], 'what the large button offered besides the stall'); ensure(seen.on < seen.looks * 0.02, `${seen.on} of ${seen.looks} times somebody stood on the player`); ensure(seen.left < 15, `only ${18 - seen.left} of 18 were sold`); return `${18 - seen.left} of 18 sold`;
};
export default {
  'a chat, and back to work': async (t) => {
    const p = await t.open({ level: 3, off: ['story', 'guide', 'trade', 'citizens'], size: [390, 844], touch: true }); await p.wait(1);
    const look = (id) => p.evaluate((id) => { const f = __paws.folk.find((q) => q.id === id); return { there: f.there, pose: f.a.pose, seat: f.a.perch > 0.1, want: f.doing?.pose }; }, id);
    const wrong = [], talked = [];
    // whoever is on the way or in company at the moment is asked again later
    const ids = await p.evaluate(() => __paws.folk.map((f) => f.id));
    for (let round = 0; round < 6 && talked.length < 5; round++, await p.wait(3)) for (const id of ids.filter((q) => !talked.includes(q))) {
      const s = await p.evaluate((id) => {
        const f = __paws.folk.find((q) => q.id === id); if (!f.there) return null;
        // long enough at it, and nobody else near enough to be spoken to instead
        for (const q of __paws.folk) if (q !== f && Math.hypot(q.a.pos.x - f.a.pos.x, q.a.pos.z - f.a.pos.z) < 3) return null;
        f.t = Math.max(f.t, 25); __paws.me.pos.set(f.a.pos.x + Math.sin(f.a.heading + 0.9) * 1.2, 0, f.a.pos.z + Math.cos(f.a.heading + 0.9) * 1.2); return f.a.perch > 0.1;
      }, id);
      if (s === null) continue;
      await p.wait(0.5); if (!(await p.click('Talk', '.act')) && !(await p.click('Deliver', '.act'))) { wrong.push(`no button beside ${id}`); continue; }
      await p.wait(0.5); const during = await look(id); talked.push(id);
      if (s ? !during.seat : during.pose !== 'talk') wrong.push(`${id} does not stop to talk (${during.pose})`);
      await p.press('Bye', '.panel'); await p.near('notice'); await p.wait(0.8); const after = await look(id);
      if (!after.there) wrong.push(`${id} does not go on with their work`);
    }
    same(wrong, [], 'neighbours'); ensure(talked.length >= 3, `only ${talked.length} were at work and by themselves`); return `${talked.length} neighbours`;
  },
  'goods on the stall call them away': async (t) => {
    const p = await t.open({ level: 3, off: ['story', 'guide', 'trade', 'citizens'] }); await p.wait(1);
    await p.evaluate(() => { __paws.save.stall.trays.push({ item: 'carrot', n: 6, price: 0 }, { item: 'wheat', n: 6, price: 0 }); });
    const left = () => p.evaluate(() => __paws.save.stall.trays.reduce((n, q) => n + q.n, 0)), wrong = new Set();
    for (const end = Date.now() + 45_000; Date.now() < end && await left() > 0; await p.wait(0.2)) for (const id of await p.evaluate(() => __paws.folk.filter((f) => f.task && (f.there || f.doing || f.a.perch > 0.1)).map((f) => f.id))) wrong.add(id);
    same([...wrong], [], 'called, but still at their work'); ensure(await left() < 6, `${await left()} of 12 were not sold`); return `${12 - await left()} of 12 sold`;
  },
  'customers walk around the one who sells, at the end of the counter': seller(1.85, 0.92),
  'customers find room beside the one who stands in the middle': seller(0.12, 1.2),
  'a customer who is called away leaves the place to the next': async (t) => {
    const p = await t.open({ level: 1, off: ['story', 'guide', 'trade', 'citizens', 'orders'], size: [500, 300] }); await p.wait(1);
    await p.evaluate(() => { __paws.save.stall.trays.push({ item: 'carrot', n: 6, price: 2 }); });
    // six are sent home on their way: more than there are places
    for (let i = 0; i < 6; i++) { await p.until(() => __paws.folk.some((f) => f.task), 12); await p.evaluate(() => { for (const f of __paws.folk) if (f.task) { f.task = null; f.path = []; } }); }
    await p.until(() => __paws.folk.some((f) => f.task), 12);
  },
  'their morning': day(0), 'their noon': day(1), 'their afternoon': day(2), 'their evening': day(3),
};

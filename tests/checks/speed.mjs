// How fast it is: time and triangles for one picture in twelve places, the size of the build; with --base an earlier commit beside it
import { gzipSync } from 'node:zlib';
import { ensure } from '../player.mjs';

export const alone = true;
/** What must not be exceeded. The time depends on the computer and on what else it does, so only a comparison (--base) judges it. */
const MOST = { triangles: 1.9e6, megabytes: 21 };
/** This much slower than the earlier commit is a failure. Whichever is measured second comes out up to 1 ms slower: when it is close, swap the two in the check below and look again. */
const SLOWER = { times: 1.25, ms: 1.5 };
const PLACES = ['bed0', 'indoors', 'stall', 'wish', 'toystop', 'station_market', 'station_blossom', 'station_harbour', 'station_maple', 'balloon1', 'balloon5', 'balloon6', 'fish'];
/** Where most lamps are, and the fire. */
const LAMPS = ['stall', 'wish', 'station_market', 'campfire', 'toystop'];

async function measure(t, page, hour = 0) {
  const p = await t.open({
    level: 12, off: ['story', 'guide', 'trade'], size: [960, 540], scale: 1, url: `${process.env.LPT_PAGES}${page}`,
    before: [() => {
      // counts what is drawn, and waits until it is really drawn before it stops the watch
      const get = HTMLCanvasElement.prototype.getContext, raf = requestAnimationFrame.bind(window), px = new Uint8Array(4); let gl, tri = 0; window.__ms = []; window.__tri = 0;
      HTMLCanvasElement.prototype.getContext = function (kind, ...a) {
        const r = get.call(this, kind, ...a);
        if (kind === 'webgl2' && r && this.id === 'game' && !gl) { gl = r; for (const [n, k, i] of [['drawElements', 1], ['drawArrays', 2], ['drawElementsInstanced', 1, 4], ['drawArraysInstanced', 2, 3]]) { const f = r[n].bind(r); r[n] = (...q) => { tri += (q[k] / 3) * (i ? q[i] : 1); f(...q); }; } }
        return r;
      };
      window.requestAnimationFrame = (f) => raf((now) => { tri = 0; const a = performance.now(); f(now); if (gl && tri > 1000) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); __ms.push(performance.now() - a); __tri = Math.max(__tri, tri); } });
    }],
  });
  await p.wait(3);
  // the most there can be to draw: everything on the farm is built (commits before the farm have none)
  if (await p.evaluate(() => !!__paws.save.works)) { await p.stands({ coop: 2, hives: 2, orchard: 1, tower: 1, barn: 2, greenhouse: 1, windmill: 1, house: 3 }); await p.evaluate(() => { __paws.save.upgrades.beds = 7; }); await p.wait(2.4); }
  const r = {};
  for (const key of hour ? LAMPS : PLACES) {
    if (hour) await p.evaluate((h) => { __paws.clock.h = h; }, hour);
    await p.near(key); await p.wait(0.9);
    r[key] = await p.evaluate(async () => { __ms = []; __tri = 0; await new Promise((ok) => setTimeout(ok, 1300)); const m = __ms.sort((a, b) => a - b); return { ms: m[m.length >> 1], slow: m[Math.floor(m.length * 0.95)], tri: __tri }; });
  }
  await p.context().close(); return r;
}
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

export default {
  'the size of the build': async () => {
    const weigh = async (page) => { const html = Buffer.from(await (await fetch(`${process.env.LPT_PAGES}${page}`)).arrayBuffer()); return [html.length / 1e6, `${(html.length / 1e6).toFixed(3)} MB, ${(gzipSync(html).length / 1e6).toFixed(3)} MB packed`]; };
    const [mb, now] = await weigh('game'), base = process.env.LPT_BASE; ensure(mb <= MOST.megabytes, `${now}, more than ${MOST.megabytes} MB`);
    return base ? `${now}; ${base}: ${(await weigh('base'))[1]}` : now;
  },
  'time and triangles for one picture': async (t) => {
    const base = process.env.LPT_BASE, was = base && await measure(t, 'base'), now = await measure(t, 'game');
    const line = (r) => `${r.ms.toFixed(1)} ms (slowest ${r.slow.toFixed(1)}), ${(r.tri / 1e6).toFixed(2)} M`;
    for (const k of PLACES) console.log(`     ${k.padEnd(16)} ${line(now[k])}${was ? `   before: ${line(was[k])}` : ''}`);
    const most = PLACES.reduce((a, b) => (now[a].tri > now[b].tri ? a : b)); ensure(now[most].tri <= MOST.triangles, `${(now[most].tri / 1e6).toFixed(2)} million triangles at ${most}, more than ${MOST.triangles / 1e6}`);
    const ms = middle(PLACES.map((k) => now[k].ms)); if (!was) return `${ms.toFixed(1)} ms in the middle; compare with --base to judge it`;
    const old = middle(PLACES.map((k) => was[k].ms)); ensure(ms <= Math.max(old * SLOWER.times, old + SLOWER.ms), `${ms.toFixed(1)} ms in the middle, ${base} takes ${old.toFixed(1)}`); return `${ms.toFixed(1)} ms in the middle, ${base} takes ${old.toFixed(1)}`;
  },
  'after dark the lamps cost next to nothing': async (t) => {
    const day = await measure(t, 'game', 10), night = await measure(t, 'game', 22), of = (r) => middle(LAMPS.map((k) => r[k].ms));
    for (const k of LAMPS) console.log(`     ${k.padEnd(16)} by day ${day[k].ms.toFixed(1)} ms, at night ${night[k].ms.toFixed(1)} ms`);
    ensure(of(night) <= Math.max(of(day) * SLOWER.times, of(day) + SLOWER.ms), `${of(night).toFixed(1)} ms at night, ${of(day).toFixed(1)} by day`); return `${of(night).toFixed(1)} ms at night, ${of(day).toFixed(1)} by day`;
  },
};

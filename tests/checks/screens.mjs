// Every size of screen, upright and sideways: nothing on the screen covers anything else, and every page can be read and closed
import { ensure, same } from '../player.mjs';

/** Which of the things on the screen overlap, or hang over the edge. */
const clashes = (p, sels) => p.evaluate((sels) => {
  const all = sels.flatMap((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map((e) => { const r = e.getBoundingClientRect(); return { n: `${s}${e.ariaLabel ? ` ${e.ariaLabel}` : ''}`, l: r.left, t: r.top, r: r.right, b: r.bottom }; })).filter((q) => q.r > q.l && q.b > q.t), bad = [];
  all.forEach((a, i) => {
    if (a.l < -1 || a.t < -1 || a.r > innerWidth + 1 || a.b > innerHeight + 1) bad.push(`${a.n} hangs over the edge (${[a.l, a.t, a.r, a.b].map(Math.round)})`);
    all.slice(0, i).forEach((b) => { if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 2 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 2) bad.push(`${a.n} and ${b.n} overlap`); });
  });
  return bad;
}, sels);
// the clock sits on the rim of the little map: the two are one thing, the dial
const HUD = ['.hud > *', '.side .tool', '.dial', '.act button'], PAGES = ['Basket', 'Map', 'Decorate', 'Today', 'My farm', 'Menu'];
const screen = (w, h) => async (t) => {
  const p = await t.open({ level: 6, off: ['story', 'guide', 'trade'], size: [w, h], scale: 1, touch: true }); await p.wait(4.5);
  await p.near('shop'); const bad = await clashes(p, HUD);
  for (const page of PAGES) {
    await p.press(page); await p.wait(0.5);
    for (const b of await clashes(p, ['.panel'])) bad.push(`on the page ${page}: ${b}`);
    // what belongs to the town stays behind the page
    for (const s of await p.evaluate(() => ['.mini', '.hour', '.side .tool'].filter((s) => { const e = document.querySelector(s), r = e.getBoundingClientRect(), on = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e.contains(on); }))) bad.push(`${s} lies over the page ${page}`);
    if (await p.evaluate(() => document.querySelector('.panel') && document.querySelector('.panel').scrollWidth > document.querySelector('.panel').clientWidth + 2)) bad.push(`the page ${page} is wider than it can show`);
    if (!(await p.click('Close', '.panel'))) bad.push(`the page ${page} cannot be closed`);
    await p.wait(0.35);
  }
  // a few words from above leave the pages along the side alone
  await p.use('toystop', 'Ring the bell'); await p.wait(0.4); ensure((await p.words('.toast')).length, 'no words were shown'); bad.push(...await clashes(p, ['.toast', '.side .tool', '.dial', '.act button']));
  // a page with a picture of its own above it
  await p.press('Menu'); await p.press('Your character', '.panel'); await p.wait(0.8);
  for (const b of await clashes(p, ['.who > h1', '.who .card', '.stage .x'])) bad.push(`choosing a character: ${b}`);
  for (const s of ['.faces button', '.dyes button', '.card .btn']) for (const b of await clashes(p, [`.who ${s}`])) bad.push(`choosing a character: ${b}`);
  await p.press('Leave', '.who');
  same(bad, [], 'on the screen');
};
export default Object.fromEntries([[320, 568], [390, 844], [768, 1024], [568, 320], [844, 390], [1280, 720]].map(([w, h]) => [`${w} × ${h}`, screen(w, h)]));

// The player's own character: chosen at the start, worn everywhere, and changed later on
import { ensure, same } from '../player.mjs';

const TALL = [390, 760], WIDE = [844, 390];
const ALL = [['Miso', 'cat'], ['Kiko', 'puppy'], ['Lulu', 'rabbit'], ['Bao', 'panda'], ['Momo', 'redpanda'], ['Bibi', 'hamster']];
const chosen = (p) => p.evaluate(() => document.querySelector('.who .faces [aria-checked=true]')?.ariaLabel);
const pick = (p, name) => p.evaluate((n) => document.querySelector(`.who .faces [aria-label="${n}"]`).click(), name);
/** Who walks through the town, and whether all of them is there. */
const seen = (p) => p.evaluate(() => { const { me } = __paws; let parts = 0; me.g.traverse((o) => { if (o.isMesh) parts++; }); return { kind: me.kind, turn: me.turn, parts }; });
/** What lies outside of the screen, or over something else. */
const tidy = async (p) => {
  const out = await p.evaluate(() => [...document.querySelectorAll('.who h1, .who .card, .who .card *')].map((e) => [e.className || e.tagName, e.getBoundingClientRect()]).filter(([, b]) => b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || b.top < -1).map(([n]) => n));
  same(out, [], 'parts of the page that are cut off');
  const over = await p.evaluate(() => { const a = document.querySelector('.who h1').getBoundingClientRect(), b = document.querySelector('.who .card').getBoundingClientRect(); return a.right > b.left && a.bottom > b.top; });
  same(over, false, 'the heading lies under the page');
};
const begin = async (t, size) => { const p = await t.open({ morning: true, size, scale: 1, touch: true }); await p.press('Start', '.welcome'); await p.until(() => document.querySelector('.who.first'), 9); await p.wait(0.7); return p; };

export default {
  'a new player chooses who they are, and stays that': async (t) => {
    let p = await begin(t, TALL); await tidy(p);
    same(await p.evaluate(() => [...document.querySelectorAll('.who .x')].filter((e) => e.offsetParent).length), 0, 'ways out without choosing');
    for (const [name] of ALL) { await pick(p, name); await p.wait(0.15); same(await chosen(p), name, 'chosen'); }
    await pick(p, 'Bao'); await p.locator('.who .dyes button').nth(2).click(); await p.wait(0.3); await p.press('That is me!', '.who');
    same((await p.save('hero')), { kind: 'panda', turn: 0.32, chosen: true }, 'what is written down'); same(await seen(p), { kind: 'panda', turn: 0.32, parts: 8 }, 'who walks through the town');
    await p.until(() => document.querySelector('.scene-foot'), 15); await p.close();
    p = await t.open({ context: p.context() }); await p.wait(1);
    same(await seen(p), { kind: 'panda', turn: 0.32, parts: 8 }, 'who comes back'); same(await p.locator('.who').count(), 0, 'the question comes again');
  },
  'turn the table with a finger, with the keys, and by its things, sideways': async (t) => {
    const p = await begin(t, WIDE); await tidy(p);
    const swipe = async (dx) => { await p.mouse.move(200, 90); await p.mouse.down(); for (let i = 1; i <= 5; i++) await p.mouse.move(200 + (dx * i) / 5, 90); await p.mouse.up(); await p.wait(0.8); };
    await swipe(-90); same(await chosen(p), 'Kiko', 'after a swipe to the left'); await swipe(90); same(await chosen(p), 'Miso', 'after a swipe to the right');
    await p.keyboard.press('ArrowLeft'); await p.wait(0.8); same(await chosen(p), 'Bibi', 'after the left key');
    const b = await p.locator('.thing[aria-label="Miso"]').boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await p.wait(0.8); same(await chosen(p), 'Miso', 'after a tap on the one beside');
  },
  'whoever has played before is the kitten, and can change that': async (t) => {
    const p = await t.open({ level: 2, morning: true, off: ['story', 'guide'], size: TALL, scale: 1, touch: true }); await p.wait(1.5);
    same(await p.locator('.who').count(), 0, 'questions'); same(await p.save('hero'), { kind: 'cat', turn: 0, chosen: true }, 'at first');
    const face = () => p.evaluate(() => document.querySelector('.panel img')?.src.length);
    await p.press('Menu', '.tools'); await p.wait(0.3); const was = await face(); await p.press('Your character', '.panel'); await p.wait(0.6); await tidy(p);
    // out again without a change
    await pick(p, 'Kiko'); await p.press('Leave', '.who'); await p.wait(0.4); same((await seen(p)).kind, 'cat', 'after leaving');
    await p.press('Menu', '.tools'); await p.press('Your character', '.panel'); await p.wait(0.5); await pick(p, 'Lulu'); await p.press('That is me!', '.who'); await p.wait(0.5);
    same(await seen(p), { kind: 'rabbit', turn: 0, parts: 8 }, 'after choosing'); ensure(await p.evaluate(() => !document.querySelector('.staged')), 'the page is still there');
    await p.press('Menu', '.tools'); await p.wait(0.3); ensure(await face() !== was, 'the menu still shows the kitten');
  },
};

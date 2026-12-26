// Eyes for whoever tests by hand: does one step after the other in the game, and takes pictures.
//   node tests/look.mjs [--size 390x844] [--level 3] [--off story,guide] [--new] [--role tea] [--lang vi] [--scale 1] "step" "step" …
// Steps:
//   go 79.8,34        stand there            go stall         stand beside something that can be done (`acts` lists them)
//   tap Your stall    press a button         hold Plant 3     keep it pressed for 3 seconds
//   key ArrowUp 1.5   hold a key             wait 2           wait
//   on 3              tap through three things that are said, in a scene or in the town
//   shot [name]       a picture              read             what is written on the screen, and which buttons there are
//   acts              everything that can be done, and where
//   turn 844x390      turn the screen        hour 0…3         morning, noon, afternoon, evening
//   hide              no buttons and panels in the pictures
//   do <JavaScript>   runs in the page; `__paws` is the game: do __paws.save.bag.coins = 500
// `--new`: as a new player, with the first morning. `--role`: what that player begins as (`choose` for the cards). `--sources`: play the sources, so that `do` can import('/src/…').
// Pictures land in tests/out/look/. Errors of the page are told at the end, and make the exit code 1.
import { mkdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OUT, ROOT, asked, page, serve, serveSources, withBrowser } from './host.mjs';

const args = asked(), option = (name, other) => { const i = args.indexOf(`--${name}`); return i < 0 ? other : args.splice(i, 2)[1]; }, flag = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 && !!args.splice(i, 1); };
const size = option('size', '390x844').split('x').map(Number), level = option('level'), off = option('off'), role = option('role'), lang = option('lang'), scale = +option('scale', '1'), fresh = flag('new'), sources = flag('sources');

if (!process.env.LPT_PAGES) {
  if (!args.length) { console.error('What shall I do? See the first lines of tests/look.mjs.'); process.exit(2); }
  const env = sources ? { LPT_PAGES: 'none', LPT_SOURCES: await serveSources() } : { LPT_PAGES: await serve({ game: await page() }) };
  process.exit(await withBrowser(fileURLToPath(import.meta.url), env));
}

const { open, browser } = await import('./player.mjs');
const p = await open({ level, off: off?.split(','), size, scale, touch: size[0] < 1000, morning: fresh, role, lang, sources }), dir = join(OUT, 'look');
mkdirSync(dir, { recursive: true });
let n = 0, failed = false;
const DO = {
  async go(to) { const at = to.split(',').map(Number); if (at.length === 2 && at.every(Number.isFinite)) await p.stand(...at); else await p.near(to); await p.wait(0.9); },
  tap: (text) => p.press(text),
  async hold(what) {
    const [, text, s] = what.match(/^(.*?)\s+([\d.]+)$/) ?? [null, what, 1];
    const at = await p.evaluate((t) => { const all = [...document.querySelectorAll('button')].filter((e) => e.offsetParent && !e.disabled), says = (f) => all.find((e) => [e.ariaLabel, e.textContent].some((x) => x && f(x.trim()))), b = (says((x) => x === t) ?? says((x) => x.startsWith(t)))?.getBoundingClientRect(); return b && [b.x + b.width / 2, b.y + b.height / 2]; }, text);
    if (!at) throw new Error(`no button "${text}"`);
    await p.mouse.move(...at); await p.mouse.down(); await p.wait(+s); await p.mouse.up();
  },
  async key(what) { const [k, s = 0.1] = what.split(/\s+/); await p.keyboard.down(k); await p.wait(+s); await p.keyboard.up(k); },
  wait: (s) => p.wait(+s),
// the first tap shows the whole line, the second goes on
  async on(times = 1) {
    const tap = () => p.evaluate(() => { const s = document.querySelector('.scene-foot .words:not([disabled])') ?? document.querySelector('.strip:not([hidden]) .words:not([disabled])'), said = s?.textContent; s?.click(); return said; });
    for (let i = 0; i < +times; i++) { const said = await tap(); await p.wait(0.15); if (said && await p.evaluate(() => (document.querySelector('.scene-foot .words') ?? document.querySelector('.strip .words'))?.textContent) === said) await tap(); await p.wait(1); }
  },
  async shot(name) { const file = join(dir, `${name || `look-${++n}`}.jpg`); await p.screenshot({ path: file, type: 'jpeg', quality: 86 }); console.log(`picture ${relative(ROOT, file).replaceAll('\\', '/')}`); },
  async read() { console.log(JSON.stringify(await p.evaluate(() => { const seen = (e) => e.offsetParent && !e.hidden; return { buttons: [...document.querySelectorAll('button')].filter(seen).map((e) => `${(e.ariaLabel ?? e.textContent).trim()}${e.disabled ? ' (off)' : ''}`), panel: document.querySelector('.panel')?.innerText, says: [...document.querySelectorAll('.strip, .toast, .scene-foot, .bubble')].filter(seen).map((e) => e.innerText), cat: [__paws.me.pos.x, __paws.me.pos.z].map((v) => +v.toFixed(1)), mode: __paws.mode }; }), null, 1)); },
  async acts() { console.log(await p.evaluate(() => __paws.acts().map((a) => `${a.key.padEnd(18)} ${a.text.padEnd(26)} ${a.at.x.toFixed(1)}, ${a.at.z.toFixed(1)}`).join('\n'))); },
  async turn(to) { const [width, height] = to.split('x').map(Number); await p.setViewportSize({ width, height }); await p.wait(0.6); },
  async hour(h) { await p.evaluate((h) => { __paws.day.t = h * 75 + 4; }, +h); await p.wait(0.5); },
  hide: () => p.evaluate(() => { document.getElementById('ui').style.display = 'none'; }),
  async do(js) { const r = await p.evaluate(`(async () => { const r = await (async () => { ${/^\s*(return|const|let|for|if|\{)/.test(js) || js.includes(';') ? js : `return (${js})`} })(); return r === undefined ? undefined : JSON.stringify(r); })()`); if (r !== undefined) console.log(r); },
};
for (const step of args) {
  const [, what, rest] = step.trim().match(/^(\w+)\s*([\s\S]*)$/) ?? [];
  try { if (!DO[what]) throw new Error(`I do not know "${what}"`); await DO[what](rest); } catch (e) { failed = true; console.log(`FAILED at "${step}": ${e.message.split('\n')[0]}`); await DO.shot('failed').catch(() => {}); break; }
}
if (p.errors.length) console.log(`Errors in the console:\n${[...new Set(p.errors)].join('\n')}`);
await browser.close();
process.exit(failed || p.errors.length ? 1 : 0);

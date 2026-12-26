// Plays the game by itself and says what works. One line for each check, and exit code 1 when one of them failed.
//   npm test                         everything but the measuring of speed
//   npm test -- chapters save        only these groups
//   npm test -- --only "chapter 4"   only checks with this in their name
//   npm test -- screens --lang vi    in another language (checks that read what is written want English)
//   npm test -- --list               what there is
//   npm test -- speed --base HEAD~1  how fast it is, compared with an earlier commit
// A check that fails is played once more at the end, alone: a busy computer fails good ones. Pictures of failures: tests/out/.
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OUT, ROOT, asked, page, pageOf, serve, serveSources, takeTurn, withBrowser } from './host.mjs';

const args = asked(), option = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? undefined : args.splice(i, 2)[1]; }, flag = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 && !!args.splice(i, 1); };
const only = option('only')?.toLowerCase(), base = option('base'), lang = option('lang') ?? process.env.LPT_LANG ?? '', jobs = +(option('jobs') ?? 4), list = flag('list');

// the head of a file is all that is needed to choose from: the checks themselves want a browser
const dir = join(ROOT, 'tests/checks');
const about = Object.fromEntries(readdirSync(dir).map((f) => [f.slice(0, -4), readFileSync(join(dir, f), 'utf8')]).map(([name, text]) => [name, { line: text.match(/^\/\/ (.*)/)?.[1] ?? '', sources: /sources: true/.test(text), alone: /export const alone = true/.test(text) }]));
const unknown = args.filter((a) => !about[a]);
if (unknown.length || !(jobs >= 1)) { console.error(`What is ${unknown.join(', ') || '--jobs'}? Groups: ${Object.keys(about).join(', ')}`); process.exit(2); }
if (list) { for (const [name, a] of Object.entries(about)) console.log(`${name.padEnd(10)} ${a.line}`); process.exit(0); }
const groups = args.length ? args : Object.keys(about).filter((g) => !about[g].alone || only);

if (!process.env.LPT_PAGES) {
  const turn = await takeTurn(), t = Date.now();
  rmSync(join(OUT, 'failed'), { recursive: true, force: true });
  const pages = { game: await page(), ...(base && { base: await pageOf(base) }) };
  const env = { LPT_PAGES: await serve(pages), LPT_SOURCES: groups.some((g) => about[g].sources) ? await serveSources() : '', LPT_SIZE: String(pages.game.length), LPT_BASE: base ?? '', LPT_LANG: lang };
  const code = await withBrowser(fileURLToPath(import.meta.url), env);
  console.log(`${((Date.now() - t) / 1000).toFixed(0)} s`);
  turn.close();
  process.exit(code);
}

const { browser, table, unsaid } = await import('./player.mjs');
const todo = [];
for (const g of groups) for (const [name, play] of Object.entries((await import(`./checks/${g}.mjs`)).default)) if (!only || `${g} ${name}`.toLowerCase().includes(only)) todo.push({ g, name, play, alone: about[g].alone });
const done = [];

async function check(c, again) {
  const t = Date.now(), at = table();
  let wrong = '', note = '';
  try {
    note = (await c.play(at)) ?? '';
    if (!at.forgives && at.errors().length) wrong = `errors in the console: ${[...new Set(at.errors())].join(' | ').slice(0, 400)}`;
  } catch (e) { wrong = `${e.message.split('\n')[0].slice(0, 500)}${at.errors().length ? ` (and in the console: ${at.errors()[0].slice(0, 200)})` : ''}`; }
  const file = join(OUT, 'failed', `${c.g}-${c.name}`.replace(/\W+/g, '-'));
  if (wrong && at.last()) {
    // what it looked like, and what the game knew
    await at.last().screenshot({ path: `${file}.png` }).catch(() => {});
    const state = await at.last().evaluate(() => ({ at: window.__paws?.me.pos.toArray(), buttons: [...document.querySelectorAll('button')].filter((e) => e.offsetParent).map((e) => e.ariaLabel ?? e.textContent.trim()), events: window.__log, save: window.__paws?.save })).catch(() => null);
    if (state) writeFileSync(`${file}.json`, JSON.stringify({ wrong, ...state }, null, 1));
  }
  await at.clear();
  const secs = `${((Date.now() - t) / 1000).toFixed(0)} s`, name = `${c.g}: ${c.name}`;
  if (wrong && !again && !c.alone) { console.log(`  ?  ${name} (${secs}) ${wrong}\n     plays again at the end, alone`); return false; }
  done.push({ name, wrong, shaky: again && !wrong });
  console.log(`${wrong ? 'FAIL' : again ? 'PASS on the second try' : 'PASS'} ${name} (${secs})${wrong ? ` ${wrong}\n     see ${file}.png` : note && ` ${note}`}`);
  return true;
}

const second = [], queue = todo.filter((c) => !c.alone);
await Promise.all(Array.from({ length: jobs }, async () => { for (let c; (c = queue.shift());) if (!(await check(c, false))) second.push(c); }));
for (const c of second) await check(c, true);
for (const c of todo.filter((q) => q.alone)) await check(c, false);

const failed = done.filter((d) => d.wrong), shaky = done.filter((d) => d.shaky);
console.log(`\n${done.length - failed.length} of ${done.length} checks passed${shaky.length ? `, ${shaky.length} of them only on the second try: ${shaky.map((d) => d.name).join(', ')}` : ''}.${failed.length ? ` FAILED: ${failed.map((d) => d.name).join(', ')}` : ''}`);
if (unsaid.size) console.log(`Not translated: ${[...unsaid].map((s) => JSON.stringify(s)).join(', ')}`);
if (!done.length) console.log('Nothing matched, so nothing was checked.');
await browser.close();
process.exit(failed.length || !done.length ? 1 : 0);

// What the robots need around them: the game as it ships, the game as sources, one browser, and only one big run at a time.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { createServer as http } from 'node:http';
import { createServer as net } from 'node:net';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, createServer as vite, runnerImport } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(here, '..');
export const OUT = join(here, 'out');
const BROWSER = process.env.FALCON_BROWSER ?? join(homedir(), '.claude/skills/falcon-browser/tools/falcon-browser.mjs');

/** dist/index.html as `npm run build` would make it, but kept in memory: the real dist stays as it is. */
export async function page(root = ROOT) {
  const made = await build({ root, configFile: join(root, 'vite.config.ts'), logLevel: 'error', build: { write: false } });
  return (Array.isArray(made) ? made[0] : made).output.find((f) => f.fileName === 'index.html').source;
}

/** The page of an earlier commit, to compare with. Its sources lie in tests/out/base for as long as it is being built. */
export async function pageOf(commit) {
  const dir = join(OUT, 'base');
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const tar = spawnSync('git', ['archive', commit, 'src', 'index.html', 'vite.config.ts', 'package.json', 'tsconfig.json'], { cwd: ROOT, maxBuffer: 1e9 });
  if (tar.status) throw new Error(`No commit "${commit}": ${tar.stderr}`);
  const got = spawnSync('tar', ['-x'], { cwd: dir, input: tar.stdout });
  if (got.status) throw new Error(`Could not unpack ${commit}: ${got.stderr}`);
  try { return await page(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** Figures of the game itself, like `PLOTS` in core/citymap.ts. Works for files that only hold figures. */
export const figures = async (file) => (await runnerImport(join(ROOT, 'src', file), { configFile: false, logLevel: 'error' })).module;

const listen = (server, port) => new Promise((ok, no) => { server.once('error', no).listen(port, '127.0.0.1', () => ok(server)); });

/** Serves each page under its own name: { game: html, base: html } → http://127.0.0.1:…/game */
export async function serve(pages) {
  const server = await listen(http((q, r) => {
    const html = pages[q.url.split('?')[0].slice(1)];
    r.writeHead(html ? 200 : 404, { 'content-type': 'text/html' }).end(html);
  }), 0);
  return `http://127.0.0.1:${server.address().port}/`;
}

/** The sources, module by module, so that a check can ask the game's own code. Nothing reloads while a check looks at it. */
export async function serveSources() {
  const server = await vite({ root: ROOT, configFile: false, cacheDir: join(OUT, 'vite'), logLevel: 'error', server: { host: '127.0.0.1', port: 5210, hmr: false, watch: null } });
  await server.listen();
  return server.resolvedUrls.local[0];
}

/** Too many pages at once make good checks fail, so a second big run waits until the first one is over. */
export async function takeTurn(minutes = 9) {
  for (let i = 0; ; i++) {
    try { return await listen(net(), 5209); } catch (e) {
      if (e.code !== 'EADDRINUSE') throw e;
      if (i === 0) console.log('Another run is going on; waiting for it to end.');
      if (i > minutes * 30) throw new Error(`Still busy after ${minutes} minutes. Try again later.`);
      await new Promise((ok) => setTimeout(ok, 2000));
    }
  }
}

/** What was asked for on the command line. The browser tool goes through a shell, which would spoil quotes and new lines, so it travels beside it. */
export const asked = () => (process.env.LPT_ARGS ? JSON.parse(process.env.LPT_ARGS) : process.argv.slice(2));

/** Runs one of our scripts with a browser at hand (FALCON_CDP_URL), and gives back its exit code. Never starts a browser itself: see the falcon-browser skill. */
export async function withBrowser(script, env) {
  if (!existsSync(BROWSER)) throw new Error(`The falcon-browser tool is not at ${BROWSER}. Falcon IDE installs it; or set FALCON_BROWSER to where it is.`);
  if (!existsSync(join(here, 'node_modules/playwright-core'))) throw new Error('Once, before the first run: npm install --prefix tests');
  mkdirSync(OUT, { recursive: true });
  const { PLOTS } = await figures('core/citymap.ts'), { LOTS } = await figures('core/map.ts');
  const child = spawn(process.execPath, [BROWSER, 'cdp', '--', process.execPath, script], { cwd: ROOT, env: { ...process.env, LPT_PLOTS: JSON.stringify(PLOTS), LPT_LOTS: JSON.stringify(LOTS), LPT_ARGS: JSON.stringify(process.argv.slice(2)), ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const way of ['stdout', 'stderr']) child[way].on('data', (d) => process[way].write(String(d).replace(/^.*Headless browser found.*\r?\n/gm, '')));
  return new Promise((ok) => { child.on('close', (code) => ok(code ?? 1)); });
}

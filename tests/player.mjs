// A robot that plays: opens the game and does what a player does, through the same buttons. It finds every place by asking the
// game (`__paws.acts()`), so moving a shop or a house breaks no check.
import { chromium } from 'playwright-core';

export const browser = await chromium.connectOverCDP(process.env.FALCON_CDP_URL);
/** Lines the browser writes about the network of a test page; they say nothing about the game. */
const NOISE = /Failed to load resource|CORS policy|AudioContext encountered/;
/** Where houses can be built: `PLOTS` of src/core/citymap.ts. */
const PLOTS = JSON.parse(process.env.LPT_PLOTS ?? '[]');

/**
 * Opens the game. `level`: chapter, from 1. `off`: modules to leave out. `sources`: play the sources instead of the build, so
 * that `import('/src/…')` works in the page. `morning`: let the first morning come. `role`: what a new player begins as.
 * `lang`: what the game speaks; the robot goes on pressing buttons by their English words. `context`: go on with this save.
 */
export async function open({ level, off = [], sources = false, size = [800, 420], scale = 0.5, touch = false, morning = false, role, lang = process.env.LPT_LANG, context, before, url = sources ? process.env.LPT_SOURCES : `${process.env.LPT_PAGES}game` } = {}) {
  context ??= await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: scale, hasTouch: touch });
  const p = await context.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('crash', () => p.errors.push('the page crashed'));
  p.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) p.errors.push(m.text().slice(0, 300)); });
  // what the game tells the Falcon SDK: levelStart0, win, lose …
  await p.addInitScript(() => {
    window.__log = [];
    const t = setInterval(() => { const g = window.__FALCON_GAME__; if (!g) return; clearInterval(t); for (const e of ['levelStart', 'win', 'lose']) g.on(e, (d) => __log.push(e + (d?.index ?? ''))); }, 1);
  });
  if (before) await p.addInitScript(...before);
  const query = new URLSearchParams({ mock: 1, ...(level && { level }), ...(role && { role }), ...(lang && { lang }), ...(off.length && { off: off.join() }) });
  await p.goto(`${url}?${query}`);
  await robot(p).ready(morning);
  // what the first morning would have written down
  if (role && !morning) await p.evaluate((r) => { __paws.save.trade.career = __paws.save.letter.first = r; }, role);
  return p;
}

/** Teaches a page to play. */
export function robot(p) {
  const wait = (s) => p.waitForTimeout(s * 1000);
  /** the button that can be pressed and says `text`; if there is none, the first whose text begins so */
  const click = (text, within = '') => p.evaluate(([english, w]) => {
    const t = window.__paws?.tr?.(english) ?? english;
    const all = [...document.querySelectorAll(`${w} button`)].filter((b) => !b.disabled && b.offsetParent), says = (f) => all.find((b) => [b.ariaLabel, b.textContent].some((s) => s && f(s.trim())));
    const e = says((s) => s === t) ?? says((s) => s.startsWith(t));
    e?.click();
    return !!e;
  }, [text, within]);
  const words = (sel) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent).map((e) => e.textContent.trim()).filter(Boolean), sel);
  const until = async (f, seconds = 20, arg) => { await p.waitForFunction(f, arg, { timeout: seconds * 1000, polling: 60 }).catch(() => { throw new Error(`never within ${seconds} s: ${String(f).slice(0, 160)}${arg === undefined ? '' : ` with ${JSON.stringify(arg)}`}`); }); };

  return Object.assign(p, {
    wait, click, words, until,
    async ready(morning = false) {
      await until(() => window.__paws?.save.progress.chapter >= 0, 60);
      if (!morning) await p.evaluate(() => { const { hero, letter, welcome } = __paws.save; if (hero) hero.chosen = true; if (welcome) welcome.seen = true; if (letter) letter.open = true; });
      await wait(0.6);
    },
    /** A copy of the save, or of one module's part of it. */
    save: (part) => p.evaluate((k) => JSON.parse(JSON.stringify(k ? __paws.save[k] : __paws.save)), part),
    /** Presses a button, waiting for it to appear. */
    async press(text, within = '', seconds = 9) {
      const end = Date.now() + seconds * 1000;
      while (!(await click(text, within))) {
        if (Date.now() > end) throw new Error(`no button "${text}"${within && ` in ${within}`}; there is: ${(await words(`${within} button`)).join(' / ') || 'none'}`);
        await wait(0.06);
      }
      await wait(0.08);
    },
    /** Closes the open page of the UI. (`close` is the browser's: it shuts the tab.) */
    shut: async () => { if (await click('Close', '.panel')) await wait(0.15); },
    stand: async (x, z) => { await p.evaluate(([x, z]) => __paws.me.pos.set(x, 0, z), [x, z]); await wait(0.08); },
    where: () => p.evaluate(() => [__paws.me.pos.x, __paws.me.pos.z]),
    /** The keys of everything that can be done anywhere, or of what begins with `key`. */
    acts: (key = '') => p.evaluate((k) => __paws.acts().filter((a) => a.key.startsWith(k)).map((a) => a.key), key),
    /** Stands beside something, close enough to do it. */
    async near(key) {
      // plots are only offered to whoever is in their part of the town
      const plot = PLOTS.find((q) => `plot_${q.id}` === key);
      if (plot) await this.stand(plot.x, plot.z + 6);
      // on a platform and on the dock one stands on the very spot: in front of it are the rails, or the water
      for (const [dx, dz] of [...(/^(station_|fish)/.test(key) ? [] : [[0, 0.5]]), [0, 0], [0.5, 0], [-0.5, 0], [0, -0.5]]) {
        for (let i = 0; i < 14; i++) {
          const found = await p.evaluate(([key, dx, dz, first]) => {
            const a = __paws.acts().find((q) => q.key === key);
            if (!a) return null;
            if (first) __paws.me.pos.set(a.at.x + dx * a.r, 0, a.at.z + dz * a.r);
            return __paws.reach().some((q) => q.key === key);
          }, [key, dx, dz, i === 0]);
          // the button itself is drawn with the next picture
          if (found) return wait(0.1);
          if (found === null && i > 8) throw new Error(`nothing called "${key}" to do; there is: ${(await this.acts()).join(' ')}`);
          await wait(0.08);
        }
      }
      throw new Error(`cannot get close enough to "${key}"`);
    },
    /** Goes to something and presses its button. */
    async use(key, text) {
      await this.near(key);
      await this.press(text ?? await p.evaluate((k) => __paws.acts().find((a) => a.key === k).text, key), '.act');
    },
    /** What the round button at the bottom offers now. */
    offered: () => words('.act button'),

    // ── everyday work
    give: (items) => p.evaluate((o) => { Object.assign(__paws.save.bag.items, o); }, items),
    rich: (coins = 400) => p.evaluate((n) => { __paws.save.bag.coins += n; }, coins),
    /** Plants, waters and harvests the first six beds; ripening is hurried. */
    async grow(crop) {
      await p.evaluate((c) => { __paws.save.farm.seed = c; }, crop);
      for (let i = 0; i < 6; i++) { await this.use(`bed${i}`, 'Plant'); await this.press('Water', '.act'); }
      await until(() => __paws.save.farm.beds.filter((b) => b?.wet).length === 6);
      await p.evaluate(() => { for (const b of __paws.save.farm.beds) if (b) b.t += 60; });
      for (let i = 0; i < 6; i++) await this.use(`bed${i}`, 'Harvest');
      await until(() => !__paws.save.farm.beds.some(Boolean));
    },
    async store(tab) { await this.use('shop', 'Store'); await this.press(tab, '.tabs'); },
    async buy(name, n) {
      await this.store('Goods');
      for (let i = 0; i < n; i++) {
        const ok = await p.evaluate((name) => { const b = [...document.querySelectorAll('.panel .item')].find((e) => e.querySelector('b').textContent.startsWith(name))?.querySelector('.btn'); if (!b || b.disabled) return false; b.click(); return true; }, name);
        if (!ok) throw new Error(`cannot buy ${name}`);
        await wait(0.03);
      }
      await this.shut();
    },
    /** Puts all there is on the stall, as cheap as can be. */
    async sell() {
      await this.use('stall', 'Your stall');
      for (let i = 0; i < 12; i++) if (!(await p.evaluate(() => { const c = document.querySelector('.panel .grid .cell'); if (!c || !document.querySelector('.tray.none')) return false; c.click(); return true; }))) break;
      await p.evaluate(() => { for (let i = 0; i < document.querySelectorAll('.panel .seg').length; i++) document.querySelectorAll('.panel .seg')[i].firstChild.click(); });
      await this.shut();
    },
    async cook(name) {
      await this.use('stove', 'Cook');
      const ok = await p.evaluate((n) => { const b = [...document.querySelectorAll('.panel .item')].find((e) => e.querySelector('b').textContent === n)?.querySelector('.btn'); if (!b || b.disabled) return false; b.click(); return true; }, name);
      if (!ok) throw new Error(`cannot cook ${name}`);
      await wait(0.2);
      for (let i = 0; i < 60 && await p.evaluate(() => !!document.querySelector('.play')); i++) { await p.keyboard.press('Space'); await wait(0.13); }
      await wait(1.1);
    },
    /** One throw of the line; tells whether a fish was landed. */
    async fish() {
      await this.use('fish', 'Fish');
      await until(() => [...document.querySelectorAll('.act button')].some((e) => e.textContent.includes('Pull')), 15);
      await this.press('Pull!', '.act');
      const landed = await p.evaluate(() => new Promise((done) => {
        let down = false;
        const key = (t) => window.dispatchEvent(new KeyboardEvent(t, { code: 'Space' })), before = __paws.save.stats.caught ?? 0;
        const t = setInterval(() => {
          const bar = document.querySelector('.reel .bar'), pic = document.querySelector('.reel img');
          if (!bar) { clearInterval(t); if (down) key('keyup'); setTimeout(() => done((__paws.save.stats.caught ?? 0) - before), 50); return; }
          const want = 1 - parseFloat(pic.style.top) / 100 > parseFloat(bar.style.bottom) / 100 + parseFloat(bar.style.height) / 200;
          if (want !== down) { down = want; key(down ? 'keydown' : 'keyup'); }
        }, 8);
      }));
      await wait(1);
      return landed;
    },
    /** Stops a neighbour where they are, sends the others out of the way, and presses a button beside them. */
    async talk(id, button) {
      // they may be called to the stall in the same moment, or somebody is in the way: once more, from another side
      for (let i = 0; i < 16; i++) {
        await p.evaluate(([id, a]) => {
          const f = __paws.folk.find((q) => q.id === id), { x, z } = f.a.pos, halt = (q) => { q.task = null; q.path = []; q.strolling = false; q.t = 6; };
          halt(f);
          for (const q of __paws.folk) if (q !== f && !['bear', 'pig'].includes(q.id) && Math.hypot(q.a.pos.x - x, q.a.pos.z - z) < 4) { halt(q); q.a.pos.x += 9; }
          __paws.me.pos.set(x + Math.sin(a) * 0.9, 0, z + Math.cos(a) * 0.9);
        }, [id, i * 2.1]);
        await wait(0.14);
        if (await click(button, '.act')) return wait(0.1);
      }
      throw new Error(`no button "${button}" beside ${id}; there is: ${(await this.offered()).join(' / ') || 'none'}`);
    },
    /** Brings somebody what they ordered; false when nobody is waiting for anything. */
    async deliver() {
      const who = await p.evaluate(() => { for (const [id, o] of Object.entries(__paws.save.orders)) { const have = __paws.save.bag.items; have[o.item] = (have[o.item] ?? 0) + o.n; return id; } });
      if (!who) { await wait(0.6); return false; }
      await this.talk(who, 'Deliver');
      await p.evaluate(() => document.querySelector('.panel .item .btn').click());
      await wait(0.1);
      await this.shut();
      return true;
    },
    /** The next step of something on the farm, or of the house (`raise('house')`): pays for it, and leaves the carpenter to it. */
    async raise(id) {
      // sites are only offered to whoever is not too far away
      await this.stand(...(id === 'house' ? [79.8, 37.4] : [56, 81.7]));
      await this.near(`work_${id}`);
      await this.press('Build', '.act'); await wait(0.25);
      await this.press('Build,', '.act');
      await until((id) => !!__paws.save.works.busy[id], 4, id);
    },
    /** The carpenter has worked long enough: whatever is being built stands in a moment. */
    async finish() {
      await p.evaluate(() => { for (const b of [...Object.values(__paws.save.city?.built ?? {}).filter((b) => b.done > Date.now())]) b.done = Date.now(); for (const b of Object.values(__paws.save.works?.busy ?? {})) b.until = Date.now(); });
      await until(() => !Object.keys(__paws.save.works?.busy ?? {}).length, 6);
    },
    /** What has been standing for long: { coop: 2, house: 1 } */
    stands: (done) => p.evaluate((d) => { Object.assign(__paws.save.works.done, d); }, done),
    async build(plot, name) {
      await this.use(`plot_${plot}`, 'Build here');
      await wait(0.25);
      if (name) await p.evaluate((n) => [...document.querySelectorAll('.houses button')].find((e) => e.ariaLabel === n)?.click(), name);
      await this.press('Build,', '.act');
      await until((id) => !!__paws.save.city.built[id], 4, plot);
    },
    /** Houses that have been standing for some hours: { g1: 'cottage' } */
    houses: (built) => p.evaluate((built) => { const c = __paws.save.city, t = Date.now() - 3 * 36e5; for (const [id, m] of Object.entries(built)) c.built[id] = { m, roof: '#e0664a', wall: '#fff4dc', n: Object.keys(c.built).length, done: t, rent: t, time: 60 }; }, built),
    /** Says hello to so many townspeople. */
    async greet(n) {
      const count = () => p.evaluate(() => __paws.save.stats.greeted ?? 0), before = await count(), seen = [];
      await this.near('notice');
      for (let i = 0; i < 80 && await count() < before + n; i++) {
        const a = await p.evaluate((seen) => { const q = __paws.acts().find((a) => a.key.startsWith('hi_') && !seen.includes(a.key)); return q && [q.key, q.at.x, q.at.z]; }, seen);
        if (!a) { await wait(0.5); continue; }
        seen.push(a[0]);
        await this.stand(a[1] + 0.3, a[2] + 0.75);
        if (await click('Say hello', '.act')) { await wait(0.15); await click('Skip', '.strip'); }
      }
      if (await count() < before + n) throw new Error(`only ${await count() - before} of ${n} said hello`);
    },

    // ── chapters
    won: (seconds = 40) => until(() => __log.at(-1) === 'win', seconds),
    async next() { await until(() => document.querySelector('.panel .end'), 8); await this.press('Next chapter', '.panel'); await wait(0.3); },

    // ── behind a counter, and in a scene: things have a button lying over them, and what is said is tapped through
    thing: (name) => p.locator(`.thing[aria-label="${name}"]`),
    async take(name) { const e = this.thing(name); await e.waitFor({ state: 'visible', timeout: 12000 }); await e.evaluate((b) => b.click()); await wait(0.07); },
    /** Listens until something like this is on the screen. */
    async listen(sel, seconds = 40) {
      const end = Date.now() + seconds * 1000;
      while (!(await p.evaluate((s) => { if ([...document.querySelectorAll(s)].some((e) => !e.hidden)) return true; document.querySelector('.scene-foot .words:not([disabled])')?.click(); return false; }, sel))) {
        if (Date.now() > end) throw new Error(`the scene never came to ${sel}`);
        await wait(0.1);
      }
    },
  });
}

/** With another language: words that nobody has translated, wherever a check came by. */
export const unsaid = new Set();
/** One check's own pages. Whatever goes wrong in them fails the check, unless it `forgives`. */
export function table() {
  const pages = [];
  return {
    forgives: false,
    async open(options) { const p = await open(options); pages.push(p); return p; },
    errors: () => pages.flatMap((p) => p.errors),
    last: () => pages.at(-1),
    async clear() {
      if (process.env.LPT_LANG) for (const p of pages) for (const s of await p.evaluate(() => __paws.unsaid()).catch(() => [])) unsaid.add(s);
      await Promise.all([...new Set(pages.map((p) => p.context()))].map((c) => c.close().catch(() => {})));
    },
  };
}

export const same = (is, should, what) => { if (JSON.stringify(is) !== JSON.stringify(should)) throw new Error(`${what}: ${JSON.stringify(is)} instead of ${JSON.stringify(should)}`); };
export const ensure = (ok, what) => { if (!ok) throw new Error(what); };

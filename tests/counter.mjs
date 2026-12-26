// The robot behind a counter: pours, ties and bakes what is asked for, until the shift is over.
/** What a good cup needs: milk, strawberries, honey, mint, pearls, shaking, and the straw. Follows modules/tea/data.ts. */
const TEA = { plain: {}, berry: { berry: 2, shake: 1, straw: 'Thin straw' }, milk: { milk: 1, pearls: 1, shake: 1, straw: 'Wide straw' }, honey: { honey: 1, shake: 1, straw: 'Thin straw' }, mint: { mint: 2, straw: 'Thin straw' }, berrymilk: { milk: 1, berry: 2, shake: 1, straw: 'Thin straw' }, sunset: { berry: 1, honey: 1, mint: 1, shake: 1, straw: 'Thin straw' }, cloud: { milk: 1, honey: 2, pearls: 1, shake: 1, straw: 'Wide straw' } };
const COUNTER = { tea: 'teastand', flowers: 'flowercart', cake: 'caketable' };
const shown = (p, text) => p.evaluate((t) => [...document.querySelectorAll('.stage button')].some((e) => e.offsetParent && !e.disabled && (e.ariaLabel ?? e.textContent).trim() === t), text);
const ordered = async (p) => { await p.until(() => document.querySelector('.shop-order:not([hidden])'), 15); await p.wait(0.5); };
export const enter = async (p, kind) => { await p.use(COUNTER[kind]); await ordered(p); };

async function tea(p) {
  const { at, drink, ice } = await p.evaluate(() => { const s = __paws.save.tea.shift; return { at: s.at, ...s.jobs[s.at].order }; }), need = TEA[drink];
  if (!need) throw new Error(`How is "${drink}" made? Add it to TEA in tests/counter.mjs`);
  // the ends of the tray are out of sight on a narrow screen
  const from = async (side, name, n = 0) => { for (let i = 0; i < n; i++) { if (await p.thing(name).evaluate((b) => b.hidden)) { await p.press(`More on the ${side}`); await p.wait(0.5); } await p.take(name); } };
  const pour = async (name) => { await p.take(name); await p.until(() => document.querySelector('.thing.held'), 4); await p.until(() => !document.querySelector('.thing.held'), 12); await p.wait(0.15); };
  await from('left', 'Pearls', need.pearls); await from('left', 'Honey', need.honey); await from('left', 'Strawberries', need.berry);
  await pour('Tea'); if (need.milk) await pour('Milk');
  await from('right', 'Ice', ice); await from('right', 'Mint', need.mint); await p.wait(0.5); await from('right', 'Lid', 1);
  if (need.shake) { await p.wait(0.1); await p.take('Cup'); await p.until(() => !document.querySelector('.thing.held'), 12); }
  if (need.straw) await p.take(need.straw);
  await p.wait(0.35); await p.take('Cup');
  await p.until((n) => (__paws.save.tea.shift?.at ?? 99) > n, 8, at);
}
/** Puts on whatever lights up; whoever has some skill has to ask for the lights. */
async function dress(p) {
  const lit = () => p.evaluate(() => [...document.querySelectorAll('.thing.glow:not([hidden])')].map((e) => e.ariaLabel));
  if (!(await lit()).length) { await p.evaluate(() => document.querySelector('.shop-order button')?.click()); await p.wait(0.2); }
  // the lights go out for a moment between one thing and the next
  for (let i = 0, dark = 0; i < 60 && dark < 4; i++) { const g = await lit(); if (g.length) { dark = 0; await p.take(g[i % g.length]); } else dark++; await p.wait(0.13); }
  await p.wait(0.3); await p.press('Show it');
}
export const SERVE = {
  tea,
  async flowers(p) {
    await dress(p); await p.until(() => [...document.querySelectorAll('button')].some((e) => e.offsetParent && e.textContent.trim() === 'Hand it over'), 9); await p.wait(0.4);
    await p.evaluate(() => { const all = [...document.querySelectorAll('.pick button')].filter((b) => !b.disabled), bow = (b) => /bow/i.test(b.ariaLabel ?? ''); all.find(bow)?.click(); all.find((b) => !bow(b) && b.textContent.trim() !== 'Hand it over')?.click(); });
    await p.wait(0.25); await p.press('Hand it over');
  },
  async cake(p) {
    // the clock cake asks what shall mark the hours while it is in the oven
    for (let i = 0; i < 24 && !(await shown(p, 'Take it out')); i++) { if (await shown(p, 'Stir')) await p.take('Stir'); else await p.click('Strawberries', '.stage'); await p.wait(0.7); }
    await p.take('Take it out'); await p.wait(1.3); await dress(p);
  },
};
const over = (p) => p.evaluate(() => [...document.querySelectorAll('button')].some((e) => e.offsetParent && e.textContent.trim() === 'Another shift'));
/** Serves whoever comes until the shift is over, and tells how many that were. */
export async function serve(p, kind) {
  let n = 0;
  for (; n < 9 && !(await over(p)); n++) {
    const at = (await p.save(kind)).shift.at;
    await SERVE[kind](p);
    await p.until(([k, at]) => (__paws.save[k].shift?.at ?? 99) > at, 12, [kind, at]);
    await p.until(() => document.querySelector('.shop-order:not([hidden])') || [...document.querySelectorAll('button')].some((e) => e.offsetParent && e.textContent.trim() === 'Another shift'), 15);
    await p.wait(0.6);
  }
  return n;
}

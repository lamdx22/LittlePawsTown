// The scenes: the first morning in each of the trades, and the four o'clock train both ways
import { ensure, same } from '../player.mjs';

const thing = (name) => `.thing[aria-label="${name}"]:not([hidden])`;
const morning = (i, start, career, play, size, after) => async (t) => {
  // a new player gets no cards for now (START in trade/data.ts), but can ask for them
  const p = await t.open({ level: 1, morning: true, role: 'choose', size, scale: 1, touch: true }); await p.press('Start', '.welcome'); await p.press('That is me!', '.who');
  await p.until(() => document.querySelector('.scene-foot'), 15); await p.listen('.trades'); await p.wait(0.3);
  await p.locator('.trades .answer').nth((i + 1) % 4).evaluate((b) => b.click()); await p.wait(0.4); await p.locator('.trades .answer').nth(i).evaluate((b) => b.click()); await p.wait(0.8);
  await p.press(start); await play(p); await p.listen('.prize-trade'); await p.wait(0.4);
  same((await p.save('trade')).career, career, 'trade'); await p.press({ farmer: 'To the farm', angler: 'To the garden' }[career] ?? 'To the square'); await p.wait(2.6); await after?.(p);
  // it comes only once
  await p.reload(); await p.ready(true); await p.wait(4); same(await p.evaluate(() => !!document.querySelector('.scene-foot')), false, 'the morning comes again');
};
const water = async (p) => { await p.take('Watering can'); await p.until((s) => !document.querySelector(s), 25, thing('Watering can')); };
/** With a finger, from right to left: whoever holds a bed has the can over it, and it comes along to the next without letting go. */
const waterByHand = async (p) => {
  const middle = async (n) => { const b = await p.locator(thing(n)).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  await p.locator(thing('Bed 3')).waitFor({ timeout: 20000 }); await p.wait(1.2);
  const spots = []; for (const n of [3, 2, 1]) spots.push(await middle(`Bed ${n}`));
  const apart = spots[0][0] - spots[1][0];
  await p.mouse.move(...spots[0]); await p.mouse.down();
  for (const [i, n] of [3, 2, 1].entries()) {
    if (i) for (let k = 1; k <= 6; k++) { await p.mouse.move(spots[i - 1][0] + ((spots[i][0] - spots[i - 1][0]) * k) / 6, spots[i][1]); await p.wait(0.02); }
    if (n > 1) { await p.wait(0.9); const [x] = await middle('Watering can'); ensure(Math.abs(x - spots[i][0]) < apart * 0.45, `the finger is on bed ${n} at ${Math.round(spots[i][0])}, and the can hangs at ${Math.round(x)}`); }
    // the game counts aloud
    await p.until((s) => [...document.querySelectorAll('.fly')].some((e) => e.textContent === s), 12, ['One!', 'Two!', 'Three!'][i]);
  }
  await p.mouse.up(); await p.until((s) => !document.querySelector(s), 12, thing('Watering can'));
};
/** What was watered in the scene grows in the real garden, and the way there leads to it once it is ripe. */
const sprouting = async (p) => { const s = await p.save(); same(s.farm.beds.filter((b) => b?.wet).map((b) => b.crop), ['carrot', 'carrot', 'carrot'], 'beds that were watered'); same(s.bag.items.seed_carrot, 10, 'carrot seeds'); };
/** Tea up to the line, milk up to the line, and over it goes. */
const pour = async (p) => { for (const n of ['Tea', 'Milk']) { await p.take(n); await p.until((s) => !document.querySelector(s), 15, thing(n)); } await p.take('Cup'); };
/** The same with a finger: let go half way and go on, and push the cup a little first, which is not enough. */
const pourByHand = async (p) => {
  for (const n of ['Tea', 'Milk']) for (let i = 0; i === 0 || await p.locator(thing(n)).count(); i++) {
    if (i > 9) throw new Error(`the ${n} never comes up to the line`);
    await p.locator(thing(n)).waitFor(); await p.wait(0.3); const b = await p.locator(thing(n)).boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.wait(0.8); await p.mouse.up(); await p.wait(0.5);
  }
  await p.locator(thing('Cup')).waitFor(); await p.wait(0.4); await drag(p, 'Cup', 0, -14); same(await p.locator(thing('Cup')).count(), 1, 'cups on the table after a small push'); await drag(p, 'Cup', 20, -110);
};
/** What the chapter asks for next. It is not on the screen as long as the first days hand out jobs of their own. */
const asked = (p) => p.evaluate(() => document.querySelector('.goals .lead')?.textContent ?? '');
/** Clover's stand is open for her second pair of paws at once, and the first chapter is about it. */
const hired = async (p) => {
  const s = await p.save(); same([s.bag.items.seed_strawberry, s.farm.beds.filter(Boolean).length], [3, 0], 'strawberry seeds, and beds that are sown');
  ensure((await asked(p)).includes('Serve tea to guests'), `the chapter asks for ${await asked(p)}`);
  ensure(await p.evaluate(() => { const a = __paws.acts().find((q) => q.key === 'teastand'); return a && !a.off && a.text === 'Serve tea'; }), 'the tea stand is closed');
};
/** Truffle's helper finds the cake table and the stove open on the first day, and can buy what a carrot cake needs. */
const helping = async (p) => {
  same((await p.save('bag')).items.cake, 1, 'half cakes'); ensure((await asked(p)).includes('Bake cakes for guests'), `the chapter asks for ${await asked(p)}`);
  same(await p.evaluate(() => ['caketable', 'stove'].map((k) => { const a = __paws.acts().find((q) => q.key === k); return a.off ? 'closed' : a.text; })), ['Bake a cake', 'Cook'], 'at the table and at the stove');
};
/** What a new player meets: the welcome, who they want to be, the letter, and the farm at once. */
const welcomed = (size, water) => async (t) => {
  const p = await t.open({ morning: true, size, scale: 1, touch: true });
  await p.until(() => document.querySelector('.welcome .btn'), 9); await p.wait(1);
  same(await p.evaluate(() => [...document.querySelectorAll('.hud, .side, .strip, .title')].filter((e) => e.checkVisibility({ visibilityProperty: true })).length), 0, 'things that lie behind the welcome');
  const out = await p.evaluate(() => [...document.querySelectorAll('.welcome .logo, .welcome .ribbon, .welcome .card, .welcome .card *')].map((e) => [e.className || e.tagName, e.getBoundingClientRect()]).filter(([, b]) => b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || b.top < -1).map(([n]) => n)); same(out, [], 'parts of the welcome that are cut off');
  await p.press('Start', '.welcome'); await p.press('That is me!', '.who'); await p.until(() => document.querySelector('.scene-foot'), 15); await p.listen(thing('Watering can')); same(await p.locator('.trades').count(), 0, 'cards to choose from');
  await water(p); await p.listen('.prize-trade'); await p.wait(0.4); same((await p.save('trade')).career, 'farmer', 'trade'); await p.press('To the farm'); await p.wait(2.6); await sprouting(p);
  const [x, z] = await p.evaluate(() => [__paws.me.pos.x, __paws.me.pos.z]); ensure(Math.hypot(x - 71, z - 71) < 2, `the day begins at ${x.toFixed(1)}, ${z.toFixed(1)}, not at the farm`);
  await p.reload(); await p.ready(true); await p.wait(2); same(await p.locator('.welcome').count(), 0, 'the welcome comes again');
};
const ice = async (p) => { await p.take('Cream'); await p.locator(thing('Strawberry')).waitFor({ timeout: 25000 }); await p.wait(0.6); await p.take('Strawberry'); };
/** "Watch the bobber", he says, so his words must not lie over it. */
const bobberSeen = async (p, when) => {
  await p.wait(1.2); const [low, words] = await p.evaluate(() => { const b = document.querySelector('.thing[aria-label="Bobber"]').getBoundingClientRect(); return [b.y + b.height / 2 + 8, document.querySelector('.scene-foot').getBoundingClientRect().y].map(Math.round); });
  ensure(low <= words, `${when} the bobber reaches down to ${low}, and the words begin at ${words}`);
};
const angle = async (p) => {
  await p.locator(thing('Bobber')).waitFor({ timeout: 20000 }); await bobberSeen(p, 'at first');
  // after two misses a way out is offered as well, and the words move up
  for (let i = 0; i < 30 && !(await p.words('.scene-foot button')).includes('To the garden'); i++) { await p.click('Pull!'); await p.wait(0.4); if (await p.locator(thing('Net')).count()) throw new Error('it was caught before it could be missed twice'); }
  await bobberSeen(p, 'after two misses');
  await p.until(() => document.querySelector('.thing[aria-label="Bobber"]')?.classList.contains('glow'), 25); await p.press('Pull!');
  await p.take('Net'); await p.locator('.answers').waitFor({ timeout: 15000 }); await p.wait(0.3); await p.locator('.answer').nth(0).evaluate((b) => b.click());
};

const drag = async (p, name, dx, dy) => { const b = await p.locator(thing(name)).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(x + (dx * i) / 8, y + (dy * i) / 8); await p.wait(0.02); } await p.mouse.up(); await p.wait(0.3); return b; };
/** `way` 0: stay at the station, 1: up into the clock tower. `own`: with a bouquet and a cake the player made. */
const reunion = (way, own, size) => async (t) => {
  const p = await t.open({ level: 4, off: ['story', 'guide'], size, scale: 1, touch: true });
  if (own) await p.evaluate(() => { const m = __paws.save.made; m.bouquet = { stems: [['mum', 0], ['sun', 1], ['mum', 2], ['daisy', 3]], wrap: '#ffe0e8', bow: '#ee5f52', note: 'I was at the station on time', turn: 0.4, for: 'Pip' }; m.cake = { icing: 'berry', bits: [['strawberry', 0, -0.2], ['strawberry', 0.2, 0]], time: 236, for: 'Pip' }; });
  await p.press('Today', '.tools'); await p.wait(0.4); if (await p.click("Open today's gift", '.panel')) await p.wait(0.4);
  await p.evaluate(() => [...document.querySelectorAll('.choice')].find((c) => c.textContent.includes('Meet the train')).click());
  await p.listen('.answers'); await p.wait(0.3); await p.locator('.answer').nth(way).evaluate((b) => b.click());
  if (!way) {
    await p.listen(thing('Bouquet')); await p.wait(0.9); await drag(p, 'Bouquet', size[0] > size[1] ? -120 : -140, 130); if (await p.locator(thing('Bouquet')).count()) await p.take('Bouquet');
    await p.take('Cake'); await p.listen(thing('Suitcase')); await p.wait(0.8); await p.take('Suitcase');
  } else {
    await p.until(() => [...document.querySelectorAll('.btn')].some((b) => b.textContent === 'Pedal!') || (document.querySelector('.scene-foot .words:not([disabled])')?.click(), false), 15);
    for (let i = 0; i < 12 && await p.click('Pedal!'); i++) await p.wait(0.3);
    await p.listen(thing('Big hand')); await p.wait(1.1); for (let i = 0; i < 8 && await p.locator(thing('Big hand')).count(); i++) await p.take('Big hand');
    await p.listen(thing('Bell')); await p.wait(0.9); for (let i = 0; i < 6 && await p.locator(thing('Bell')).count(); i++) { await p.take('Bell'); await p.wait(0.45); }
  }
  await p.listen(thing('Bouquet')); await p.wait(0.9); await p.take('Bouquet'); await p.wait(1.3); await p.listen(thing('Cake')); await p.take('Cake'); await p.wait(1.3);
  if (way) { await p.listen('.answers'); await p.wait(0.3); await p.locator('.answer').nth(0).evaluate((b) => b.click()); await p.wait(0.2); }
  await p.listen('.finder'); await p.wait(0.8); await p.locator('.spots .answer').nth(1).evaluate((b) => b.click()); await p.wait(0.8);
  await p.press('Look over here!'); await p.press('Take the picture'); await p.press('That is the one'); await p.wait(0.6);
  const s = await p.save(); ensure(s.made.photo.length > 5000, 'there is no photograph'); ensure(s.reunion.seen, 'it does not count as seen');
  await p.press('Back to town'); await p.until(() => !document.querySelector('.staged'), 6);
};
const TALL = [390, 760], WIDE = [844, 390];
export default {
  'a new player is welcomed, and begins on the farm': welcomed(TALL, waterByHand),
  'a new player is welcomed, sideways': welcomed(WIDE, waterByHand),
  'the first morning as a farmer': morning(0, 'Start as a farmer', 'farmer', water, TALL, sprouting),
  'the first morning as a tea maker': morning(1, 'Start as a tea maker', 'tea', pour, TALL, hired),
  'the first morning as a tea maker, sideways': morning(1, 'Start as a tea maker', 'tea', pourByHand, WIDE, hired),
  'the first morning as a baker': morning(2, 'Start as a baker', 'baker', ice, WIDE, helping),
  'the first morning as an angler': morning(3, 'Start as an angler', 'angler', angle, TALL),
  'the first morning as an angler, sideways': morning(3, 'Start as an angler', 'angler', angle, WIDE),
  'the four o\'clock train, waiting at the station with own presents': reunion(0, true, TALL),
  'the four o\'clock train, by way of the clock tower': reunion(1, false, WIDE),
};

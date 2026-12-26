// The game in Vietnamese: by itself on a Vietnamese device, by a switch, and without a word of English left over
import { browser, ensure, same } from '../player.mjs';

const VI = /[ạảãàáâậầấẩẫăắằặẳẵóòọõỏôộổỗồốơờớợởỡéèẻẹẽêếềệểễúùụủũưựữửừứíìịỉĩýỳỷỵỹđ]/i;
const unsaid = (p) => p.evaluate(() => __paws.unsaid());
const PAGES = ['Basket', 'Map', 'Decorate', 'Today', 'My farm', 'Menu'];

/** Opens every page there is a button for, and what can be done nearby, and looks for English. */
const round = (levels, more) => async (t) => {
  let pages = 0;
  for (const level of levels) {
    const p = await t.open({ level, lang: 'vi' }); await p.rich(3000); await p.wait(1);
    for (const page of PAGES) if (await p.click(page)) { pages++; await p.wait(0.35); ensure(VI.test(await p.evaluate(() => document.querySelector('.panel')?.innerText ?? '')), `the page ${page} speaks no Vietnamese`); await p.click('Close', '.panel'); await p.wait(0.15); }
    await more?.(p, level);
    same(await unsaid(p), [], `English in chapter ${level}`);
  }
  return `(${pages} pages)`;
};

export default {
  async 'a Vietnamese device, and the switch'(t) {
    const p = await t.open({ context: await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'vi-VN' }), morning: true, lang: '' });
    same(await p.words('.welcome h2'), ['Mừng bạn về nhà!'], 'the welcome');
    await p.click('English'); same(await p.words('.welcome h2'), ['Welcome home!'], 'the welcome after the switch');
    same(await p.evaluate(() => document.documentElement.lang), 'en', 'the language of the page');
    await p.press('Start', '.welcome'); await p.until(() => document.querySelector('.who .about'), 9); await p.wait(0.5);
    // the choice stays, whatever the device says, and goes through the menu, too
    await p.reload(); await p.ready(); await p.wait(1); await p.press('Menu'); ensure((await p.words('.panel')).join().includes('Keep playing'), 'the choice was forgotten');
    await p.click('Tiếng Việt'); await p.wait(0.2); const text = (await p.words('.panel')).join(); ensure(text.includes('Chơi tiếp') && !text.includes('Keep playing'), `the menu after the switch: ${text}`);
    await p.click('Close', '.panel'); await p.wait(0.2);
    // what was on the screen before the switch, a sentence and a number in it
    same(await p.evaluate(() => [...document.querySelectorAll('.purse')].map((e) => e.ariaLabel)), ['Giỏ'], 'the basket');
    same(await unsaid(p), [], 'English');
  },
  async 'the first minutes of a new player'(t) {
    const p = await t.open({ morning: true, lang: 'vi', size: [390, 760] }); await p.press('Start', '.welcome'); await p.until(() => document.querySelector('.who .about'), 9);
    for (let i = 0; i < await p.locator('.who .faces button').count(); i++) { await p.locator('.who .faces button').nth(i).click(); await p.wait(0.1); ensure(VI.test((await p.words('.who .about')).join()), `character ${i + 1} speaks no Vietnamese`); }
    await p.press('That is me!', '.who'); await p.listen('.thing[aria-label="Bình tưới"]'); same(await unsaid(p), [], 'English');
  },
  'chapters 1 to 6': round([1, 2, 3, 4, 5, 6]),
  'chapters 7 to 12': round([7, 8, 9, 10, 11, 12]),
  async 'neighbours and counters'(t) {
    const p = await t.open({ level: 12, off: ['story', 'orders'], lang: 'vi' }); await p.rich(3000); await p.give({ carrot: 5, jam: 5, strawberry: 5, sugar: 5 });
    for (const id of ['bear', 'pig', 'bunny', 'fox', 'mouse', 'dog', 'sheep', 'frog', 'raccoon', 'duck']) {
      await p.talk(id, 'Talk'); await p.wait(0.2); ensure(VI.test((await p.words('.panel, .strip')).join()), `${id} speaks no Vietnamese`); await p.click('Give a gift'); await p.wait(0.15); await p.shut(); await p.click('Skip', '.strip');
    }
    for (const [key, button] of [['shop', 'Store'], ['stall', 'Your stall'], ['stove', 'Cook'], ['notice', 'Today']]) {
      await p.use(key, button); await p.wait(0.2);
      for (let i = 0, n = await p.locator('.tabs button').count(); i < n; i++) { await p.locator('.tabs button').nth(i).evaluate((b) => b.click()); await p.wait(0.1); }
      await p.shut();
    }
    for (const [key, button] of [['teastand', 'Serve tea'], ['flowercart', 'Tie a bouquet'], ['caketable', 'Bake a cake']]) { await p.use(key, button); await p.wait(3); ensure(VI.test((await p.words('.shop-talk')).join()), `nobody speaks Vietnamese at "${key}"`); await p.press('Leave the shift'); await p.wait(1); await p.shut(); }
    same(await unsaid(p), [], 'English');
  },
};

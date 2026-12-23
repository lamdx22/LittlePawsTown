// Two small games of the hand: stirring the pot and reeling in a fish.
import { sfx } from './audio';
import type { ItemId } from './data';
import { el, hudLayer, icon } from './ui';

let running: (() => void) | null = null;
/** Called every frame by the game loop, so both stop when the game is paused. */
let step: ((dt: number) => void) | null = null;
let press: ((down: boolean) => void) | null = null;
export const miniOpen = (): boolean => !!running;
export const tickMini = (dt: number): void => step?.(dt);
export const pressMini = (down: boolean): boolean => { if (!press) return false; press(down); return true; };
export function abortMini(): void { running?.(); }

function mount(e: HTMLElement): () => void {
  hudLayer.append(e);
  e.addEventListener('pointerdown', (ev) => { if ((ev.target as HTMLElement).closest('button')) return; ev.preventDefault(); press?.(true); });
  const up = (): void => press?.(false);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  const end = (): void => { e.remove(); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); step = press = running = null; };
  running = end;
  return end;
}

/** Four stirs; tap while the spoon is over the green. Gives 1 to 3 portions. */
export function stirPot(name: string, out: ItemId, done: (portions: number) => void): void {
  const R = 4;
  const cv = el('canvas', { width: 480, height: 480 });
  const pips = el('div', { class: 'pips' }, ...Array.from({ length: R }, () => el('i')));
  const line = el('div', {}, 'Tap when the spoon is over the green');
  const end = mount(el('div', { class: 'play pot' }, el('div', { class: 'card' }, el('h1', {}, name), cv, pips, line)));
  const c = cv.getContext('2d')!;
  const pic = icon(out);
  let a = -Math.PI / 2, round = 0, score = 0, dir = 1, arc = 0, width = 1.25, hold = 0.5, flash = 0, flashCol = '#fff', finished = false;
  const place = (): void => { arc = a + dir * (2 + Math.random() * 2); width = 1.25 - round * 0.17; };
  place();
  const diff = (): number => Math.abs(Math.atan2(Math.sin(a - arc), Math.cos(a - arc)));
  press = (down) => {
    if (!down || hold > 0 || finished) return;
    const d = diff(), top = d < width * 0.2, ok = d < width / 2 + 0.04;
    pips.children[round].className = top ? 'top' : ok ? 'ok' : 'no';
    score += top ? 2 : ok ? 1 : 0;
    line.textContent = top ? 'Perfect!' : ok ? 'Good stir' : 'A little lumpy';
    sfx(top ? 'good' : ok ? 'pop' : 'bad');
    flash = 1; flashCol = top ? '#86b444' : ok ? '#f0b83e' : '#9a8066';
    round++; dir = -dir; hold = 0.32;
    if (round === R) {
      finished = true;
      const portions = score >= 7 ? 3 : score >= 4 ? 2 : 1;
      window.setTimeout(() => { if (running === end) { end(); done(portions); } }, 750);
    } else place();
  };
  step = (dt) => {
    hold -= dt;
    flash = Math.max(0, flash - dt * 2.4);
    if (hold <= 0 && !finished) a += dir * dt * (2.5 + round * 0.55);
    c.clearRect(0, 0, 480, 480);
    c.save(); c.translate(240, 240);
    const disc = (r: number, col: string): void => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); };
    disc(232, '#7b4b2a'); disc(218, '#c46a3a'); disc(196, '#8b3f2a'); disc(186, out === 'stew' ? '#e59a45' : out === 'pie' ? '#e07b2c' : out === 'cake' ? '#edc98a' : '#c2294a');
    c.strokeStyle = '#ffffff33'; c.lineWidth = 9; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 70 + i * 28, a - dir * (0.4 + i * 0.5), a - dir * (0.4 + i * 0.5) - dir * 1.2, dir > 0); c.stroke(); }
    c.lineWidth = 34; c.lineCap = 'butt';
    c.strokeStyle = '#4d2d1866'; c.beginPath(); c.arc(0, 0, 205, 0, 7); c.stroke();
    if (!finished) {
      c.strokeStyle = '#b7dc6d'; c.beginPath(); c.arc(0, 0, 205, arc - width / 2, arc + width / 2); c.stroke();
      c.strokeStyle = '#5c8a3a'; c.beginPath(); c.arc(0, 0, 205, arc - width * 0.2, arc + width * 0.2); c.stroke();
    }
    if (pic.complete) { const s = 150 + flash * 26; c.drawImage(pic, -s / 2, -s / 2, s, s); }
    c.rotate(a);
    c.strokeStyle = '#5f3d27'; c.lineWidth = 20; c.lineCap = 'round'; c.beginPath(); c.moveTo(96, 0); c.lineTo(214, 0); c.stroke();
    c.strokeStyle = '#d9a566'; c.lineWidth = 12; c.beginPath(); c.moveTo(96, 0); c.lineTo(214, 0); c.stroke();
    c.fillStyle = '#d9a566'; c.strokeStyle = '#5f3d27'; c.lineWidth = 4; c.beginPath(); c.ellipse(96, 0, 32, 21, 0, 0, 7); c.fill(); c.stroke();
    c.restore();
    if (flash > 0) { c.globalAlpha = flash; c.strokeStyle = flashCol; c.lineWidth = 12; c.beginPath(); c.arc(240, 240, 226, 0, 7); c.stroke(); c.globalAlpha = 1; }
  };
}

/** Hold to lift the net, let go to sink it; keep the fish inside until the side bar is full. */
export function reelIn(fish: ItemId, ease: number, done: (caught: boolean) => void): void {
  const hard = fish === 'koi' ? 1 : fish === 'trout' ? 0.6 : 0.3;
  const size = (0.36 - hard * 0.1) * ease;
  const pic = icon(fish), bar = el('div', { class: 'bar', style: `height:${size * 100}%` }), fill = el('i');
  const end = mount(el('div', { class: 'play' },
    el('div', { class: 'reel' }, el('div', { class: 'lane' }, bar, pic), el('div', { class: 'prog' }, fill)),
    el('div', { class: 'hint' }, 'Hold to lift, let go to sink')));
  let y = 0.2, v = 0, down = false, f = 0.35, aim = 0.5, t = 0, prog = 0.35, safe = 1.2;
  press = (d) => { down = d; };
  const finish = (ok: boolean): void => { end(); done(ok); };
  step = (dt) => {
    v += (down ? 2.5 : -2.1) * dt;
    v *= 1 - dt * 1.4;
    y += v * dt;
    if (y < 0) { y = 0; v = Math.abs(v) * 0.25; }
    if (y > 1 - size) { y = 1 - size; v = -Math.abs(v) * 0.2; }
    t -= dt;
    if (t <= 0) { t = 0.8 + Math.random() * (1.7 - hard); aim = 0.08 + Math.random() * 0.84; }
    f += (aim - f) * Math.min(1, dt * (1.1 + hard * 1.5));
    const inside = f > y - 0.03 && f < y + size + 0.03;
    safe -= dt;
    prog += inside ? dt * 0.17 : safe > 0 ? 0 : -dt * 0.13;
    bar.style.bottom = `${y * 100}%`;
    bar.style.opacity = inside ? '1' : '.6';
    pic.style.top = `${(1 - f) * 100}%`;
    fill.style.height = `${Math.max(0, prog) * 100}%`;
    if (prog >= 1) finish(true);
    else if (prog <= 0) finish(false);
  };
}

import { sfx } from '../../core/audio';
import { playMini } from '../../core/mini';
import { el, icon } from '../../core/ui';
import { tr } from '../../core/words';
import './style.css';

/** Four stirs; tap while the spoon is over the green. Gives 1 to 3 portions. */
export function stirPot(name: string, out: string, broth: string, done: (portions: number) => void): void {
  const R = 4;
  const cv = el('canvas', { width: 480, height: 480 });
  const pips = el('div', { class: 'pips' }, ...Array.from({ length: R }, () => el('i')));
  const line = el('div', {}, 'Tap when the spoon is over the green');
  const view = el('div', { class: 'play pot' }, el('div', { class: 'card' }, el('h1', {}, name), cv, pips, line));
  const c = cv.getContext('2d')!;
  const pic = icon(out);
  let a = -Math.PI / 2, round = 0, score = 0, dir = 1, arc = 0, width = 1.25, hold = 0.5, flash = 0, flashCol = '#fff', finished = false;
  const place = (): void => { arc = a + dir * (2 + Math.random() * 2); width = 1.25 - round * 0.17; };
  place();
  const diff = (): number => Math.abs(Math.atan2(Math.sin(a - arc), Math.cos(a - arc)));
  const press = (down: boolean): void => {
    if (!down || hold > 0 || finished) return;
    const d = diff(), top = d < width * 0.2, ok = d < width / 2 + 0.04;
    pips.children[round].className = top ? 'top' : ok ? 'ok' : 'no';
    score += top ? 2 : ok ? 1 : 0;
    line.textContent = tr(top ? 'Perfect!' : ok ? 'Good stir' : 'A little lumpy');
    sfx(top ? 'good' : ok ? 'pop' : 'bad');
    flash = 1; flashCol = top ? '#86b444' : ok ? '#f0b83e' : '#9a8066';
    round++; dir = -dir; hold = 0.32;
    if (round === R) {
      finished = true;
      const portions = score >= 7 ? 3 : score >= 4 ? 2 : 1;
      window.setTimeout(() => { if (close()) done(portions); }, 750);
    } else place();
  };
  const tick = (dt: number): void => {
    hold -= dt;
    flash = Math.max(0, flash - dt * 2.4);
    if (hold <= 0 && !finished) a += dir * dt * (2.5 + round * 0.55);
    c.clearRect(0, 0, 480, 480);
    c.save(); c.translate(240, 240);
    const disc = (r: number, col: string): void => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); };
    disc(232, '#7b4b2a'); disc(218, '#c46a3a'); disc(196, '#8b3f2a'); disc(186, broth);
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
  const close = playMini(view, { press, tick });
}

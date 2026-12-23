import { playMini } from '../../core/mini';
import { el, icon } from '../../core/ui';
import './style.css';

/** Hold to lift the net, let go to sink it; keep the fish inside until the side bar is full. `hard`: 0 to 1; `ease` widens the net. */
export function reelIn(fish: string, hard: number, ease: number, done: (caught: boolean) => void): void {
  const size = (0.36 - hard * 0.1) * ease;
  const pic = icon(fish), bar = el('div', { class: 'bar', style: `height:${size * 100}%` }), fill = el('i');
  const view = el('div', { class: 'play' },
    el('div', { class: 'reel' }, el('div', { class: 'lane' }, bar, pic), el('div', { class: 'prog' }, fill)),
    el('div', { class: 'hint' }, 'Hold to lift, let go to sink'));
  let y = 0.2, v = 0, down = false, f = 0.35, aim = 0.5, t = 0, prog = 0.35, safe = 1.2;
  const finish = (ok: boolean): void => { if (close()) done(ok); };
  const tick = (dt: number): void => {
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
  const close = playMini(view, { press: (d) => { down = d; }, tick });
}

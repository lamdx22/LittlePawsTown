// The little map in the corner of the screen: the plan slides along under the player, the trains crawl over it, and what lies
// further away waits at the rim. North is up, as on the screen. A touch opens the large map.
import { flow } from '../../core/flow';
import { openFromHud, side } from '../../core/hud';
import { HOME_LOT } from '../../core/map';
import { me } from '../../core/player';
import { el } from '../../core/ui';
import { skyline } from '../../core/view';
import { lead } from '../../town/lead';
import { mapMovers } from '../../town/slots';
import { SHARP, onPlan, paintPlan } from './plan';

/** How many metres one sees from rim to rim, and how often it is drawn. */
const ACROSS = 66, EVERY = 1 / 20;
const plan = document.createElement('canvas'), view = document.createElement('canvas');
let painted = -1, wait = 0;

export function addMini(open: () => void): void {
  side.prepend(el('button', { class: 'mini', 'aria-label': 'Map', onclick: () => openFromHud(open) }, view));
}

/** A drop with a white rim; its point shows the way to what is off the map. */
function pin(c: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, away: number | null): void {
  c.save();
  c.translate(x, y);
  c.fillStyle = colour; c.strokeStyle = '#fff'; c.lineWidth = r * 0.42; c.lineJoin = 'round';
  c.beginPath();
  if (away === null) c.arc(0, 0, r, 0, 7);
  else { c.rotate(away); c.arc(0, 0, r, 0.75, Math.PI * 2 - 0.75); c.lineTo(r * 1.75, 0); c.closePath(); }
  c.stroke(); c.fill();
  c.restore();
}

export function drawMini(dt: number): void {
  if ((wait -= dt) > 0 || !view.clientWidth) return;
  wait = EVERY;
  if (painted !== skyline.v) { paintPlan(plan); painted = skyline.v; }
  const size = Math.round(view.clientWidth * Math.min(2, devicePixelRatio || 1));
  if (view.width !== size) view.width = view.height = size;
  const c = view.getContext('2d')!, k = size / ACROSS, half = size / 2, u = size / 88;
  const { x, z } = me.pos, [px, py] = onPlan(x, z), cut = ACROSS * SHARP;
  c.fillStyle = '#94c765'; c.fillRect(0, 0, size, size);
  c.drawImage(plan, px - cut / 2, py - cut / 2, cut, cut, 0, 0, size, size);

  for (const m of mapMovers.all().flatMap((f) => f())) {
    const mx = half + (m.x - x) * k, my = half + (m.z - z) * k;
    if (Math.hypot(mx - half, my - half) > half + 4 * u) continue;
    c.save(); c.translate(mx, my); c.rotate(-m.heading);
    c.fillStyle = m.colour; c.strokeStyle = '#fff'; c.lineWidth = 1.1 * u;
    c.beginPath(); c.roundRect(-1.9 * u, -m.long * k * 0.5, 3.8 * u, m.long * k, 1.2 * u); c.stroke(); c.fill();
    c.restore();
  }
  /** Something worth finding: inside at its place, else at the rim. */
  const mark = (tx: number, tz: number, r: number, colour: string): [number, number] => {
    const dx = (tx - x) * k, dy = (tz - z) * k, d = Math.hypot(dx, dy), rim = half - 9 * u, off = d > rim, f = off ? rim / d : 1;
    pin(c, half + dx * f, half + dy * f, r * u, colour, off ? Math.atan2(dy, dx) : null);
    return [half + dx * f, half + dy * f];
  };
  const [hx, hy] = mark(HOME_LOT.x, HOME_LOT.z, 5.2, '#2f8f97');
  // a little house on the pin
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(hx, hy - 3.6 * u); c.lineTo(hx + 3.5 * u, hy - 0.3 * u); c.lineTo(hx + 2.3 * u, hy - 0.3 * u); c.lineTo(hx + 2.3 * u, hy + 2.7 * u); c.lineTo(hx - 2.3 * u, hy + 2.7 * u); c.lineTo(hx - 2.3 * u, hy - 0.3 * u); c.lineTo(hx - 3.5 * u, hy - 0.3 * u); c.fill();
  const goal = lead.now?.at();
  if (goal) mark(goal.x, goal.z, 3.8 + Math.sin(flow.now * 4) * 0.5, '#ffb92e');

  // the player, looking where they go
  c.save(); c.translate(half, half); c.rotate(Math.PI - me.g.rotation.y);
  c.fillStyle = '#e4604f'; c.strokeStyle = '#fff'; c.lineWidth = 2.2 * u; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0, -7 * u); c.lineTo(5 * u, 5 * u); c.lineTo(0, 2.6 * u); c.lineTo(-5 * u, 5 * u); c.closePath(); c.stroke(); c.fill();
  c.restore();
}

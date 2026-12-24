// The sliding tray on a counter: a row of places that never change. A narrow screen shows the middle of it, and one pulls it
// to the left or the right for the rest; a wide screen has room for everything. Any shop can put one on its counter.
import * as THREE from 'three';
import { make } from '../core/assets';
import { sfx, unlock } from '../core/audio';
import type { Prop, Stage, Touch } from '../core/stage';
import { el } from '../core/ui';
import './tray.css';

export interface TrayLook {
  /** from the middle of one place to the next */
  gap: number;
  /** how far towards the player it lies */
  z: number;
  /** where each place is on a wide screen: across, and towards the player. There is one for every place */
  wide: [number, number][];
}
/** How high its floor is above the counter. */
const FLOOR = 0.03;
/** How near to the edge of the screen a place still counts as seen, and how far a pull goes beyond the end. */
const EDGE = 0.15, GIVE = 0.07;

export class Tray {
  private readonly g = new THREE.Group();
  /** how far it is pulled to the right, and where it is going */
  private x = 0;
  private to = 0;
  private grab: { from: number; at: number } | null = null;
  /** how far it can be pulled at all */
  private far = 0;
  private readonly arrows: { side: -1 | 1; b: HTMLButtonElement }[];

  constructor(private readonly stage: Stage, on: THREE.Object3D, private readonly look: TrayLook) {
    const long = look.wide.length * look.gap + 0.06, board = make('tray');
    board.scale.x = long;
    this.g.add(board);
    for (const s of [-1, 1]) { const e = make('trayend'); e.position.x = (s * long) / 2; e.rotation.y = s < 0 ? Math.PI : 0; this.g.add(e); }
    this.g.position.z = look.z;
    on.add(this.g);
    this.arrows = ([-1, 1] as const).map((side) => ({ side, b: el('button', { class: `tray-arrow ${side < 0 ? 'left' : 'right'}`, 'aria-label': side < 0 ? 'More on the left' : 'More on the right', hidden: true, onclick: () => { unlock(); sfx('page'); this.to = -side * this.far; } }) }));
    stage.view.append(...this.arrows.map((a) => a.b));
    // a finger next to the things pulls it too
    let id = -1;
    const t = (e: PointerEvent): Touch => ({ at: new THREE.Vector3(), dx: 0, dy: 0, px: e.clientX, py: e.clientY });
    stage.view.addEventListener('pointerdown', (e) => {
      if (this.grab || !this.slides || (e.target as HTMLElement).closest('button') || Math.abs(stage.level(t(e), FLOOR).z - look.z) > 0.3) return;
      id = e.pointerId;
      this.pull(t(e));
    });
    stage.view.addEventListener('pointermove', (e) => { if (e.pointerId === id) this.pull(t(e)); });
    for (const k of ['pointerup', 'pointercancel'] as const) stage.view.addEventListener(k, (e) => { if (e.pointerId === id) { id = -1; this.letGo(); } });
  }

  /** There is more of it than the screen shows. */
  get slides(): boolean { return this.stage.tall && this.far > 0; }
  /** Where place `i` is on the counter now. */
  at(i: number): [number, number, number] {
    if (!this.stage.tall) return [this.look.wide[i][0], 0, this.look.wide[i][1]];
    return [this.home(i) + this.x, FLOOR, this.look.z];
  }
  private home(i: number): number { return (i - (this.look.wide.length - 1) / 2) * this.look.gap; }
  sees(i: number): boolean { return !this.stage.tall || Math.abs(this.home(i) + this.x) < this.half() + 0.04; }
  /** Half of what the screen shows of it, up to the middle of the last thing that is all there. */
  private half(): number {
    const [a] = this.stage.onScreen(p.set(0, FLOOR, this.look.z)), [b] = this.stage.onScreen(p.set(1, FLOOR, this.look.z));
    return innerWidth / 2 / Math.max(1, b - a) - EDGE;
  }
  /** Slide until place `i` can be seen. */
  show(i: number): void {
    const h = this.home(i), half = this.half();
    if (!this.grab && Math.abs(h + this.to) > half) this.to = clamp(h > 0 ? half - h : -half - h, this.far);
  }

  /** Back to where the things are that are always needed. */
  middle(): void { this.to = 0; }

  private pull(t: Touch): void {
    const x = this.stage.level(t, FLOOR).x;
    this.grab ??= { from: x, at: this.x };
    this.to = clamp(this.grab.at + x - this.grab.from, this.far + GIVE);
  }
  private letGo(): void { this.grab = null; this.to = clamp(this.to, this.far); }
  /** What a thing on the tray does: a tap uses it, and so does a push towards the counter; sideways it takes the tray along. */
  thing(use: () => void): Partial<Prop> {
    return {
      move: (t) => { if (this.slides) this.pull(t); },
      up: (moved, { dx, dy }) => { this.letGo(); if (!moved || (dy < -0.07 && -dy > Math.abs(dx))) use(); },
    };
  }

  /** `want`: a place that is needed now; an arrow points to it while it is out of sight. */
  tick(dt: number, want: number | null): void {
    const { tall } = this.stage;
    this.g.visible = tall;
    this.far = tall ? Math.max(0, this.home(this.look.wide.length - 1) - this.half()) : 0;
    if (!this.grab) this.to = clamp(this.to, this.far);
    this.x += (this.to - this.x) * (1 - Math.exp(-dt * (this.grab ? 26 : 9)));
    this.g.position.x = this.x;
    const [, y] = this.stage.onScreen(p.set(0, 0, this.look.z + 0.3));
    for (const { side, b } of this.arrows) {
      b.hidden = !this.slides || -side * this.x > this.far - 0.03;
      b.style.top = `${y.toFixed(0)}px`;
      b.classList.toggle('beckons', want !== null && !this.sees(want) && Math.sign(this.home(want)) === side);
    }
  }
}
const p = new THREE.Vector3();
const clamp = (v: number, far: number): number => Math.max(-far, Math.min(far, v));

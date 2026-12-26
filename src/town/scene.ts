// A little play on a stage of its own: neighbours who walk about, talk and ask, and things one can put a paw on.
// What happens is written down as an async function in the module it belongs to; this is what such a function is made of.
import * as THREE from 'three';
import { Actor } from '../core/actors';
import type { Pose } from '../core/actors';
import { sfx, unlock } from '../core/audio';
import { flow } from '../core/flow';
import { me } from '../core/player';
import { Stage } from '../core/stage';
import type { Frame } from '../core/stage';
import { button, el, icon } from '../core/ui';
import './shop.css';
import './scene.css';

export interface Answer { text: string; more?: string; img?: string }
interface Player { a: Actor; set: { on: THREE.Object3D; y: number }; way: [number, number][]; speed: number; there: ((all: boolean) => void) | null; /** a step to the side or two, without turning away from what is in front of them */ drift: { x: number; z: number; speed: number } | null; /** they keep doing it until told otherwise */ keeps: Pose; /** in the air */ hop: { from: THREE.Vector3; to: THREE.Vector3; t: number; long: number; high: number; done(): void } | null }
/** `face`: a picture in `icons`; `a`: who moves while it is said. */
export interface Role { face: string; name: string; a?: Actor }

export class Play {
  readonly stage: Stage;
  private readonly cast: Player[] = [];
  private readonly foot = el('div', { class: 'scene-foot' });
  private readonly ground: (x: number, z: number) => number;
  /** the line that waits for a tap, and how long it still waits */
  private line: { next: () => void; rest: number } | null = null;

  constructor(o: { frame: { tall: Frame; wide: Frame }; sky?: [string, string]; haze?: [number, number]; ground?(x: number, z: number): number; leave(): void; tick?(dt: number): void; end?(): void }) {
    this.ground = o.ground ?? (() => 0);
    this.stage = new Stage({ frame: o.frame, sky: o.sky, haze: o.haze, tick: (dt) => { this.tick(dt); o.tick?.(dt); }, end: () => o.end?.() });
    this.stage.view.append(
      el('div', { class: 'shop-top' }, el('button', { class: 'x', 'aria-label': 'Leave', onclick: () => { sfx('tap'); o.leave(); } }, '✕')),
      this.foot);
    new ResizeObserver(() => { this.stage.covered = this.foot.offsetHeight && this.stage.view.clientHeight - this.foot.offsetTop; }).observe(this.foot);
    this.stage.view.addEventListener('pointerdown', (e) => { if (!(e.target as HTMLElement).closest('button')) this.next(); });
  }

  // ───────── who is there ─────────
  actor(kind: string, x: number, z: number, size = 1, turn = 0, heading = 0): Actor {
    const set = { on: this.stage.scene as THREE.Object3D, y: this.ground(x, z) }, a = new Actor(kind, x, z, size, turn, set);
    a.heading = a.g.rotation.y = heading;
    this.cast.push({ a, set, way: [], speed: 0, there: null, drift: null, keeps: 'none', hop: null });
    return a;
  }
  /** The player themselves, as whoever they chose to be. */
  player(x: number, z: number, size = 1.02, heading = 0): Actor {
    const a = this.actor(me.kind, x, z, size, 0, heading);
    if (me.turn) a.become(me.kind, me.turn, false);
    return a;
  }
  private of(a: Actor): Player { return this.cast.find((p) => p.a === a)!; }
  /** Walk along some points. False when something else came up on the way: another walk, or a jump. */
  go(a: Actor, way: [number, number][], speed = 2): Promise<boolean> {
    const p = this.of(a);
    this.halt(p);
    return new Promise((f) => { Object.assign(p, { way: [...way], speed, there: f }); });
  }
  /** Jump somewhere, down from a train for instance. */
  hop(a: Actor, x: number, z: number, long = 0.5, high = 0.35): Promise<void> {
    const p = this.of(a);
    this.halt(p);
    return new Promise((done) => { p.hop = { from: a.pos.clone(), to: new THREE.Vector3(x, this.ground(x, z), z), t: 0, long, high, done }; });
  }
  /** Shuffle over to (x, z), facing the camera all the way: for whoever works along a row. Told anew as often as one likes. */
  drift(a: Actor, x: number, z: number, speed = 2.4): void { const p = this.of(a); if (p.there) this.halt(p); p.drift = { x, z, speed }; }
  private halt(p: Player): void { const f = p.there; p.way = []; p.there = null; p.drift = null; f?.(false); }
  /** Do something until told otherwise; 'none' to stop. */
  hold(a: Actor, pose: Pose): void { this.of(a).keeps = pose; a.strike(pose); }
  send(a: Actor): void { a.leave(); this.cast.splice(this.cast.findIndex((p) => p.a === a), 1); }

  // ───────── what they say ─────────
  /** Somebody says something; it goes on with a tap, or by itself after a while. */
  say(who: Role, text: string, pose: Pose = 'talk'): Promise<void> {
    if (who.a && pose !== 'none') who.a.strike(pose);
    sfx('voice');
    return new Promise((f) => {
      const next = (): void => { this.line = null; (this.foot.firstElementChild as HTMLButtonElement | null)?.toggleAttribute('disabled', true); f(); };
      this.line = { next, rest: 4.2 + text.length * 0.062 };
      this.foot.replaceChildren(this.words(who, text, () => { unlock(); this.next(); }));
    });
  }
  private next(): void { if (!this.line) return; sfx('page'); this.line.next(); }
  private words(who: Role, text: string, press?: () => void): HTMLElement {
    return el('button', { class: 'words', disabled: !press, onclick: press }, el('div', { class: 'face' }, icon(who.face)), el('div', {}, el('b', {}, who.name), el('p', {}, text)), press && el('i', { class: 'more' }));
  }
  /** What there is to do now; it stays until something else is said. */
  tip(who: Role, text: string, ...kids: (HTMLElement | null | false)[]): void {
    this.line = null;
    this.foot.replaceChildren(this.words(who, text), ...kids.filter((k): k is HTMLElement => !!k));
    (this.foot.firstElementChild as HTMLElement).classList.add('task');
  }
  /** A question, and what the player answers: 0 for the first one. */
  ask(who: Role, text: string, answers: Answer[]): Promise<number> {
    if (who.a) who.a.strike('talk');
    sfx('voice');
    this.line = null;
    return new Promise((f) => {
      this.foot.replaceChildren(this.words(who, text), el('div', { class: 'answers' }, ...answers.map((q, i) =>
        el('button', { class: 'answer', onclick: () => { sfx('tap'); this.quiet(); f(i); } }, q.img && icon(q.img), el('span', {}, el('b', {}, q.text), q.more && el('small', {}, q.more))))));
    });
  }
  /** One big button, and the wait for it. */
  press(text: string, who?: Role, line?: string): Promise<void> {
    this.line = null;
    return new Promise((f) => { this.foot.replaceChildren(...(who && line ? [this.words(who, line)] : []), button(text, () => { this.quiet(); f(); }, 'main')); });
  }
  quiet(): void { this.line = null; this.foot.replaceChildren(); }

  /** The page turns: everything goes light, `f` moves the scenery, and it comes back. */
  async turn(f: () => void): Promise<void> {
    const veil = el('div', { class: 'page-turn' });
    this.stage.view.append(veil);
    await this.stage.wait(0.38);
    f();
    this.stage.cut();
    await this.stage.wait(0.12);
    veil.classList.add('off');
    void this.stage.wait(0.5).then(() => veil.remove());
  }

  private tick(dt: number): void {
    if (this.line && (this.line.rest -= dt) <= 0) this.line.next();
    for (const p of [...this.cast]) {
      const { a } = p;
      a.speed = 0;
      let left = p.speed * dt;
      while (p.way.length && left > 0) {
        const [x, z] = p.way[0], dx = x - a.pos.x, dz = z - a.pos.z, d = Math.hypot(dx, dz);
        if (d <= left) { a.pos.x = x; a.pos.z = z; left -= d; p.way.shift(); if (!p.way.length) { const f = p.there; p.there = null; f?.(true); } } else { a.move(dx, dz, p.speed, left / p.speed); left = 0; }
      }
      if (p.drift) {
        const dx = p.drift.x - a.pos.x, dz = p.drift.z - a.pos.z, d = Math.hypot(dx, dz), v = Math.min(p.drift.speed, d * 8), k = d > 0.005 ? Math.min(1, (v * dt) / d) : 0;
        a.pos.x += dx * k;
        a.pos.z += dz * k;
        a.speed = v > 0.2 ? v : 0;
        a.heading = Math.max(-0.5, Math.min(0.5, dx * 0.9));
      }
      p.set.y = this.ground(a.pos.x, a.pos.z);
      if (a.pose !== 'none' && a.pose !== a.gait && a.pose !== p.keeps && a.t > (a.pose === 'cheer' ? 1.1 : 1.8)) a.strike(p.keeps);
      a.update(dt, flow.now);
      const h = p.hop;
      if (h) {
        const k = Math.min(1, (h.t += dt) / h.long);
        a.pos.lerpVectors(h.from, h.to, k);
        a.pos.y += Math.sin(k * Math.PI) * h.high;
        if (k === 1) { p.hop = null; h.done(); }
      }
    }
  }
}

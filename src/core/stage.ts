// A small scene of its own, drawn instead of the town: a counter, a platform. Things in it can be tapped, held and dragged.
// It is one of the small games of mini.ts, so everything else in the game waits while it is open.
import * as THREE from 'three';
import { unlock } from './audio';
import { fxIn } from './fx';
import { abortMini, playMini } from './mini';
import { el, icon, root } from './ui';
import { tr } from './words';

/** What the camera has to show: the point it looks at, from how steep above, and how far to each side and up and down of it. `clear`: all of it above what lies over the foot of the screen (`covered`). */
export interface Frame { look: [number, number, number]; pitch: number; w: number; h: number; yaw?: number; clear?: true }
/** Where a finger is: in the scene, level with the thing it holds, and how far it went across the screen (1: its shorter side). */
export interface Touch { at: THREE.Vector3; dx: number; dy: number; /** in pixels, for `level` */ px: number; py: number }

/** Something one can touch. Its button lies over it, so that a keyboard, a screen reader and a test find it too. */
export interface Prop {
  o: THREE.Object3D;
  /** the middle of it, seen from its own origin, and how far a finger may miss it */
  mid: [number, number, number];
  r: number;
  name: string;
  /** a few words under it, when they differ from the name; '' for none */
  label?: string;
  /** where they go when something else stands in front of its foot */
  at?: 'on' | 'over' | '';
  shown: boolean;
  /** this is what to do next */
  glow: boolean;
  down?(t: Touch): void;
  move?(t: Touch): void;
  /** `moved`: it was dragged, not tapped */
  up?(moved: boolean, t: Touch): void;
  /** a click without a finger holds it down until this is true; left out, it lets go at once */
  until?(): boolean;
}
interface Placed extends Prop { b: HTMLButtonElement; tag: HTMLElement; sig: string; let: (() => void) | null }

const SUN = new THREE.Vector3(-1.6, 3.4, 2.4), tone = new THREE.Color();

export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  readonly view = el('div', { class: 'play stage' });
  /** what to show when the screen is upright, and when it is wide */
  frame: { tall: Frame; wide: Frame };
  /** how many pixels at the foot of the screen something lies over; only a frame that is `clear` minds */
  covered = 0;
  /** as many of them as the camera makes way for by now */
  private spared = 0;
  private seen: Frame | null = null;
  private props: Placed[] = [];
  private held: { p: Placed; id: number; x: number; y: number; moved: boolean } | null = null;
  private pops: { e: HTMLElement; at: THREE.Vector3; life: number }[] = [];
  private waits: { t: number; f: () => void }[] = [];
  private shut: (() => boolean) | null = null;
  private readonly sheet = el('div', { class: 'things' });
  private readonly sun = new THREE.DirectionalLight('#fff1d4', 2.7);
  private readonly air = new THREE.HemisphereLight('#e2efff', '#dccfae', 2.15);
  private skies: [THREE.Texture, THREE.Texture] | null = null;

  /** `haze`: from how far away things fade, and where they are gone; a counter needs little, a street more. */
  constructor(o: { frame: { tall: Frame; wide: Frame }; sky?: [string, string]; haze?: [number, number]; tick?(dt: number): void; end?(): void }) {
    // the set that is still up is struck first: what it puts back must not undo this one
    abortMini();
    this.frame = o.frame;
    this.scene.add(this.air);
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0006;
    this.shade(0, 0, 3.4);
    sun.shadow.normalBias = 0.012;
    sun.shadow.radius = 3;
    this.scene.add(sun, sun.target);
    const [top, low] = o.sky ?? ['#8fd0f2', '#fdf3d6'];
    this.scene.background = sky(top, low);
    this.scene.fog = new THREE.Fog(low, ...(o.haze ?? [9, 34]));
    this.view.append(this.sheet);
    root.classList.add('staged');
    fxIn(this.scene);
    this.shut = playMini(this.view, {
      press: () => {},
      set: this,
      tick: (dt) => { this.tick(dt); o.tick?.(dt); },
      end: () => {
        this.shut = null;
        this.held = null;
        root.classList.remove('staged');
        fxIn();
        this.scene.traverse((q) => { if (q instanceof THREE.DirectionalLight) q.shadow.dispose(); });
        for (const t of this.skies ?? [this.scene.background as THREE.Texture]) t.dispose();
        o.end?.();
      },
    });
    this.aim(1);
  }

  get open(): boolean { return !!this.shut; }
  get tall(): boolean { return innerWidth < innerHeight; }
  close(): void { this.shut?.(); }
  /** Where shadows fall: around (x, z), so many metres to each side. */
  shade(x: number, z: number, r: number): void {
    const { sun } = this, c = sun.shadow.camera;
    sun.target.position.set(x, 0, z);
    sun.position.copy(SUN).multiplyScalar(2 + r * 0.5).add(sun.target.position);
    Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 14 + r * 5 });
    c.updateProjectionMatrix();
  }
  /** How late it is outside, 0 to 1: the sky behind the window goes dark, and in here somebody has lit the lamps. */
  dusk(k: number): void {
    this.skies ??= [this.scene.background as THREE.Texture, sky('#27356b', '#6f7fc4')];
    this.scene.background = this.skies[k > 0.5 ? 1 : 0];
    this.scene.fog!.color.set(k > 0.5 ? '#6f7fc4' : '#fdf0cf');
    this.sun.color.set('#fff1d4').lerp(tone.set('#b9c4ff'), k);
    this.sun.intensity = 2.7 - 1.7 * k;
    this.air.color.set('#e2efff').lerp(tone.set('#ffd9a0'), k);
    this.air.intensity = 2.15 - 0.45 * k;
  }
  /** Be at the frame at once, instead of gliding there. */
  cut(): void { this.aim(1); }

  // ───────── time ─────────
  /** Comes back after so many seconds of play; never, when the stage is gone by then. */
  wait(t: number): Promise<void> { return new Promise((f) => { this.waits.push({ t, f }); }); }
  /** Calls `f` with 0 to 1 for so many seconds. */
  async glide(seconds: number, f: (k: number) => void): Promise<void> {
    let t = 0;
    f(0);
    while (t < seconds) { t += await this.next(); f(ease(Math.min(1, t / seconds))); }
  }
  private nexts: ((dt: number) => void)[] = [];
  next(): Promise<number> { return new Promise((f) => { this.nexts.push(f); }); }

  // ───────── things ─────────
  prop(o: THREE.Object3D, spec: Partial<Prop> & Pick<Prop, 'name' | 'r'>): Prop {
    const tag = el('span'), b = el('button', { class: 'thing' }, tag);
    const p: Placed = { o, mid: [0, 0, 0], shown: true, glow: false, ...spec, b, tag, sig: '', let: null };
    const start = (id: number, x: number, y: number): void => {
      if (this.held) return;
      unlock();
      this.held = { p, id, x, y, moved: false };
      b.classList.add('held');
      p.down?.(this.touch(p, x, y));
    };
    const stop = (id: number, x?: number, y?: number): void => {
      const h = this.held;
      if (h?.p !== p || h.id !== id) return;
      this.held = null;
      b.classList.remove('held');
      p.up?.(h.moved, this.touch(p, x ?? h.x, y ?? h.y, h));
    };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (this.held) return; b.setPointerCapture(e.pointerId); start(e.pointerId, e.clientX, e.clientY); });
    b.addEventListener('pointermove', (e) => {
      const h = this.held;
      if (h?.p !== p || h.id !== e.pointerId) return;
      if (Math.hypot(e.clientX - h.x, e.clientY - h.y) > 9) h.moved = true;
      if (h.moved) p.move?.(this.touch(p, e.clientX, e.clientY, h));
    });
    for (const k of ['pointerup', 'pointercancel'] as const) b.addEventListener(k, (e) => stop(e.pointerId, e.clientX, e.clientY));
    const KEY = -7;
    b.addEventListener('keydown', (e) => { if (e.code !== 'Space' && e.code !== 'Enter') return; e.preventDefault(); if (!e.repeat) start(KEY, 0, 0); });
    b.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); stop(KEY); } });
    b.addEventListener('blur', () => stop(KEY));
    // a click that no finger made
    b.addEventListener('click', (e) => { if (e.detail > 0 || this.held) return; start(KEY, 0, 0); if (p.until && !p.until()) p.let = () => stop(KEY); else stop(KEY); });
    this.sheet.append(b);
    this.props.push(p);
    this.place(p);
    return p;
  }
  /** It is no longer something to touch; a paw that still holds it lets go. */
  drop(p: Prop): void {
    if (this.held?.p === p) this.held = null;
    const i = this.props.indexOf(p as Placed);
    if (i >= 0) this.props.splice(i, 1)[0].b.remove();
  }

  private touch(p: Prop, x: number, y: number, from?: { x: number; y: number }): Touch {
    const side = Math.min(innerWidth, innerHeight);
    ray.setFromCamera(spot.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), this.camera);
    // the upright plane that faces the camera, through the thing
    const at = p.o.getWorldPosition(new THREE.Vector3());
    flat.setFromNormalAndCoplanarPoint(this.camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), at);
    ray.ray.intersectPlane(flat, at);
    return { at, dx: from ? (x - from.x) / side : 0, dy: from ? (y - from.y) / side : 0, px: x, py: y };
  }
  /** Where the ray of a finger meets something. */
  hit(x: number, y: number, on: THREE.Object3D): THREE.Vector3 | null {
    ray.setFromCamera(spot.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), this.camera);
    return ray.intersectObject(on, true)[0]?.point ?? null;
  }
  /** What a finger points at on a table top this high. */
  level(t: Touch, y: number): THREE.Vector3 {
    ray.setFromCamera(spot.set((t.px / innerWidth) * 2 - 1, 1 - (t.py / innerHeight) * 2), this.camera);
    return ray.ray.intersectPlane(flat.set(v.set(0, 1, 0), -y), new THREE.Vector3()) ?? t.at.clone().setY(y);
  }
  /** Pixels on the screen, from the top left. */
  onScreen(at: THREE.Vector3): [number, number] {
    v.copy(at).project(this.camera);
    return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
  }

  private place(p: Placed): void {
    const sig = `${p.shown}|${p.glow}|${p.name}|${p.label ?? p.name}|${p.at ?? ''}`;
    if (sig !== p.sig) {
      p.sig = sig;
      p.b.hidden = !p.shown;
      p.b.classList.toggle('glow', p.glow);
      p.b.setAttribute('aria-label', tr(p.name));
      p.tag.textContent = tr(p.label ?? p.name);
      p.tag.hidden = p.tag.textContent === '';
      p.tag.className = p.at ?? '';
    }
    if (!p.shown) return;
    p.o.updateWorldMatrix(true, false);
    p.o.localToWorld(w.set(...p.mid));
    const [x, y] = this.onScreen(w), far = w.distanceTo(this.camera.position);
    const size = Math.max(54, (p.r / (far * Math.tan((this.camera.fov * Math.PI) / 360))) * innerHeight);
    p.b.style.cssText = `width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;transform:translate(${(x - size / 2).toFixed(1)}px,${(y - size / 2).toFixed(1)}px)`;
  }

  /** Words that rise from somewhere. */
  pop(text: string, at: THREE.Vector3, img?: string | HTMLElement): void {
    const e = el('div', { class: 'tag' }, el('div', { class: 'fly' }, typeof img === 'string' ? icon(img) : img, text));
    this.view.append(e);
    this.pops.push({ e, at: at.clone(), life: 1.25 });
  }

  // ───────── the camera ─────────
  /** `k`: how far to go towards the frame at once. */
  private aim(k: number): void {
    const f = this.tall ? this.frame.tall : this.frame.wide, s = (this.seen ??= { ...f, look: [...f.look] });
    for (const i of [0, 1, 2] as const) s.look[i] += (f.look[i] - s.look[i]) * k;
    for (const q of ['pitch', 'w', 'h'] as const) s[q] += (f[q] - s[q]) * k;
    s.yaw = (s.yaw ?? 0) + ((f.yaw ?? 0) - (s.yaw ?? 0)) * k;
    this.spared += ((f.clear ? Math.min(this.covered, innerHeight * 0.7) : 0) - this.spared) * k;
    const c = this.camera, high = Math.max(1, innerHeight), aspect = innerWidth / high, half = Math.tan((c.fov * Math.PI) / 360);
    const d = Math.max(s.h / (half * (1 - this.spared / high)), s.w / (half * aspect));
    c.aspect = aspect;
    c.position.set(s.look[0] + Math.sin(s.yaw) * Math.cos(s.pitch) * d, s.look[1] + Math.sin(s.pitch) * d, s.look[2] + Math.cos(s.yaw) * Math.cos(s.pitch) * d);
    c.lookAt(...s.look);
    // the middle of the picture goes to the middle of what is left of the screen
    if (this.spared) c.setViewOffset(innerWidth, high, 0, this.spared / 2, innerWidth, high); else c.clearViewOffset();
    c.updateMatrixWorld();
  }
  private wasTall = innerWidth < innerHeight;
  private tick(dt: number): void {
    for (const q of [...this.waits]) if ((q.t -= dt) <= 0) { this.waits.splice(this.waits.indexOf(q), 1); q.f(); }
    for (const f of this.nexts.splice(0)) f(dt);
    const turned = this.wasTall !== this.tall;
    this.wasTall = this.tall;
    this.aim(turned ? 1 : 1 - Math.exp(-dt * 5));
    for (const p of this.props) { this.place(p); if (p.let && (this.held?.p !== p || p.until!())) { const f = p.let; p.let = null; f(); } }
    for (const q of [...this.pops]) {
      if ((q.life -= dt) <= 0) { q.e.remove(); this.pops.splice(this.pops.indexOf(q), 1); continue; }
      const [x, y] = this.onScreen(q.at);
      q.e.style.transform = `translate(${x}px,${y}px)`;
    }
  }
}

const ray = new THREE.Raycaster(), spot = new THREE.Vector2(), flat = new THREE.Plane(), v = new THREE.Vector3(), w = new THREE.Vector3();
export const ease = (k: number): number => k * k * (3 - 2 * k);
function sky(top: string, low: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 128;
  const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, top);
  g.addColorStop(0.62, low);
  x.fillStyle = g;
  x.fillRect(0, 0, 2, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

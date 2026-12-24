// Behind a counter: the set, the customer on the other side, what they say, their order, and the till.
// What lies on the counter and what is done with it belongs to the module that opens the shop.
import * as THREE from 'three';
import { Actor } from '../core/actors';
import { make, paint } from '../core/assets';
import type { Dye } from '../core/assets';
import { sfx } from '../core/audio';
import { flow } from '../core/flow';
import { Stage } from '../core/stage';
import type { Frame } from '../core/stage';
import { coin, el, icon } from '../core/ui';
import type { NpcId } from './people';
import { NPCS, NPC_IDS } from './people';
import { everyone } from './residents';
import { draw } from './today';
import './shop.css';

/** Somebody who comes to a counter; plain data, so it can be saved. */
export interface Guest { id: string; name: string; kind: string; turn: number; size: number }
export const guestOf = (id: NpcId): Guest => ({ id, name: NPCS[id].name, kind: id, turn: 0, size: NPCS[id].size ?? 1 });
export const faceOf = (g: Guest): string => `face_${g.kind}`;
/** `n` different ones; about one in three from the city, once people live there. */
export function someGuests(n: number, roll: () => number, not: string[] = []): Guest[] {
  const city = draw(everyone().filter((r) => !not.includes(r.id)), n, roll).map((r): Guest => ({ id: r.id, name: r.name, kind: r.kind, turn: r.turn, size: r.child ? 0.8 : 1 }));
  const known = draw(NPC_IDS.filter((id) => !not.includes(id)), n, roll).map(guestOf);
  return known.map((g, i) => (city[i] && roll() < 0.34 ? city[i] : g));
}

/** The counter's top is the ground of the set; the street is this much lower. */
export const STREET = -0.72;
/** Where the customer stands. */
export const SPOT = new THREE.Vector3(0, STREET, -1.12);

const FRAME: { tall: Frame; wide: Frame } = {
  tall: { look: [0, 0.47, 0], pitch: 0.41, w: 0.75, h: 1.1 },
  wide: { look: [0, 0.33, -0.2], pitch: 0.38, w: 1.62, h: 0.83 },
};

function scenery(at: THREE.Object3D): void {
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(40, 40), new THREE.MeshLambertMaterial({ color: '#a5cf68' }));
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, STREET - 0.01, -10);
  const way = new THREE.Mesh(new THREE.PlaneGeometry(60, 2.6), new THREE.MeshLambertMaterial({ color: '#efe2c4' }));
  way.rotation.x = -Math.PI / 2;
  way.position.set(0, STREET, -1.9);
  for (const m of [lawn, way]) { m.receiveShadow = true; at.add(m); }
  const put = (name: string, x: number, z: number, s = 1, r = 0, dye?: Dye): void => {
    const o = make(name, paint, false, dye);
    o.position.set(x, STREET, z);
    o.scale.setScalar(s);
    o.rotation.y = r;
    at.add(o);
  };
  // the other side of the street, near enough to look into its windows
  put('florist', -2.5, -7.3, 0.72, 0.1, { roof: '#d8718f', wall: '#fff4dc' });
  put('bookshop', 2.5, -7.4, 0.72, -0.1, { roof: '#5a9fd0', wall: '#ffe9d0' });
  put('cottage', -7.4, -8, 0.8, 0.25, { roof: '#6aa862', wall: '#fff4dc' });
  put('cottage2', 7.5, -8, 0.8, -0.25, { roof: '#e0664a', wall: '#fff4dc' });
  put('hall', 0, -16, 0.8);
  for (const [n, x, z, s] of [['tree0', -4.9, -7, 0.5], ['tree1', 5, -7, 0.5], ['cypress', 0, -8.4, 0.6], ['cypress', -10.2, -8, 0.8], ['cypress', 10.4, -7.6, 0.8]] as const) put(n, x, z, s, x);
  for (const [n, x, z, s] of [['flowerbush', -1.05, -4.05, 0.62], ['flowerbush', 0.95, -4.1, 0.62], ['bush', -3.7, -4.3, 0.7], ['bush', 3.7, -4.3, 0.7], ['flowerbush', 5.2, -4.2, 0.8], ['flowerbush', -5.3, -4.2, 0.8]] as const) put(n, x, z, s, x);
  put('lantern', -2.35, -3.5, 0.8);
  put('lantern', 2.4, -3.5, 0.8, Math.PI);
  // flowers in the grass on this side of the houses
  for (let i = 0; i < 150; i++) {
    const a = (i * 0.618034) % 1, b = (i * 0.754878) % 1, x = (a - 0.5) * 15, z = -3.45 - b * 2.1;
    put(i % 3 ? 'grass' : `flower${i % 6}`, x, z, i % 3 ? 1.1 + a : 0.75, i);
  }
}

export class Shop {
  readonly stage: Stage;
  /** everything on the counter goes in here */
  readonly top = new THREE.Group();
  actor: Actor | null = null;
  private who: Guest | null = null;
  private readonly talk = el('div', { class: 'shop-talk', hidden: true, role: 'status' });
  private readonly order = el('div', { class: 'shop-order', hidden: true });
  private readonly dots = el('div', { class: 'shop-dots' });
  private readonly till = el('b', {}, '0');
  private readonly keys = el('div', { class: 'shop-keys' });
  private path: { x: number; done: () => void } | null = null;
  private earned = 0;

  constructor(o: { cloth: string; frame?: Partial<typeof FRAME>; leave(): void; tick?(dt: number): void; end?(): void }) {
    this.stage = new Stage({ frame: { ...FRAME, ...o.frame }, tick: (dt) => { this.tick(dt); o.tick?.(dt); }, end: () => o.end?.() });
    const s = this.stage.scene;
    scenery(s);
    const counter = make('shopcounter');
    counter.scale.set(1.25, 1, 1.42);
    counter.position.z = 0.32;
    const cloth = make('runner', paint, true, { roof: o.cloth });
    cloth.position.set(0, 0.002, 0.12);
    const roof = make('valance', paint, false, { roof: o.cloth });
    roof.position.set(0, 1.42, -0.62);
    s.add(counter, cloth, roof, this.top);
    for (const x of [-1.72, 1.72]) { const p = make('shoppost', paint, false); p.position.set(x, STREET, -0.66); s.add(p); }
    this.stage.view.append(
      el('div', { class: 'shop-top' },
        el('button', { class: 'x', 'aria-label': 'Leave the shift', onclick: () => { sfx('tap'); o.leave(); } }, '✕'),
        this.dots, el('div', { class: 'shop-till' }, coin(), this.till)),
      this.talk, this.order, this.keys);
  }
  close(): void { this.stage.close(); }
  get open(): boolean { return this.stage.open; }

  add(name: string, x = 0, y = 0, z = 0, dye?: Dye): THREE.Group {
    const g = make(name, paint, true, dye);
    g.position.set(x, y, z);
    this.top.add(g);
    return g;
  }

  // ───────── the customer ─────────
  async enter(g: Guest, i: number, n: number): Promise<void> {
    this.who = g;
    this.dots.replaceChildren(...Array.from({ length: n }, (_, k) => el('i', { class: k < i ? 'had' : k === i ? 'now' : '' })));
    const side = i % 2 ? 1 : -1;
    const a = this.actor = new Actor(g.kind, side * 2.7, SPOT.z, g.size, g.turn, { on: this.stage.scene, y: STREET });
    a.heading = a.g.rotation.y = -side * 1.57;
    sfx('bell');
    await this.walk(0);
    a.heading = 0;
    await this.stage.wait(0.25);
  }
  private walk(x: number): Promise<void> { return new Promise((done) => { this.path = { x, done }; }); }
  async leave(): Promise<void> {
    const a = this.actor;
    this.hush();
    this.ticket(null);
    if (!a) return;
    await this.walk(a.pos.x < 0.01 && Math.random() < 0.5 ? -2.8 : 2.8);
    a.leave();
    this.actor = null;
  }
  say(text: string, pose: 'talk' | 'cheer' | 'none' = 'talk'): void {
    this.talk.hidden = false;
    this.talk.replaceChildren(el('b', {}, this.who?.name ?? ''), el('p', {}, text));
    this.talk.style.animation = 'none';
    void this.talk.offsetWidth;
    this.talk.style.animation = '';
    if (this.actor && pose !== 'none') this.actor.strike(pose);
    sfx('voice');
  }
  hush(): void { this.talk.hidden = true; }
  /** The slip with what they asked for; null takes it away. */
  ticket(kids: (Node | null)[] | null, press?: () => void, name = 'Show me how'): void {
    this.order.hidden = !kids;
    if (!kids) return;
    const inside = kids.filter((k) => k !== null);
    this.order.replaceChildren(press ? el('button', { 'aria-label': name, onclick: press }, ...inside) : el('div', {}, ...inside));
  }
  buttons(...kids: (HTMLElement | null | false)[]): void { this.keys.replaceChildren(...kids.filter((k): k is HTMLElement => !!k)); }

  /** Coins jump into the till. */
  pay(n: number, tips: number): void {
    this.earned += n + tips;
    this.till.textContent = `${this.earned}`;
    const at = SPOT.clone().setY(0.55);
    this.stage.pop(`+${n + tips}`, at, coin());
    sfx('coin');
  }
  /** They take what was made for them: it goes into their paws and along with them. */
  async take(o: THREE.Object3D, y = 0.42, z = 0.42, x = 0): Promise<void> {
    const a = this.actor!, from = o.position.clone(), to = this.top.worldToLocal(a.g.localToWorld(new THREE.Vector3(x / a.scale, y / a.scale, z / a.scale))), mid = new THREE.Vector3();
    await this.stage.glide(0.45, (k) => { o.position.copy(mid.lerpVectors(from, to, k)); o.position.y += Math.sin(k * Math.PI) * 0.12; });
    a.g.attach(o);
  }

  private tick(dt: number): void {
    const a = this.actor;
    if (!a) return;
    a.speed = 0;
    if (this.path) {
      const d = this.path.x - a.pos.x;
      if (Math.abs(d) < 0.06) { const f = this.path.done; this.path = null; f(); } else a.move(d, 0, 2.3, dt);
    } else if (a.pose === 'cheer' ? a.t > 1.1 : a.t > 1.8) a.strike('none');
    a.update(dt, flow.now);
  }
}

/** A small picture with a number, for an order slip. */
export const need = (img: string | HTMLElement, n?: number | string, name = ''): HTMLElement => el('span', { class: 'need', title: name }, typeof img === 'string' ? icon(img) : img, n !== undefined && el('b', {}, `${n}`));

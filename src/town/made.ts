// What the player made with their own paws: bouquets and cakes. They are kept as a few numbers, so they can be built again
// anywhere: on the counter, in the memory book, in the arms of whoever steps off the train.
import * as THREE from 'three';
import { make, paint } from '../core/assets';
import { slice, touch } from '../core/save';

// ───────── flowers ─────────
export type Tint = 'yellow' | 'white' | 'green' | 'red' | 'pink' | 'purple' | 'blue';
interface Flower { model: string; name: string; tint: Tint; /** the level that brings it */ from: number }
const FLOWER_TABLE = {
  mum: { model: 'fl_mum', name: 'Mum', tint: 'yellow', from: 1 },
  daisy: { model: 'fl_daisy', name: 'Daisy', tint: 'white', from: 1 },
  sun: { model: 'fl_sun', name: 'Sunflower', tint: 'yellow', from: 1 },
  fern: { model: 'fl_fern', name: 'Fern', tint: 'green', from: 1 },
  tulip: { model: 'fl_tulip', name: 'Tulip', tint: 'red', from: 2 },
  rose: { model: 'fl_rose', name: 'Rose', tint: 'pink', from: 3 },
  lavender: { model: 'fl_lavender', name: 'Lavender', tint: 'purple', from: 5 },
  blue: { model: 'fl_blue', name: 'Cornflower', tint: 'blue', from: 8 },
} satisfies Record<string, Flower>;
export type FlowerId = keyof typeof FLOWER_TABLE;
export const FLOWERS: Record<FlowerId, Flower> = FLOWER_TABLE;
export const FLOWER_IDS = Object.keys(FLOWER_TABLE) as FlowerId[];

/** `stems`: which flower, and which of the SLOTS it is in. */
export interface Bouquet { stems: [FlowerId, number][]; wrap: string; bow: string; note: string; /** how it was turned when it was tied */ turn: number; /** who got it */ for: string }
/** Where stems go: how far around from the front, how far they lean out, how long they are. */
export const SLOTS: readonly (readonly [number, number, number])[] = [
  [0, 0.06, 1], [-0.75, 0.3, 0.98], [0.75, 0.3, 0.98], [2.5, 0.27, 1.04], [-2.5, 0.27, 1.04],
  [0, 0.42, 0.88], [-1.55, 0.47, 0.94], [1.55, 0.47, 0.94], [3.14, 0.42, 1.02],
];
/** One stem in its slot, as it stands in the paper. */
export function buildStem(id: FlowerId, slot: number): THREE.Group {
  const [a, lean, long] = SLOTS[slot], g = new THREE.Group(), o = make(FLOWERS[id].model);
  o.rotation.y = slot * 1.7;
  g.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), lean);
  g.scale.setScalar(long);
  g.add(o);
  return g;
}
/** Where the bloom of a slot is, seen from the tip of the paper. */
export const bloomAt = (slot: number): THREE.Vector3 => { const [a, l, k] = SLOTS[slot]; return new THREE.Vector3(Math.sin(a) * Math.sin(l), Math.cos(l), Math.cos(a) * Math.sin(l)).multiplyScalar(0.5 * k); };
/** The tip of the paper is at the origin; it opens upwards. */
export function buildBouquet(b: Bouquet): THREE.Group {
  const g = new THREE.Group(), in3 = new THREE.Group(), paper = make('bouquetwrap', paint, true, { wall: b.wrap });
  for (const [id, slot] of b.stems) in3.add(buildStem(id, slot));
  in3.rotation.y = b.turn;
  g.add(in3, paper);
  if (b.bow) {
    const bow = make('bow', paint, true, { roof: b.bow });
    bow.position.set(0, 0.11, 0.088);
    bow.rotation.x = -0.25;
    g.add(bow);
  }
  if (b.note) {
    const card = make('tagcard');
    card.position.set(0.1, 0.045, 0.115);
    card.rotation.set(-0.2, 0.25, -0.18);
    g.add(card);
  }
  return g;
}

// ───────── cakes ─────────
/** `short`: for a counter that has all of them. */
interface Topping { model: string; name: string; short: string; from: number; k: number }
const TOPPING_TABLE = {
  strawberry: { model: 'item_strawberry', name: 'Strawberries', short: 'Berries', from: 1, k: 0.31 },
  carrot: { model: 'tp_carrot', name: 'Carrot slices', short: 'Carrots', from: 1, k: 1 },
  cookie: { model: 'tp_cookie', name: 'Star cookies', short: 'Stars', from: 1, k: 1 },
  candle: { model: 'tp_candle', name: 'Candles', short: 'Candles', from: 1, k: 1 },
  choc: { model: 'tp_choc', name: 'Chocolate', short: 'Choco', from: 3, k: 1.1 },
  flower: { model: 'tp_flower', name: 'Sugar flowers', short: 'Flowers', from: 5, k: 1.15 },
} satisfies Record<string, Topping>;
export type ToppingId = keyof typeof TOPPING_TABLE;
export const TOPPINGS: Record<ToppingId, Topping> = TOPPING_TABLE;
export const TOPPING_IDS = Object.keys(TOPPING_TABLE) as ToppingId[];
interface Icing { name: string; wall: string; roof: string; from: number }
const ICING_TABLE = {
  cream: { name: 'Vanilla', wall: '#fff3da', roof: '#ffffff', from: 1 },
  berry: { name: 'Strawberry', wall: '#ffb9cb', roof: '#fff4f6', from: 1 },
  mint: { name: 'Mint', wall: '#b5e3cd', roof: '#fbfff4', from: 3 },
  choc: { name: 'Chocolate', wall: '#9a6243', roof: '#ffe9cf', from: 5 },
} satisfies Record<string, Icing>;
export type IcingId = keyof typeof ICING_TABLE;
export const ICINGS: Record<IcingId, Icing> = ICING_TABLE;
export const ICING_IDS = Object.keys(ICING_TABLE) as IcingId[];
const BARE = { wall: '#e8b46c', roof: '#dca45b' };

/** `bits`: what is on top, and where, from the middle. `time`: minutes past noon, on a cake that is a clock. */
export interface Cake { icing: IcingId | ''; bits: [ToppingId, number, number][]; time: number | null; for: string }
/** The top of the cake is this high above the counter, and this wide. */
export const CAKE = { top: 0.406, r: 0.25 };
export function buildTopping(id: ToppingId): THREE.Group {
  const t = TOPPINGS[id], g = new THREE.Group(), o = make(t.model);
  o.scale.setScalar(t.k);
  if (id === 'strawberry') o.position.y = 0.022;
  g.add(o);
  return g;
}
/** The two hands turn around the middle: twelve is away from the reader. */
export function setHands(hands: { hour: THREE.Object3D; minute: THREE.Object3D }, time: number): void {
  hands.hour.rotation.y = -(time / 720) * Math.PI * 2;
  hands.minute.rotation.y = -((time % 60) / 60) * Math.PI * 2;
}
export interface CakeParts { g: THREE.Group; hands: { hour: THREE.Object3D; minute: THREE.Object3D } | null; bits: THREE.Object3D[] }
/** On its stand, or without one. */
export function buildCake(c: Cake, stand = true): CakeParts {
  const g = new THREE.Group(), y = stand ? 0.146 : 0, coat = c.icing ? ICINGS[c.icing] : BARE;
  if (stand) g.add(make('cakestand'));
  const cake = make('roundcake', paint, true, coat), rim = make('cakerim', paint, true, coat);
  cake.position.y = y;
  rim.position.y = y + 0.258;
  rim.visible = !!c.icing;
  g.add(cake, rim);
  const bits = c.bits.map(([id, x, z], i) => {
    const o = buildTopping(id);
    o.position.set(x, y + 0.26, z);
    o.rotation.y = i * 1.3;
    g.add(o);
    return o;
  });
  let hands: CakeParts['hands'] = null;
  if (c.time !== null) {
    hands = { hour: make('hourhand'), minute: make('minutehand') };
    hands.hour.position.y = y + 0.262;
    hands.minute.position.y = y + 0.278;
    g.add(hands.hour, hands.minute);
    setHands(hands, c.time);
  }
  return { g, hands, bits };
}
/** 3:56, from minutes past noon. */
export const clockSays = (time: number): string => `${Math.floor(time / 60) || 12}:${String(time % 60).padStart(2, '0')}`;
/** What the town's clock says when the train comes, and what the ticket says. */
export const TOWN_TIME = 236, TRAIN_TIME = 240;

// ───────── kept ─────────
/** How many of each the memory book holds; the oldest one makes room. */
const PAGES = 9;
export const made = slice('made', () => ({
  bouquets: [] as Bouquet[], cakes: [] as Cake[],
  /** the two that were made for Pip's mum */
  bouquet: null as Bouquet | null, cake: null as Cake | null,
  /** the picture from the platform, as a data URL */
  photo: '',
}), { keep: true });
export function keep(kind: 'bouquets', b: Bouquet): void;
export function keep(kind: 'cakes', c: Cake): void;
export function keep(kind: 'bouquets' | 'cakes', it: Bouquet | Cake): void {
  const list = made[kind] as (Bouquet | Cake)[];
  list.push(JSON.parse(JSON.stringify(it)));
  if (list.length > PAGES) list.shift();
  touch();
}

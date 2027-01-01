// The sockets of the town: how a module adds to a place that belongs to another one, without either knowing the other.
// Plug in from a module's `init`. (Numbers are changed through core/bonus.ts instead.)
import type { Object3D } from 'three';
import { slot } from '../core/slot';
import type { Folk, Pastime } from './folk';
import type { ItemId } from './items';
import type { NpcId } from './people';

/** Something for sale in Bruno's store. `id` is what lands in the basket. Asked each time the store is drawn. */
export interface Good { id: string; cost: number; text: string }
export const storeGoods = slot<() => Good[]>();

/** Another tab in Bruno's store. */
export interface StoreTab {
  id: string;
  name: string;
  shown?(): boolean;
  /** the store opens on this tab: there is something to decide */
  first?(): boolean;
  draw(body: HTMLElement, redraw: () => void): void;
}
export const storeTabs = slot<StoreTab>();

/** Something money improves for good. `text` and `cost` have one entry per step; the picture is `up_<id>`. */
export interface Upgrade { id: string; name: string; text: string[]; cost: number[]; bought?(level: number): void }
export const upgrades = slot<Upgrade>();

/** What there is to settle with a neighbour, besides a chat. */
export interface Errand {
  /** they are waiting for something */
  open(id: NpcId): boolean;
  /** a picture of it when the player can settle it now */
  ready(id: NpcId): string | null;
  /** a row in the talk panel; `say` changes what the neighbour says */
  draw(id: NpcId, say: (line: string) => void, redraw: () => void): HTMLElement | null;
}
export const errands = slot<Errand>();

/** Items the player can come by: a list, or a question about one of them when that changes. The town never asks for something nobody can make. */
export const makes = slot<ItemId[] | ((id: ItemId) => boolean)>();
export const canMake = (id: ItemId): boolean => makes.all().some((m) => (Array.isArray(m) ? m.includes(id) : m(id)));

/** The garden, for whoever brings something for it: so many beds are sown and watered, as far as there is room. */
export const gardens = slot<(crop: ItemId, beds: number) => void>();

/** True while the player still has a way to earn: when none is left, the store helps out. */
export const means = slot<() => boolean>();

/** A line under the stall's trays; null when there is nothing to say. */
export const stallNotes = slot<() => string | null>();

/** Goals that are not simply counted from the start of the chapter. */
export interface Gauge {
  stat: string;
  /** the present value, instead of what was counted since the chapter began */
  now?(): number;
  /** reached whatever the count says, because there is nothing left to do */
  done?(): boolean;
}
export const gauges = slot<Gauge>();

/** A row on the "Today" page: something a new day brings. */
export interface TodayPart {
  /** there is something to collect or to do right now */
  waiting(): boolean;
  /** one row, made with `row` or `link` from cells.ts */
  draw(redraw: () => void): HTMLElement | null;
}
export const todayParts = slot<TodayPart>();

/** One answer to "What would you like to do today?", besides the shifts. */
export interface TodayCard {
  img: string;
  name: string;
  text: string;
  /** a word in the corner that makes it stand out */
  badge?: string;
  faces?: string[];
  /** somebody counts on the player: it is shown first, and larger */
  promised?: boolean;
  /** what happens when it is chosen; the page is closed by then. Without it the card only tells what is coming */
  run?(): void;
}
export const todayCards = slot<() => TodayCard | null>();

/** Something that goes on in town at certain hours, for the page behind the clock. */
export interface Happening {
  name: string;
  /** what one does there */
  text: string;
  img: string;
  /** from this hour to that one; left out: at any time */
  hours?: [from: number, to: number];
  /** the place it is at, as some module's `places` has it */
  at: string;
  /** left out: always */
  shown?(): boolean;
}
export const happenings = slot<Happening>();

/** What a neighbour does next, when nobody needs them; null when they would rather have a stroll. */
export const pastimes = slot<(f: Folk) => Pastime | null>();

/** Something a neighbour might say in a chat right now; null when nothing comes to mind. */
export const smallTalk = slot<(id: NpcId) => string | null>();

/** True while a scene is still to come that belongs at the very beginning: the story and the tips wait for it. */
export const prologue = slot<() => boolean>();

/** Something to add to the page at the end of a chapter (counted from 0). */
export const endNotes = slot<(chapter: number) => HTMLElement | null>();

/** A part of the menu, made anew each time the menu opens. */
export interface MenuPart {
  /** the line under the heading */
  text?(): string;
  /** what stands on top of the page */
  top?(): HTMLElement | null;
  /** other pages one can open from here */
  pages?: { img: string; name: string; open(): void }[];
  switches?: { name: string; on(): boolean; flip(): void }[];
  /** seldom needed: small, at the end */
  buttons?(redraw: () => void): HTMLElement[];
  note?(): string | null;
}
export const menuParts = slot<() => MenuPart>();

/** A small picture on the map: a station, a plot for sale. Asked each time the map opens. */
export interface MapPin { x: number; z: number; img: string; name: string }
export const mapPins = slot<() => MapPin[]>();
/** Something that moves about on the little map, `long` metres: the cars of a train. Asked many times a second. */
export interface MapMover { x: number; z: number; heading: number; long: number; colour: string }
export const mapMovers = slot<() => MapMover[]>();
/** Houses that were not there from the beginning. The plan is painted again when `skyline` in core/view.ts goes up. */
export const mapHouses = slot<() => { m: string; x: number; z: number; roof: string; /** half its width and depth, when it is not one of the houses in core/citymap.ts */ size?: [number, number] }[]>();

/** Where in the player's room something of a module can lie. */
export type RoomSpot = 'table' | 'shelf' | 'wall';
/** Something in the player's room that belongs to another module. The room knows where it goes, this says what it is. */
export interface RoomThing {
  spot: RoomSpot;
  name: string;
  /** left out: always there */
  shown?(): boolean;
  /** something in it waits for the player */
  waiting?(): boolean;
  open(): void;
  /** models to put there, made anew each time the room is entered */
  models?(): Object3D[];
}
export const roomThings = slot<RoomThing>();


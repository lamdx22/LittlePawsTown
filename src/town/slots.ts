// The sockets of the town: how a module adds to a place that belongs to another one, without either knowing the other.
// Plug in from a module's `init`. (Numbers are changed through core/bonus.ts instead.)
import { slot } from '../core/slot';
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

/** Items the player can come by. The town never asks for something nobody can make. */
export const makes = slot<ItemId[]>();
export const canMake = (id: ItemId): boolean => makes.all().some((m) => m.includes(id));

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

/** A part of the menu, made anew each time the menu opens. */
export interface MenuPart { text?(): string; buttons?(redraw: () => void): HTMLElement[]; note?(): string | null }
export const menuParts = slot<() => MenuPart>();

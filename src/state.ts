// The player's town, as it is saved. The Falcon SDK owns the storage (userData).
import FalconSDK from '@falcongames/game-client-sdk';
import { BEDS, CHAPTERS, ITEMS, MAX_HEARTS, NPC_IDS, POINTS_PER_HEART, TRAYS, UPGRADES } from './data';
import type { CareerId, CropId, Goal, ItemId, NpcId, UpgradeId } from './data';

/** t: seconds grown since it was watered. */
export interface Bed { crop: CropId; wet: boolean; t: number }
export interface Tray { item: ItemId; n: number; price: number }
export interface Order { item: ItemId; n: number; pay: number }
export interface Placed { k: string; x: number; z: number; r: number }

export interface State {
  v: 1;
  chapter: number;
  coins: number;
  /** goods by item id, seeds as `seed_<crop>` */
  bag: Record<string, number>;
  beds: (Bed | null)[];
  trays: Tray[];
  orders: Partial<Record<NpcId, Order>>;
  hearts: Record<string, number>;
  up: Record<UpgradeId, number>;
  career: CareerId | '';
  decor: Placed[];
  stats: Record<string, number>;
  /** `stats` when the chapter began */
  base: Record<string, number>;
  gifts: number[];
  seed: CropId;
  sound: boolean;
  seen: number;
}

const KEY = 'town';
const SNAP = 'townChapterStart';

export const fresh = (): State => ({
  v: 1, chapter: -1, coins: 12, bag: {}, beds: Array(16).fill(null), trays: [], orders: {}, hearts: {},
  up: { beds: 0, stall: 0, can: 0, boots: 0 }, career: '', decor: [], stats: {}, base: {}, gifts: [],
  seed: 'carrot', sound: true, seen: 0,
});

export let S: State = fresh();
let dirty = false;

export function load(): void {
  const raw = FalconSDK.userData.get()[KEY] as State | undefined;
  if (raw && raw.v === 1) S = { ...fresh(), ...raw };
}
export function touch(): void { dirty = true; }
export function flush(): void {
  if (!dirty) return;
  dirty = false;
  S.seen = Date.now();
  FalconSDK.userData.set({ [KEY]: JSON.parse(JSON.stringify(S)) });
}
/** Remember the town as the chapter begins, so the chapter can be started over. */
export function snapshot(): void { FalconSDK.userData.set({ [SNAP]: JSON.parse(JSON.stringify(S)) }); }
export function restoreSnapshot(): boolean {
  const raw = FalconSDK.userData.get()[SNAP] as State | undefined;
  if (!raw || raw.chapter !== S.chapter) return false;
  const sound = S.sound;
  S = { ...fresh(), ...(JSON.parse(JSON.stringify(raw)) as State), sound };
  touch();
  return true;
}

export const has = (id: string): number => S.bag[id] ?? 0;
export function give(id: string, n = 1): void { S.bag[id] = has(id) + n; touch(); }
export function take(id: string, n = 1): boolean {
  if (has(id) < n) return false;
  S.bag[id] -= n;
  if (!S.bag[id]) delete S.bag[id];
  touch();
  return true;
}
export function count(stat: string, n = 1): void { S.stats[stat] = (S.stats[stat] ?? 0) + n; touch(); }
export function earn(n: number): void { S.coins += n; count('earned', n); }
export function pay(n: number): boolean {
  if (S.coins < n) return false;
  S.coins -= n;
  touch();
  return true;
}

export const hearts = (id: NpcId): number => Math.min(MAX_HEARTS, Math.floor((S.hearts[id] ?? 0) / POINTS_PER_HEART));
export const bedCount = (): number => BEDS[S.up.beds];
export const trayCount = (): number => TRAYS[S.up.stall];
export const isFish = (id: ItemId): boolean => id === 'minnow' || id === 'trout' || id === 'koi';
export const isCooked = (id: ItemId): boolean => id === 'jam' || id === 'cake' || id === 'pie' || id === 'stew';
/** What a thing is worth to this player. */
export const worth = (id: ItemId): number => Math.round(ITEMS[id].price * (S.career === 'angler' && isFish(id) ? 1.4 : 1));
/** Decorations make people stop: up to 40% more customers. */
export const charm = (): number => Math.min(0.4, S.decor.length * 0.03);

export function goalValue(g: Goal): number {
  if (g.stat === 'career') return S.career ? 1 : 0;
  if (g.stat === 'friends') return NPC_IDS.filter((id) => hearts(id) >= 2).length;
  return Math.max(0, (S.stats[g.stat] ?? 0) - (S.base[g.stat] ?? 0));
}
export const goalDone = (g: Goal): boolean => {
  // nothing left to buy counts as bought
  if (g.stat === 'upgrades' && (Object.keys(UPGRADES) as UpgradeId[]).every((u) => S.up[u] >= UPGRADES[u].cost.length)) return true;
  return goalValue(g) >= g.n;
};
export const chapterGoals = (): Goal[] => CHAPTERS[Math.max(0, S.chapter)].goals;

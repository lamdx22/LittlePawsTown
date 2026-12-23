// The save, cut into slices: every module keeps its own, under its own name, and never sees the others.
// The Falcon SDK owns the storage (userData).
import FalconSDK from '@falcongames/game-client-sdk';

const KEY = 'town2';
const SNAP = 'town2ChapterStart';
type Data = Record<string, unknown>;
interface Slice { data: object; fresh: () => object; keep: boolean }
const slices = new Map<string, Slice>();
/** What was read, with the slices of modules that are switched off or gone: they are written back untouched. */
let raw: Data = {};
let dirty = false;

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/**
 * A module's part of the save. The object stays the same one for good, so it can be a constant; its fields are
 * replaced on load. A field added later starts with its value from `fresh`, in old saves too.
 * `keep`: starting a chapter over leaves this slice alone.
 */
export function slice<T extends object>(id: string, fresh: () => T, opts: { keep?: boolean } = {}): T {
  if (slices.has(id)) throw new Error(`Two parts of the game save under "${id}"`);
  const data = fresh();
  slices.set(id, { data, fresh, keep: !!opts.keep });
  return data;
}

const clock = slice('clock', () => ({ seen: 0 }));

function fill(from: Data, restoring: boolean): void {
  raw = copy(from);
  for (const [id, s] of slices) {
    if (restoring && s.keep) continue;
    for (const k of Object.keys(s.data)) delete (s.data as Data)[k];
    Object.assign(s.data, s.fresh(), raw[id]);
  }
}
const pack = (): Data => copy({ ...raw, ...Object.fromEntries([...slices].map(([id, s]) => [id, s.data])) });

/** Call after changing a slice; the save is written every two seconds. */
export function touch(): void { dirty = true; }
export function flush(): void {
  if (!dirty) return;
  dirty = false;
  clock.seen = Date.now();
  FalconSDK.userData.set({ [KEY]: pack() });
}

/**
 * Reads the save and returns how many seconds the player was away. `older` turns a save of an earlier format,
 * found in `userData` under its own keys, into slices.
 */
export function loadSave(older?: (all: Data) => { save: Data; snapshot?: Data } | null): number {
  const all = FalconSDK.userData.get() as Data;
  let data = all[KEY] as Data | undefined;
  if (!data) {
    const old = older?.(all);
    if (old) {
      data = old.save;
      if (old.snapshot) FalconSDK.userData.set({ [SNAP]: old.snapshot });
      touch();
    }
  }
  if (data) fill(data, false);
  return clock.seen ? Math.max(0, (Date.now() - clock.seen) / 1000) : 0;
}

/** Remember everything as it is now, so the chapter can be started over. */
export function snapshot(): void { FalconSDK.userData.set({ [SNAP]: pack() }); }
/** Go back to the snapshot when `fits` agrees that it is the right one. */
export function restoreSnapshot(fits: (all: Data) => boolean): boolean {
  const data = (FalconSDK.userData.get() as Data)[SNAP] as Data | undefined;
  if (!data || !fits(data)) return false;
  fill(data, true);
  touch();
  return true;
}
/** Every slice by name, for tests. */
export const slicesByName = (): Data => Object.fromEntries([...slices].map(([id, s]) => [id, s.data]));

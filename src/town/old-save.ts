// Reads the save of the first version, which was one object, into slices. It leaves the old one where it is.
type Data = Record<string, any>;

function slices(s: Data): Data {
  const { done = 0, ...stats } = s.stats ?? {};
  const { done: _, ...base } = s.base ?? {};
  return {
    clock: { seen: s.seen ?? 0 },
    settings: { sound: s.sound ?? true },
    progress: { chapter: s.chapter, done, base, gifts: s.gifts ?? [] },
    stats,
    bag: { coins: s.coins, items: s.bag ?? {} },
    friends: s.hearts ?? {},
    upgrades: s.up ?? {},
    farm: { beds: s.beds ?? [], seed: s.seed ?? 'carrot' },
    stall: { trays: s.trays ?? [] },
    orders: s.orders ?? {},
    trade: { career: s.career ?? '' },
    decor: { placed: s.decor ?? [] },
  };
}
export function fromFirstVersion(all: Data): { save: Data; snapshot?: Data } | null {
  const s = all.town, snap = all.townChapterStart;
  return s?.v === 1 ? { save: slices(s), snapshot: snap ? slices(snap) : undefined } : null;
}

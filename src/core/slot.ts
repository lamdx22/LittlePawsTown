// A slot is a socket: whoever owns it lists what was plugged in, without knowing who did it.
// The sockets of this game are listed in town/slots.ts.
export interface Slot<T> { add(item: T, order?: number): void; all(): readonly T[] }

/** Items come back by `order` (0 when left out), then in the order they were added. */
export function slot<T>(): Slot<T> {
  const items: { item: T; order: number }[] = [];
  let sorted: T[] = [];
  return {
    add(item, order = 0) {
      items.push({ item, order });
      sorted = [...items].sort((a, b) => a.order - b.order).map((q) => q.item);
    },
    all: () => sorted,
  };
}

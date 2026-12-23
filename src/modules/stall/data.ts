/** Trays by the level of the `stall` upgrade, and what fits on one. */
export const TRAYS = [3, 4, 5, 6];
export const TRAY_SIZE = 6;
/** `chance`: how likely a customer buys at this price. */
export const PRICES = [
  { name: 'Low', mul: 0.8, chance: 1 },
  { name: 'Fair', mul: 1, chance: 0.85 },
  { name: 'High', mul: 1.35, chance: 0.45 },
];
/** Seconds between customers, before anything that draws more of them. */
export const CUSTOMER_EVERY = 4.2;

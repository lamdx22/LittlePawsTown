// Is it what they asked for? A cup, held against an order.
import { Cup } from '../../town/cup';
import { DRINKS, EXACT, NEAR } from './data';
import type { Order } from './data';

export interface Fault { key: 'pearls' | 'honey' | 'berry' | 'tea' | 'milk' | 'ice' | 'mint' | 'lid' | 'shake' | 'straw'; /** too little of it, not too much */ more: boolean }

export class GuestCup extends Cup {
  /** Everything that is not yet as ordered, the first thing first. */
  faults(o: Order): Fault[] {
    const d = DRINKS[o.drink], out: Fault[] = [], tea = this.amount('tea') - d.tea, milk = this.amount('milk') - (d.milk ?? 0);
    const several = (key: 'berry' | 'ice' | 'honey' | 'mint', n: number): void => { const q = this.many(key) - n; if (q) out.push({ key, more: q < 0 }); };
    if (this.pearls !== !!d.pearls) out.push({ key: 'pearls', more: !this.pearls });
    several('honey', d.honey ?? 0);
    several('berry', d.berry ?? 0);
    if (Math.abs(tea) > NEAR) out.push({ key: 'tea', more: tea < 0 });
    if (Math.abs(milk) > (d.milk ? NEAR : 0.01)) out.push({ key: 'milk', more: milk < 0 });
    several('ice', o.ice);
    several('mint', d.mint ?? 0);
    if (!this.lid) out.push({ key: 'lid', more: true });
    if (d.shake && this.mixed < 1) out.push({ key: 'shake', more: true });
    if (this.straw !== d.straw) out.push({ key: 'straw', more: this.straw === 'none' });
    return out;
  }
  /** Poured right to the line. */
  exact(o: Order): boolean {
    const d = DRINKS[o.drink];
    return Math.abs(this.amount('tea') - d.tea) < EXACT && Math.abs(this.amount('milk') - (d.milk ?? 0)) < EXACT;
  }
}

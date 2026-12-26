// The player's house, made larger step by step. Each step is a model of its own, in the colours of the house.
import type { BonusKey } from '../../core/bonus';
import type { Step } from '../../town/works';

export interface Extension extends Step { model: string; /** a number from core/bonus.ts, times so much */ perk: { key: BonusKey; by: number } }
/** The house everybody starts in. */
export const FIRST = 'cottage2';
export const EXTENSIONS: Extension[] = [
  { name: 'Sun room', text: 'Seedlings on every window sill: everything grows 8% faster', cost: 380, goods: { jam: 2 }, time: 300, from: 4, model: 'home2', perk: { key: 'growth', by: 1.08 }, ready: 'The sun room is done. Somebody has already fallen asleep in it.' },
  { name: 'Upper floor', text: 'A room for visitors: 10% more customers at your stall', cost: 800, goods: { cake: 2 }, time: 480, from: 8, model: 'home3', perk: { key: 'customers', by: 1.1 }, ready: 'There is an upstairs now! Mind the third step, it sings.' },
  { name: 'Round tower', text: 'You see from up there what people want: everything sells for 8% more', cost: 1300, goods: { pie: 2 }, time: 600, from: 10, model: 'home4', perk: { key: 'price', by: 1.08 }, ready: 'The tower stands! From the top you can wave to the lighthouse.' },
];

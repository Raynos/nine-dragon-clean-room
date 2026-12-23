import { bag, num, type Part } from '../saves';

/** How each of the big events ended last, by its id (src/zone/big.ts): what stands in its street hangs on it. `at`: seconds he had played by then; `won`: so often in all */
export type How = 'won' | 'lost' | 'left';
export interface Been { how: How; at: number; won: number }
export interface EventsSave { been: Record<string, Been> }
const HOWS: readonly unknown[] = ['won', 'lost', 'left'] satisfies How[];
const part: Part<EventsSave> = {
  id: 'events', of: 'mine', fresh: () => ({ been: {} }),
  read: (raw) => ({ been: Object.fromEntries(Object.entries(bag(bag(raw).been)).flatMap(([id, x]) => { const b = bag(x); return HOWS.includes(b.how) ? [[id, { how: b.how as How, at: num(b.at, 0, 1e9, 0), won: Math.floor(num(b.won, 0, 1e6, 0)) }]] : []; })) }),
};
export default part;

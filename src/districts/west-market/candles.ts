// The stumps of candles that the sellers of this street and of Porters' Row keep on their tables for when the power fails (src/look/things/candles.ts).
import { BEHIND } from './stalls';
import { HALF, ROAD, spot } from './where';

/** m: the table's height, how far in from its back edge and its end they stand, and how much higher among fruit, which fills the whole table */
const TABLE = 0.757, IN = 0.45, END = 0.1, FRUIT = 0.16;
type Stall = readonly [s: number, wide: number, cloth: string, sells: string];
export const candlesOn = (stalls: readonly Stall[], phone: boolean, /** and on other tops: s, q, and how high over the pavement */ tops: readonly (readonly [s: number, q: number, up: number])[] = []): (readonly [number, number, number])[] =>
  [...stalls.map(([s, wide, , sells]) => { const [x, , z] = spot(s + wide / 2 - END, HALF - 0.32 - BEHIND - IN); return [x, ROAD + TABLE + (sells === 'fruit' ? FRUIT : 0), z] as const; }), ...tops.map(([s, q, up]) => spot(s, q, 0.03 + up))].filter((_, i) => !phone || i % 3 === 0);
/** the houses' side: the noodle counter, the tea table, the trader's counter, the lodging's (hands.ts) */
export const TOPS = [[17.8, -5.55, 1.1], [26, -5.2, 0.8], [38.5, -5.95, 1.1], [75.9, -6.85, 1.1]] as const;

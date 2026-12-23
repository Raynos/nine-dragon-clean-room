// The streets of a district whose power can go (look/light/power.ts): its length in six parts, each with the circuit that the lamps there hang on.
import type { District } from '../../look/light/power';
import type { Card } from './district';

export const PARTS = 6;
/** the first of seven circuits that nobody has: six streets, and the candles. 0 stays for what never goes out, and those from 240 on are people's hand lamps */
export function slot(taken: readonly number[]): number { let c = 1; while (taken.includes(c)) c += PARTS + 1; if (c + PARTS + 1 > 240) throw new Error('too many districts for the circuits'); return c; }
export function streetsOf({ id, box: { min, max } }: Pick<Card, 'id' | 'box'>, first: number): District {
  const along = max.x - min.x > max.z - min.z ? 0 : 2, lo = [min.x, min.y, min.z] as const, hi = [max.x, max.y, max.z] as const, part = (hi[along] - lo[along]) / PARTS, set = (v: readonly [number, number, number], to: number): [number, number, number] => { const q: [number, number, number] = [...v]; q[along] = to; return q; };
  return { id, candles: first + PARTS, streets: Array.from({ length: PARTS }, (_, i) => ({ circuit: first + i, lo: set(lo, lo[along] + part * i), hi: set(hi, lo[along] + part * (i + 1) - 0.01) })) };
}
/** which of them a lamp hangs on: the nearest, also for one just outside the district's box */
export function circuitAt({ streets }: District, at: readonly [number, number, number]): number {
  let best = streets[0]!, least = Infinity; for (const s of streets) { const d = Math.max(0, ...[0, 1, 2].map((k) => Math.max(s.lo[k]! - at[k]!, at[k]! - s.hi[k]!))); if (d < least) { least = d; best = s; } } return best.circuit;
}

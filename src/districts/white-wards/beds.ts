// The beds of the White Wards' first street, in their bay's own metres. The bed itself is out of the art set (props.ts), whoever sleeps in it is room.ts.
import { aside } from './where';

export interface Bed { bay: number; x: number; z: number; turn: number; /** its machine stands still */ still?: true }
/** in the two rooms of the ward three each, heads to the wall; and the one that somebody has to breathe for (zone.ts) */
export const BEDS: readonly Bed[] = [...[3, 4].flatMap((bay) => [-1.15, -2.95, -4.75].map((z): Bed => ({ bay, x: -aside(z) + 1.12, z, turn: 7.5 }))), { bay: 5, x: -1.86, z: -2.45, turn: -82.5, still: true }];

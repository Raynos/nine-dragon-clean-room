// The lampless lane: the lowest storey under Sparrow Town's street, as straight as that one and 39 m deeper. Told like the street itself (../sparrow-town/where.ts):
// s metres south of its north end, where the city's stairwell comes down, q metres out from its middle, `up` over its floor. The homes are at -q, the outside at +q.
import type { V3 } from '../../look/parts/shape';
import { spot as above, FLOOR as STREET } from '../sparrow-town/where';

export const FLOOR = 64, CEILING = 11.2;
export const spot = (s: number, q: number, up = 0): V3 => above(s, q, FLOOR + up - STREET);
/** the wall it ends at (behind it nine homes of Sparrow Town), the homes' wall and the wall of tin against the outside */
export const END = 40, HOMES = -2.45, TIN = 2.4;
/** the two painted lamps, the second one bigger; where the scarf falls */
export const PAINTED = [1.7, 6.6] as const, SCARF = 9.4;
/** the only door with paint left on it, and the cage beside it */
export const GREEN = 14, CAGE = GREEN + 1.35;
/** the gap in the tin by which the copper thieves come in and go out, and by which there is a little light */
export const GAP = [34.2, 36.4] as const;
/** the planks overhead, where five people sit and wait: along the homes and along the tin, how high */
export const PLANKS = { from: 7, to: 31, high: 3.55, rows: [-1.95, 1.9], deep: .8 } as const;
/** lamp brackets on both walls, forty from the far wall to the corner */
export const BRACKETS = Array.from({ length: 20 }, (_, i) => 1 + i * 2);

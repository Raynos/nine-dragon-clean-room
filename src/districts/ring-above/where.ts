// D15, White Wards: the street goes on over the white door, ten bays up to where the tower ends, and then once more round it on the crown of its outer wall, 180 m over the roofs. It is counted
// as the wards count it (../white-wards/where.ts): a bay is 15 degrees and .96 m, `on(bay, x, y, z)`, +x uphill, z 0 at the fronts. On the crown z is below 0: -5.65 its inner edge, more is outside.
import type { Mark } from '../../../pages/one/types';
import type { V3 } from '../../look/parts/shape';
import { AT, HALF, RAD, RING, STEP, floorOf, on, toCity, turnOf } from '../white-wards/where';

export { AT, HALF, RAD, STEP, floorOf, on, toCity, turnOf };
/** the bays of the street, the landing over the first home's roof, and the crown */
export const FIRST = 14, LAST = 23, LANDING = 24, TOP = 47;
export const STREET: readonly number[] = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i), CROWN: readonly number[] = Array.from({ length: TOP - LANDING + 1 }, (_, i) => LANDING + i);
/** the boards of the crown over a bay's own floor: a hand over the city's stone there */ export const H = 1.48;
/** its inner edge */ export const IN = -5.65;
/** Its outer edge. In the south the bridge's ground begins 32 m from the tower's middle */
export const outOf = (bay: number): number => (bay === 29 || bay === 30 ? -10.9 : bay === 28 || bay === 31 ? -12 : -12.5);
/** half a bay, `z` metres before its front */ export const half = (z: number): number => (RING.front - z) * Math.tan(7.5 * RAD);
/** The seven houses on stilts, by bay: how high each is. They begin 4.4 m over the bay's floor; the stilts are 1.1 by 1.8 m */
export const STILTS: Readonly<Record<number, number>> = { 27: 4, 28: 4, 29: 7, 30: 7, 31: 7, 32: 7, 33: 4 };
export const FOOT = 4.4, LEGS = [-2.6, 0, 2.6] as const, LEG = { z0: -8.5, z1: -6.7, x: .55 } as const;
/** Mission 14: somebody stands there with nothing but sky behind her. No lamp near by, and the rail goes round behind her */ export const LEDGE = 41, BACK = -8.4;
/** the homes under the street's fronts: how high each is over its own floor. 0: the city left a gap there */ export const HOMES: Readonly<Record<number, number>> = { 14: 4.2, 15: 4.2, 16: 0, 17: 0, 18: 22.9, 19: 22.9, 20: 22.9, 21: 4.2, 22: 7.2, 23: 7.2 };
/** `turn`: 0 looks in over the hollow, 180 out over the city, 90 uphill, -90 down */
export const mark = (bay: number, x: number, z: number, turn: number, y = .05): Mark => ({ at: toCity(on(bay, x, y, z)), facing: (turnOf(bay) + turn) * RAD });
export const roof = (bay: number, x: number, z: number, turn: number, y = H + .05): Mark => mark(bay, x, z, turn, y);
/** boxes to climb from the boards on to the last house on stilts: x, its half, the top over the boards, z from and to */
export const CRATES: readonly (readonly [x: number, half: number, top: number, z0: number, z1: number])[] = [[-.6, .8, 1.5, -8.2, -6.6], [-2, .7, 3, -8.2, -6.6], [-3.2, .6, 4.6, -8.2, -6.6]];
/** what steams: the two pools, the boilers on the crown, the noodle pot */
export const STEAMS: readonly (readonly [bay: number, x: number, y: number, z: number, wide: number])[] = [[16, -.9, .95, -4.2, .9], [16, .9, .95, -4, .9], [17, -.8, .95, -4.3, 1], [17, .9, .95, -4.1, .8], [43, -1.4, H + 2.6, -7, .5], [45, -1.4, H + 2.6, -7, .5], [35, -1.2, H + 1.3, -7.2, .2]];
export type At = V3;

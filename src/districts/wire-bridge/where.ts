// The wire bridge by its own measure: from the public stair below Hum Street eleven metres south, round a corner, and then dead straight, 68 m, to the stair above Red Door.
import type { V3 } from '../../look/parts/shape';

/** the deck. Both stairs have a street at this height */ export const Y = 211.345;
/** the corner, and the way it goes on from there: hard by the truss's mast, which stands at the bridge's cliff side 60 m along */ export const CORNER = [70.2, -85.2] as const, D = [.7501, .6613] as const;
/** a place on the straight piece: s metres from the corner, a across (+ towards the gorge) */
export const on = (s: number, a: number, up = 0): V3 => [CORNER[0] + D[0] * s - D[1] * a, Y + up, CORNER[1] + D[1] * s + D[0] * a];
export const TURN = Math.atan2(-D[1], D[0]) * 180 / Math.PI;
/** half its width; where it begins (z) and ends (s) */ export const HALF = 1.6, START = -96.7, LONG = 67.93;
/** the corner is cut along the line between its inner and its outer point: so much further along at one metre across */ export const CUT = .4515;
/** the electricians' balcony over the gorge, where the middle beam of the great truss is under it */ export const BAY = { s0: 33.9, s1: 40.9, out: 4.4 } as const;
/** its two mouths, in the middle of the way, `facing` out of the bridge */
export const HUM = { x: CORNER[0], y: Y, z: START + .1, facing: Math.PI } as const, RED = { x: on(LONG - .1, 0)[0], y: Y, z: on(LONG - .1, 0)[2], facing: Math.atan2(D[0], D[1]) } as const;

// What holds him up at East Cliff's platform, 29 m over the road. The platform is open to the track, as platforms are, and the track runs on over the city without a railing; the porters'
// landing beside it has a railing that a leap takes him over. Over each side stands an unseen edge (../../zone/city/edges.ts). Between the pillars and at the footbridge they are in ./bridge.ts.
import type { Solid } from '../../core/place';
import { edge, type Row } from '../../zone/city/edges';

/** the platform's floor, and its rims: west, east, at the track, and in the south */
const Y = 279.12, W = 190.42, E = 196.9, TRACK = 1.4, SOUTH = 18.6, HIGH = 8;
/** the porters' landing: its rims in the north and east; and the landing under it, whose southern rim lies in one line with the platform's */
const NORTH = 11.04, EAST = 200.72, UNDER = 276.3;
const along = (x0: number, x1: number, z: number, out: 0 | 180): Row => [(x0 + x1) / 2, Y, z, (x1 - x0) / 2 + .05, HIGH, out], across = (x: number, z0: number, z1: number, out: 90 | -90): Row => [x, Y, (z0 + z1) / 2, (z1 - z0) / 2 + .05, HIGH, out];
export const RIMS: readonly Row[] = [
  // (nothing across the track itself: in mission 2 he fights there while the train moves)
  along(W, E, TRACK, 180), across(W, TRACK, 5.3, -90), across(E, TRACK, 5.3, 90), across(W, 17.4, SOUTH, -90), [(W + EAST) / 2, UNDER, SOUTH, (EAST - W) / 2 + .05, HIGH + 3, 0],
  along(E, EAST, NORTH, 180), across(EAST, NORTH, 13.2, 90),
];
export const platformSolids = (): Solid[] => RIMS.map(edge);

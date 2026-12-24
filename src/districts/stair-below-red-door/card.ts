// D4, Red Door: the two public stairs under its terrace, one below the other, down to the lane before the Drowned Market. (The ten lines are in ../red-door.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import { FOOT, HEAD, LOWER, UPPER } from './plan';

const spot = (x: number, y: number, z: number, degrees: number): Mark => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 }), MIDDLE = LOWER.streets.at(-1)!;
export const card: Card = {
  id: 'stair-below-red-door', partOf: 'red-door', number: 4, name: 'Red Door',
  box: { min: { x: 114, y: FOOT.y - 2, z: 12 }, max: { x: 153, y: HEAD.y - .6, z: 47.5 } },
  // (up to the gate askew before the lane, and to the shutter beside it: behind both the ground is the Drowned Market's)
  floor: [[124.8, 46.9], [131.95, 40.5], [135, 44.4], [141, 39.5], [153, 28], [153, 12], [129, 12], [114, 28], [114, 38]],
  walk: [{ min: { x: 129.5, y: 122, z: 13.5 }, max: { x: 149, y: HEAD.y + 2, z: 35 } }, { min: { x: 115.5, y: FOOT.y - 1, z: 25.5 }, max: { x: 136.5, y: 131, z: 46.5 } }],
  // both stairs with their homes, which are drawn here
  covers: stair,
  // (a board beside the flight at 176: no picture showed it, and he ran into it)
  unpainted: [{ min: { x: 140.4, y: 176.3, z: 27.4 }, max: { x: 141, y: 176.9, z: 28 } }],
  ways: [{ at: { x: HEAD.x, y: HEAD.y, z: HEAD.z }, facing: HEAD.facing, wide: HEAD.wide, high: 2.6, to: 'red-door' }, { at: { x: FOOT.x, y: FOOT.y, z: FOOT.z }, facing: FOOT.facing, wide: FOOT.wide, high: 3.4, to: 'drowned-market' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(125.4, FOOT.y, 42.1, 130), middle: spot(120.8, MIDDLE, 36.8, 60), head: spot(136.3, UPPER.streets.at(-1)! + 2 * UPPER.storey, 23, 120),
    // (at the railing of the gallery at 158; behind the crates at 104, and at the back of the street where one crosses at 124)
    view: spot(133.3, 158, 24.2, -57), 'find 1': spot(125.9, 104, 44, -49), 'find 2': spot(120.6, 124, 34.4, 130) },
  open: true, stops: {},
};

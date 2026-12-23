// D16, the Hanging Village: the public stair up the cliff to it, from Kitchen Line's northern end: twelve storeys with homes on every landing, then the ledge and the back yards under the wooden houses, to
// the foot of the village's own stair. (The ten lines are in ../hanging-village, which also draws the yards.)
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import { CRATES } from './plan';
import { FOOT, LOW, TOP, YARDS } from './where';

const spot = (x: number, y: number, z: number, degrees: number): Mark => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 });
export const card: Card = {
  id: 'cliff-stair', partOf: 'hanging-village', number: 16, name: 'Hanging Village',
  box: { min: { x: -186.5, y: LOW - 2, z: -165 }, max: { x: -157, y: 330.4, z: -40 } },
  // (Kitchen Line's box lies over its lower storeys, and the village's over the yards)
  floor: [[-163.6, -50.6], [-157.6, -46], [-166.5, -40.2], [-186.5, -56], [-186.5, -165], [-163.2, -165], [-163.2, -56]],
  walk: [{ min: { x: -181.5, y: LOW - 1, z: -64 }, max: { x: -157, y: 331, z: -40.2 } }, { min: { x: -186.5, y: TOP - 1.4, z: -89 }, max: { x: -165.4, y: 331, z: -56 } }, { min: { x: -181.5, y: TOP - 1.4, z: -163.6 }, max: { x: -163.2, y: 331.6, z: -88 } }],
  // the stair with its homes, and the plain blocks on the ledge, which are drawn here
  covers: [...stair, ...CRATES.map(([x, y, z, l, h, w]) => ({ min: { x: x - l / 2 - .5, y: y - h / 2 - .1, z: z - w / 2 - .5 }, max: { x: x + l / 2 + .5, y: y + h / 2 + .1, z: z + w / 2 + .5 } }))],
  ways: [{ at: { x: FOOT.x, y: FOOT.y, z: FOOT.z }, facing: FOOT.facing, wide: FOOT.wide, high: 2.6, over: 3, to: 'kitchen-line' }, { at: { x: YARDS.x, y: YARDS.y, z: YARDS.z }, facing: YARDS.facing, wide: YARDS.wide, high: 2.4, to: 'hanging-village' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-178, TOP, -61, 180), foot: spot(-164.4, LOW + .5, -51.6, 221), head: spot(-164.5, TOP, -46, -90), ledge: spot(-178.4, TOP, -66, 180), yards: spot(-171.4, TOP + .06, -118, 180), 'yard stair': spot(-172.4, TOP + .06, -155.6, 180) },
  open: true, stops: {},
};

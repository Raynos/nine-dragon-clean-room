// D21, The New Tower: the sunken court beside the street to its front door. (The ten lines are in ../new-tower/card.ts.) What is true only here:
//   nine steps down, and everybody sits with his back to the street. The tower gave the quarter a screen, and benches to look at it from
//   next to    the bridge from the square, by a gap in its south railing (../new-tower/foot.ts reads `open` here)
import type { Card } from '../../zone/city/district';
import { Y } from '../new-tower/plan';
import { FOOT_Z, LOW, MID, STAIR, WALL, X, Z } from './plan';

const at = (x: number, y: number, z: number, degrees: number) => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 });
export const card: Card = {
  id: 'sunken-court', partOf: 'new-tower', number: 21, name: 'The New Tower',
  // (the bridge to the gate and the passage behind it as well: the New Tower has no ground of its own, and what goes on here goes on there)
  box: { min: { x: 45.5, y: LOW - 1, z: 133 }, max: { x: 92, y: Y + 9, z: Z[1] + WALL } },
  walk: [{ min: { x: X[0], y: LOW - .5, z: Z[0] - .4 }, max: { x: X[1], y: Y + 6, z: Z[1] } }], ways: [], joins: [{ at: { x: MID, y: Y, z: Z[0] - .6 }, to: 'new-tower' }], open: true,
  spots: { stair: at(MID, Y, STAIR.z - .3, 0), foot: at(MID, LOW, FOOT_Z + .7, 0), front: at(MID, LOW, 157.6, 180) },
};

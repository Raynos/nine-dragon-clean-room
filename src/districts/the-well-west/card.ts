// D7, The Well, its western half: the Long Line, a deck 109 m long from the toll yard to the cliff under Kitchen Line. What is cooked over there comes to The Well
// on a wire: baskets run from trestle to trestle over everybody's heads, and the empty ones go home on the other side. (The card of the district, its ten lines,
// is in ../the-well/card.ts. A folder of its own, so that a phone holds only the half he is in.)
import type { Card } from '../../zone/city/district';
import { AT } from '../the-well/where';
import { BEND, LINE, STAIR, along, mark } from './where';

const RAD = Math.PI / 180, [ex, , ez] = along(STAIR.m, 3.9);
export const card: Card = {
  open: true, id: 'the-well-west', partOf: 'the-well', number: 7, name: 'The Well',
  box: { min: { x: -158, y: 203, z: -38 }, max: { x: -49.4, y: 222, z: 8 } },
  // (the second half's two slabs, one in the other: seen they shimmer. Its body is drawn in shapes.ts)
  covers: [{ min: { x: -141, y: 206.3, z: -25 }, max: { x: -93, y: 211.1, z: 3.1 } }],
  walk: [{ min: { x: -99, y: 209.5, z: -5.2 }, max: { x: -48.8, y: 221, z: 4 } }, { min: { x: -157, y: 209.5, z: -35 }, max: { x: -94, y: 221, z: 4 } }],
  ways: [{ at: { x: AT.x + LINE[0][0] + 0.2, y: AT.y, z: AT.z + LINE[0][1] }, facing: 90 * RAD, wide: 8, high: 3.4, to: 'the-well' }, { at: { x: AT.x + ex, y: AT.y, z: AT.z + ez }, facing: mark(STAIR.m, 0, 90).facing, wide: 2 * STAIR.half, high: 3.4, over: 3, to: 'coffin-stair' }],
  spots: {
    /** where he gets up after he was beaten */ rise: mark(8, 0, 0), bend: mark(BEND - 3, 2.6, 60), view: mark(BEND + 3, -2.9, -90), camp: mark(BEND + 50, 0, 180), find: mark(BEND + 57.2, -2.7, -20),
  },
};

// D3, Kitchen Line: the north road's last piece, from the dam along the eastern cliff to the public stair at Station Road (W16). (The ten lines are in ../kitchen-line.) What is true only here:
//   here the soup is cold and costs nothing: whoever is hungry and has no money waits behind the dam
import type { Card } from '../../zone/city/district';
import { boxes, HALF, outline, round, spotOf, Y } from '../north-road/road';
import { GAP, M } from './where';

const spot = spotOf(M), walk = boxes(M, -HALF - .6, HALF + .6, Y - 4, Y + 11), end = M.on(M.LONG, 0).at, middle = M.on((GAP[0] + GAP[1]) / 2, -HALF).at;
export const card: Card = {
  id: 'north-road-east', partOf: 'kitchen-line', number: 3, name: 'Kitchen Line', open: true, stops: {}, box: round(walk, Y - 2, Y + 11), walk, floor: outline(M, HALF + .4),
  // the city's plates under the paving, and all that is painted on the road
  covers: boxes(M, -HALF - 2.4, HALF + 2.4, Y - 1.1, Y + .03, 0, M.LONG - 3), unpainted: boxes(M, -HALF - 1.2, HALF + 1.2, Y + .05, Y + 9),
  ways: [{ at: { x: end[0], y: Y, z: end[2] }, facing: Math.atan2(-1.3, 7.3), wide: 8.4, high: 4, over: 4, to: 'hum-stair' }, { at: { x: middle[0], y: Y, z: middle[2] }, facing: Math.PI / 2, wide: GAP[1] - GAP[0], high: 3, over: 4, to: 'dam-gardens' }], joins: [{ at: { x: 87.9, y: Y, z: -206 }, to: 'north-dam' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(20, 0, -90), view: spot(62, 3.1, 180), 'find 1': spot(12, -3.4, 180), 'find 2': spot(74, 3.3, 0) },
};

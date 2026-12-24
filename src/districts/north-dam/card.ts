// D3, Kitchen Line: the dam on the north road (W16). (The ten lines are in ../kitchen-line.) What is true only here:
//   on one side lies the whole city and on the other nothing at all. People come to look for their own window from outside, and find that somebody has left the light on
import type { Card } from '../../zone/city/district';
import { boxes, DAM, outline, round, spotOf, Y } from '../north-road/road';
import { GATE as MEADOW } from '../dam-meadow/where';
import { CAMP, HOUSE, M, MIDDLE, SEA, SOUP } from './where';

const spot = spotOf(M), walk = boxes(M, -DAM - .4, DAM + .4, Y - 4, Y + 11);
export const card: Card = {
  id: 'north-dam', partOf: 'kitchen-line', number: 3, name: 'Kitchen Line', open: true, stops: { stop: 'The Dam' }, box: round(walk, Y - 2, Y + 11), walk, floor: outline(M, DAM + .4),
  // all that is painted on the dam, but for what is painted on the valve house's roof and its back
  unpainted: [...boxes(M, -DAM - 1, DAM + 1, Y - .1, Y + 9, 0, SEA[0]), ...boxes(M, -DAM - 1, DAM + 1, Y - .1, Y + 9, SEA[1]), { min: { x: HOUSE.x[0] - 1, y: Y - .1, z: HOUSE.z[1] - .4 }, max: { x: HOUSE.x[1] + 1, y: Y + 9, z: -231.6 } }],
  ways: [{ at: { x: (MEADOW.from[0] + MEADOW.to[0]) / 2, y: Y, z: (MEADOW.from[1] + MEADOW.to[1]) / 2 }, facing: MEADOW.facing, wide: 3.6, high: 3, over: 4, to: 'dam-meadow' }], joins: [{ at: { x: -100.6, y: Y, z: -206.4 }, to: 'north-road' }, { at: { x: 87.9, y: Y, z: -206.4 }, to: 'north-road-east' }],
  spots: {
    stop: spot(MIDDLE - 8, -1, 180), /** where he gets up after he was beaten */ rise: spot(MIDDLE + 6, 2.6, -90), camp: spot(CAMP, 0, 90), noodles: spot(SOUP, -2.4, 0), 'noodles-keeper': spot(SOUP, -4.5, 180),
    city: spot(MIDDLE - 2, 4.1, 180), sea: spot(MIDDLE - 6, -4.1, 0), 'find 1': spot(20, -4.2, 180), 'find 2': spot(SEA[1] + 1.2, -3.9, 180), 'find 3': spot(195.6, 4, 0),
  },
};

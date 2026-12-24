// D3, Kitchen Line: the north road, from its last kitchens along the cliff to the dam and over it to Station Road (W16). (The ten lines are in ../kitchen-line.) What is true only here:
//   soup is carried over this road, 460 m, and is cheaper the further it has come: at the kitchens one pays for hot, on the dam for warm, and behind it for soup
import type { Card } from '../../zone/city/district';
import { boxes, HALF, outline, round, spotOf, Y } from './road';
import { CROSS, GAPS, M, SOUP } from './where';

const spot = spotOf(M), walk = boxes(M, -HALF - .6, HALF + .6, Y - 4, Y + 11), middle = (gap: readonly [number, number], across: number) => ({ x: M.on((gap[0] + gap[1]) / 2, across).at[0], y: Y, z: CROSS.z });
export const card: Card = {
  id: 'north-road', partOf: 'kitchen-line', number: 3, name: 'Kitchen Line', open: true, stops: {}, box: round(walk, Y - 2, Y + 11), walk, floor: outline(M, HALF + .4),
  // the city's plates under the paving, and all that is painted on the road
  covers: boxes(M, -HALF - 2.4, HALF + 2.4, Y - 1.1, Y + .03), unpainted: boxes(M, -HALF - 1.2, HALF + 1.2, Y + .05, Y + 9),
  ways: [
    { at: { x: -135.4, y: Y, z: -61.2 }, facing: 2.3 - Math.PI, wide: 9, high: 5, over: 4, to: 'kitchen-line' },
    // the stairs in the gorge, down to the coffin makers and up to the Hanging Village
    { at: middle(GAPS.gorge, HALF), facing: Math.PI / 2, wide: CROSS.wide, high: 3, over: 4, to: 'gorge-stairs' }, { at: middle(GAPS.rock, -HALF), facing: -Math.PI / 2, wide: CROSS.wide, high: 3, over: 4, to: 'gold-street' },
    // through the low wall to the lunch line's yard
    { at: { x: -105.3, y: Y, z: -101.6 }, facing: -Math.PI / 2, wide: 4, high: 3, over: 4, to: 'lunch-line' }, { at: { x: -112.2, y: Y, z: -133.5 }, facing: .4 - Math.PI / 2, wide: 3.8, high: 3, over: 4, to: 'lunch-line' },
  ],
  joins: [{ at: { x: -100.6, y: Y, z: -206 }, to: 'north-dam' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(22, 0, -90), noodles: spot(SOUP, -1.5, 0), 'noodles-keeper': spot(SOUP, -3.55, 180), view: spot(91, 3.1, 180), 'find 1': spot(52, -3.4, 180), 'find 2': spot(100, 3.3, 0), 'find 3': spot(146, -3.4, 180) },
};

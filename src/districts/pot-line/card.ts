// D11, The Foundry: the pot line, round the outside of the tower from the slag road to the slag heap.
//
//   Shape      a crooked yard between a round wall and the raised workshops, and a lane with cones of slag for trees.
//   Moving     a small train with two pots of red slag goes there and back, all evening; one may ride on its last car.
//   Light      the pots as they pass, baskets of coke, and the cracks of whatever has just been tipped out.
//   Landmark   the train; before one sees it, its red comes round the wall.
//   Runs it    a crew that takes its toll from whatever rolls.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { FOOT, LANE, round, SAND, Y } from './where';

/** shut until it was walked by keys from end to end */ export const STANDS = false;
const spot = ([x, z]: readonly [number, number], facing: number, up = 0): Mark => ({ at: { x, y: Y + .05 + up, z }, facing: facing * Math.PI / 180 });
export const card: Card = {
  ...(STANDS ? { open: true } : {}), id: 'pot-line', partOf: 'foundry', number: 11, name: 'The Foundry', /* (no stop of its own; the canteen is 40 m away) */ stops: {},
  box: { min: { x: -145.2, y: Y - 2, z: 78.6 }, max: { x: -79, y: Y + 13, z: 156 } },
  // (the yard's own floor: the raised workshops, the tower and the slag road lie in the same box)
  floor: [[-145.2, 78.6], [-96.2, 78.6], [-95.5, 86], [-93.4, 92], ...[-38, -26, -14, -2, 10, 22, 34, 46, 57].map((d) => round(d, 46)), ...[57, 46, 34, 22, 10, -2, -14, -26, -38, -52].map((d) => round(d, 34.9)), [-107.2, 89], [-107.2, 85.2], [-145.2, 85.2]],
  walk: [{ min: { x: -145.2, y: Y - 1, z: 78.6 }, max: { x: -95.6, y: Y + 6, z: 89 } }, { min: { x: -107, y: Y - 1, z: 88 }, max: { x: -85.5, y: Y + 6, z: 104 } }, { min: { x: -95, y: Y - 1, z: 103 }, max: { x: -80, y: Y + 6, z: 142 } }, { min: { x: -106, y: Y - 1, z: 141 }, max: { x: -86, y: Y + 6, z: 156 } }],
  ways: [{ at: { x: -145.4, y: Y, z: LANE[0]![1] }, facing: -Math.PI / 2, wide: 3, high: 3.4, to: 'slag-road' }, { at: { x: FOOT[0] + 1.6, y: Y, z: FOOT[1] - .5 }, facing: 107 * Math.PI / 180, wide: 2.2, high: 3.4, to: 'slag-road' }, { at: { x: -103.6, y: Y, z: 156 }, facing: 0, wide: 6, high: 3.4, to: 'slag-heap' }, { at: { x: -105.9, y: Y, z: 148.2 }, facing: -142 * Math.PI / 180, wide: 2.4, high: 3.6, to: 'scrap-yard' }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(FOOT, -20), view: spot(round(-41, 43.6), -20), 'find 1': spot(round(SAND.deg, SAND.r), SAND.deg + 180, SAND.top), 'find 2': spot(round(-29.3, 35.8), 119), 'find 3': spot([-132, 84], 180),
  },
};

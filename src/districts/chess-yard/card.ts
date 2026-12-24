// D10, Riverside: the chess yard, between the carousel and the painters. (The ten lines of the district are in ../riverside. A folder of its own, so that a phone holds only the part he is in.)
// What is true only here: a game of elephant chess as large as a house. The board lies in the ground, the pieces are lanterns over it, and one may walk about under the game while it is played.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { LOOP, STANDS, Y, point } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 }), HOME = point(1, 0);
export const card: Card = {
  ...(STANDS ? { open: true as const } : {}), id: 'chess-yard', partOf: 'riverside', number: 10, name: 'Riverside', stops: {},
  box: { min: { x: 50.8, y: Y - 1.5, z: -50.2 }, max: { x: 96, y: 74.9, z: -.6 } },
  // (the carousel yard and its last house lie in the north-west, the painters in the south)
  floor: [[55.2, -50.2], [75.4, -50.2], [75.4, -28], [67.2, -26], [67.2, -19.6], [81, -19.6], [96, -19.6], [96, -.6], [73, -.6], [73, -10.8], [50.8, -10.8], [50.8, -25.6], [59.2, -25.6], [59.2, -36.6], [61.2, -44.2], [55.2, -44.2]],
  joins: [{ at: { x: 87, y: Y, z: -.6 }, to: 'painters-yard' }, ...(LOOP ? [{ at: { x: 55.2, y: Y, z: -46.3 }, to: 'carousel-yard' }] : [])],
  spots: { /** where he gets up after he was beaten */ rise: spot(86.6, -2.6, 200), horse: spot(HOME[0], HOME[1], 180), tables: spot(60.6, -16.6, -90), camp: spot(68.4, -41.4, 90), 'find 1': spot(94.6, -16, -90), 'find 2': spot(56.6, -49, 45), 'find 3': spot(52.2, -19.8, 90) },
};

// D3, Kitchen Line: the gardens behind the dam, on the rock between the north road and the houses. (The ten lines are in ../kitchen-line.) What is true only here:
//   nobody wants anything from him. The cooks' parents have their beds here, and whoever sits down at the cards is asked only whether he can count
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { EAST, GATE, HOUSES, NORTH, RIM, SOUTH, VIEW, Y } from './where';

const spot = (x: number, z: number, turn: number): Mark => ({ at: { x, y: Y + .05, z }, facing: turn * Math.PI / 180 }), box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  id: 'dam-gardens', partOf: 'kitchen-line', number: 3, name: 'Kitchen Line', open: true, stops: {},
  box: box(84.6, 124.6, 248, 262, NORTH - .4, SOUTH), walk: [box(91.4, HOUSES + .4, 249, 262, -226, SOUTH), box(84.6, 121.5, 249, 262, NORTH - .4, -212)],
  floor: [...RIM, [EAST + 1, NORTH - .3], [EAST + 1, -225.6], [HOUSES + .4, -225.6], [HOUSES + .4, SOUTH]],
  // what the city's painters set before the houses: boxes and boards at the foot of the walls
  unpainted: [box(91.8, 108.4, 249.8, 252.4, -227, SOUTH + 1), /* and the thick red beams of the outside stair in the east, which lay across the view of whoever comes down by it (thin ones instead: grown.ts) */ ...[[121.2, 121.4], [122.3, 122.6], [123.55, 123.8]].map(([a, b]) => box(a!, b!, 251, 256.3, -236.75, -236.05))],
  ways: [{ at: { x: GATE.x, y: Y, z: (GATE.z[0] + GATE.z[1]) / 2 }, facing: -Math.PI / 2, wide: GATE.z[1] - GATE.z[0], high: 3, over: 4, to: 'north-road-east' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(98.8, -187, 180), dam: spot(VIEW[0] - 1.1, VIEW[1] + 2, -95), water: spot(100.4, -247.3, 180), /** for its sounds */ cards: spot(104.2, -242.7, 180), hens: spot(111.1, -240.4, 90), 'find 1': spot(91.6, -248.2 + .9, 180), 'find 2': spot(119.4, -239.4, 0), 'find 3': spot(107.4, -219.6, 0) },
};

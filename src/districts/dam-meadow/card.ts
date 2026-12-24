// D3, Kitchen Line: the meadow behind the dam's western end, over the water. (The ten lines are in ../kitchen-line.) What is true only here:
//   a boat lies in the grass and has been ready for eleven years. The water is sixty metres further down, and nobody has ever asked how he means to get it there
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { BENCH, BOAT, EAST, GATE, NORTH, SOUTH, WEST, Y } from './where';

const spot = (x: number, z: number, turn: number): Mark => ({ at: { x, y: Y + .05, z }, facing: turn * Math.PI / 180 }), box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  id: 'dam-meadow', partOf: 'kitchen-line', number: 3, name: 'Kitchen Line', open: true, stops: {},
  box: box(-140.6, -98.2, 248, 262, NORTH - .4, SOUTH), walk: [box(-125, -108.2, 249, 262, -212.6, SOUTH), box(-125.4, -98.2, 249, 262, -237.4, -212.6), box(-140.6, -101, 249, 262, NORTH - .4, -237.4)],
  floor: [...EAST, ...[...WEST].reverse()],
  ways: [{ at: { x: (GATE.from[0] + GATE.to[0]) / 2, y: Y, z: (GATE.from[1] + GATE.to[1]) / 2 }, facing: GATE.facing, wide: 3.6, high: 3, over: 4, to: 'north-dam' }],
  spots: { /** where he gets up after he was beaten */ rise: spot(-109.8, -214.4, 160), lights: spot(BENCH[0] + 1.2, BENCH[1] + 1.4, 92), /** for its sounds */ boat: spot(BOAT[0] - 1.5, BOAT[1] + 2.2, 150), washing: spot(-118.4, -229.4, 0), 'find 1': spot(-131.4, -245.4, 200), 'find 2': spot(-117.6, -206, 10) },
};

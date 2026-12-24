// D16, the Hanging Village: the Golden Carp, the gilded restaurant that hangs beside it on four cables, and a dungeon. One comes in by the gangway from the village's topmost gallery. (The ten lines of
// the district are in ../hanging-village.) What is true only here: the house itself swings when a cable is let go, and whoever stands in it staggers.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { BACK, city, DOWN, EAST, FRONT, KITCHEN, NET, NORTH, ROOF, TERRACE, UP, WALK, X } from './where';

const spot = (x: number, y: number, z: number, turn: number): Mark => ({ at: city(x, y + .05, z), facing: turn * Math.PI / 180 }), N = 180, S = 0, E = 90, W = -90;
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: city(x0, y0, z0), max: city(x1, y1, z1) }), { gap } = WALK;
export const card: Card = {
  id: 'golden-carp', partOf: 'hanging-village', number: 16, name: 'Hanging Village', open: true, stops: { stop: 'Golden Carp' },
  box: box(gap.x, NET.x1 + .4, -9.9, 20, gap.z0 - .1, TERRACE.z1 + .4),
  // (only the house, the terrace and the gangway: the village's gallery beside it is the village's)
  floor: ([[gap.x, gap.z0], [WALK.x1, gap.z0], [WALK.x1, NORTH], [EAST, NORTH], [EAST, TERRACE.z1], [WALK.x0, TERRACE.z1], [WALK.x0, gap.z1], [gap.x, gap.z1]] as const).map(([x, z]) => { const p = city(x, 0, z); return [p.x, p.z] as const; }),
  joins: [{ at: city(gap.x + .4, WALK.foot, (gap.z0 + gap.z1) / 2), to: 'hanging-village' }],
  // out of the counting room's window into the net
  leaps: [box(X - 1, NET.x1 + 1, UP - 1, UP + 4, NET.z0 - 1, NET.z1 + 2)],
  spots: {
    stop: spot(-16, 0, 17.6, E), /** where he gets up after he was beaten */ rise: spot(-13, 0, 14.6, E), gate: spot(0, 0, 16.6, N), hall: spot(0, 0, 10.4, N), aisle: spot(-7.2, 0, -18, N),
    kwok: spot(1.8, 0, -24.4, S), 'kwok-in': spot(6.8, 0, -17.4, N), kitchen: spot(1.9, 0, -17.4, N), store: spot(3, DOWN, -19.4, N), cellar: spot(-7, DOWN, -18.4, N), lodging: spot(0, DOWN, -6.4, N), hoist: spot(1.6, DOWN, 3.6, S), east: spot(12.6, DOWN, 6.6, S),
    gaming: spot(-9.4, UP, 10.6, N), private: spot(-6.6, UP, -14.6, S), counting: spot(6, UP, -20, W), window: spot(X - 1.4, UP, (NET.z0 + NET.z1) / 2, E), balcony: spot(9, UP, NORTH + 1.4, N), deck: spot(-3.4, ROOF, BACK + 3, S), view: spot(10.4, ROOF, 3, E), river: spot(10.4, 0, FRONT + 5.4, E),
    'find 1': spot(-10.2, UP, -27.9, W), 'find 2': spot(1.2, DOWN, -20, W), 'find 3': spot(0, ROOF, -14.6, S), 'find 4': spot(9.6, DOWN, 10.8, S), pass: spot((KITCHEN.boards[0] + KITCHEN.boards[1]) / 2 + 1.7, 0, -20, W),
  },
};

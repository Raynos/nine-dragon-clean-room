// D19, The Four Towers: their roofs, 125 m over the road. (The ten lines of the district are in ../four-towers. A folder of its own, so that a phone holds only the part he is in.) What is true
// only here: whoever carries the water for the rich below lives over their heads, under four red wind mills, and sees the whole city from his door.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { LANE, ROCK } from '../four-towers/plan';
import { FILM, HOIST, HUTS, LOFTS, MARKET, NEST, on, type Deck } from './plan';

/** `facing`: degrees, the way the deck lies */
const spot = (d: Deck, x: number, z: number, facing: number): Mark => { const [X, Y, Z] = on(d, x, z, .05); return { at: { x: X, y: Y, z: Z }, facing: (facing + d.turn) * Math.PI / 180 }; };
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
/** where he takes it below (hoist.ts) */ const LANE_END = { x: HOIST.lane, y: ROCK, z: LANE.z0 + .75 };
export const card: Card = {
  id: 'mill-roofs', partOf: 'four-towers', number: 19, name: 'The Four Towers', open: true, stops: { stop: 'The Mill Roofs' },
  box: box(134.6, 165, 438, 482, -234, -143.4), walk: [box(142, 164.4, 452, 470, -163, -144), box(146, 163.8, 439, 468, -199, -162), box(134.8, 150.2, 439.4, 449, -199.2, -170), box(139, 162, 450.5, 464, -233.6, -197)],
  // what the city puts on these roofs: railings, tanks, planters, wires, and the braces between the mills' legs at the height of a man's head. (Their plinths and legs are longer than these boxes, and stay)
  gone: [box(141, 165.5, 453.55, 454.66, -164, -143), box(141, 165.5, 454.68, 457.4, -164, -143), box(141, 165.5, 453.5, 460, -164, -158), box(141, 165.5, 453.5, 460, -149, -143), box(158.2, 165.5, 453.5, 460, -164, -143),
    box(150.6, 163.8, 457.55, 458.66, -198.8, -169.6), box(150.6, 163.8, 458.68, 460.45, -198.8, -169.6), box(150.6, 163.8, 457.5, 461, -198.8, -190.1), box(150.6, 163.8, 457.5, 461, -178.5, -169.6),
    box(139.4, 162, 453.55, 457.6, -233.6, -210.8), box(134.6, 147.7, 440.62, 446, -199, -170), /* and in the gap between the slabs, where the iron stair hangs */ box(147, 152.4, 440.9, 457.5, -199, -170)],
  // (no gate leads here: the hoist does, from the servants' lane)
  ways: [], joins: [{ at: LANE_END, to: 'four-towers' }], rides: [[LANE_END, { x: HOIST.x, y: MARKET.y + .06, z: HOIST.z }]],
  spots: {
    stop: spot(MARKET, -6.6, 6.4, -140), /** where the hoist sets him down, and where he gets up after he was beaten */ hoist: { at: { x: HOIST.x, y: MARKET.y + .06, z: HOIST.z }, facing: Math.PI }, rise: spot(MARKET, -7, 6, 180),
    noodles: spot(HUTS, 1.5, 8.6, 90), 'noodles-keeper': spot(HUTS, 3.1, 8.6, -90), tea: spot(HUTS, 1.5, -9.4, 90), 'tea-keeper': spot(HUTS, 3.1, -9.4, -90), smith: spot(HUTS, -1.5, 7.35, -90), 'smith-keeper': spot(HUTS, -3.1, 7.35, 90),
    camp: spot(LOFTS, .4, .6, 0), board: spot(MARKET, -8.6, -7.4, 135), gorge: spot(NEST, -2.7, .6, -90), city: spot(FILM, -8.4, -5.6, -90), 'find 1': spot(LOFTS, -4.7, -12.2, 45), 'find 2': spot(NEST, 2.6, -2.6, -45), 'find 3': spot(FILM, 8.3, -8.2, -45),
  },
};

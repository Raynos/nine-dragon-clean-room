// D11, The Foundry: the way in from the arches. The last 46 m of the porters' stair, and at its foot a lane between the arcades and the low houses to the yard under the freight deck. (The ten lines
// of the district are in ../foundry.) What is true only here: everything that is carried down is scrap, and everything that is carried up again is new.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import stair from './covers.json';
import { EAST, GATE, LEVELS, NORTH, on, SOUTH, TO, westAt, WIDENS, Y, type Level } from './where';

const RAD = Math.PI / 180, spot = (x: number, z: number, turn: number): Mark => ({ at: { x, y: Y + .05, z }, facing: turn * RAD }), up = (l: Level, a: number, b: number, turn: number): Mark => { const [x, z] = on(a, b); return { at: { x, y: LEVELS[l] + .05, z }, facing: turn * RAD }; };
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  id: 'foundry-stair', partOf: 'foundry', number: 11, name: 'The Foundry', open: true, stops: { stop: 'Foundry Stair' },
  box: box(-212, GATE.x, 63, 107.4, 175, SOUTH + .6), walk: [box(-212.5, -188.8, 63, 109.8, 177.6, 194.6), box(-193, EAST + .8, 63, 74, NORTH - .3, SOUTH + .2), box(-193, GATE.x + .4, 63, 74, WIDENS - .6, SOUTH + .2)],
  covers: stair,
  // over this stair the porters' flights go on up to 173 m, and from ten of its landings a roofed passage leads to the homes: its roof reached 0.4 m out over the next flight, 1.7 m above the third step
  shortened: Array.from({ length: 11 }, (_, i) => 112.5 + 6.364 * i).map((y) => ({ in: box(-214, -211.5, y - .3, y + .3, 226.4, 226.6), by: .42 })),
  ways: [{ at: { x: -199.9, y: 109.6, z: 190.4 }, facing: TO.east * RAD, wide: 2.8, high: 2.6, over: 2, to: 'the-arches' }, { at: { x: GATE.x, y: Y, z: (GATE.z0 + GATE.z1) / 2 }, facing: 90 * RAD, wide: 3.8, high: 2.6, over: 3, to: 'yard-stair' }],
  spots: {
    /* (past the wall's great pillar, which took a third of what he saw as he arrived) */ stop: spot(-186.4, 201.6, 0), /** where he gets up after he was beaten */ rise: spot(-187, 187, 0), camp: spot(-179.6, 214.6, -90), valley: up(0, 13, -2.6, TO.east), 'find 1': spot(-171, 207.4, 135), 'find 2': up(1, 9.6, 6.2, TO.north), 'find 3': spot(-183.4, 181.6, 45), fires: up(1, 13, 3, TO.east),
    noodles: spot(westAt(200) + 3, 200, -90), 'noodles-keeper': spot(westAt(200) + .7, 200, 90),
  },
};

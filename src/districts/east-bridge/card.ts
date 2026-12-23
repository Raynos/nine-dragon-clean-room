// D19, The Four Towers: the high bridge from Tower Road over the gorge to the White Wards. The clinic's half is tiled white, the road's half is stone; in the middle, under one roof,
// those sit who come from the one and those who come from the other. (The ten lines are in ../four-towers.)
import type { Mark } from '../../../pages/one/types';
import type { Box, Card } from '../../zone/city/district';
import { BAYS, DECK, END, HALF, HEDGE, on, ROAD, TURN } from './plan';

const RAD = Math.PI / 180, spot = (s: number, a: number, turn: number): Mark => { const [x, y, z] = on(s, a, .05); return { at: { x, y, z }, facing: (TURN + turn) * RAD }; };
const EAST = 90, WEST = -90;
/** round a piece of it, from s to s, so far out on both sides */
const round = (s0: number, s1: number, a: number, y0: number, y1: number): Box => { const all = [on(s0, -a), on(s0, a), on(s1, -a), on(s1, a)], xs = all.map((p) => p[0]), zs = all.map((p) => p[2]); return { min: { x: Math.min(...xs), y: y0, z: Math.min(...zs) }, max: { x: Math.max(...xs), y: y1, z: Math.max(...zs) } }; };
/** it lies aslant: nine short boxes and not one long one, or he could be beside it */
const N = 9, walk = Array.from({ length: N }, (_, i) => round((HEDGE - .2) * i / N, (HEDGE - .2) * (i + 1) / N, BAYS[0].out, DECK - 1.6, DECK + 7));
const [x0, , z0] = on(0, 0), [x1, , z1] = on(HEDGE - .9, 0);
export const card: Card = {
  id: 'east-bridge', partOf: 'four-towers', number: 19, name: 'The Four Towers',
  box: { min: { x: 29.4, y: DECK - 3, z: -163 }, max: { x: 130.4, y: DECK + 8, z: -138.4 } }, walk,
  floor: [on(-.3, -5.1), on(HEDGE, -5.1), on(HEDGE, 5.1), on(-.3, 5.1)].map(([x, , z]) => [x, z] as const),
  ways: [{ at: { x: x0 + 3.6, y: DECK, z: z0 - .47 }, facing: (TURN - 90) * RAD, wide: 2 * HALF, high: 3.4, over: 5, to: 'white-wards' }, { at: { x: x1, y: ROAD, z: z1 }, facing: (TURN + 90) * RAD, wide: 2.8, high: 3, over: 6, to: 'four-towers' }],
  // the city's plain bridge; of its eastern half nothing is left, there the deck ends 3.5 m earlier, for the steps
  covers: [{ min: { x: 28.8, y: 324.9, z: -155.3 }, max: { x: 91.6, y: 337, z: -140.6 } }, { min: { x: 90.4, y: 324.9, z: -160.6 }, max: { x: 130.6, y: 337, z: -148.6 } }],
  gone: [{ min: { x: 90.4, y: 324.9, z: -160.6 }, max: { x: 130.6, y: 331.2, z: -148.6 } }],
  spots: { /** where he gets up after he was beaten, the middle, and both ends */ rise: spot(70, 0, WEST), middle: spot(61.7, 0, WEST), west: spot(6, 0, EAST), east: spot(END - 4, 0, WEST) },
  open: true, stops: {},
};

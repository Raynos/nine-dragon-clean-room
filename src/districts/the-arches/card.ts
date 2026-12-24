// D2, West Market: the Arches, a square on a roof 110 m up, and the public stair from Rope Street down to it. (The ten lines of the district are in ../west-market. A folder of its own, so
// that a phone holds only the part he is in.) What is true only here: whatever the porters throw away is sorted on this roof, and the copper of half the city goes through one scale.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { on as way } from '../rope-street/where';
import stair from './covers.json';
import { BACK, COUNTER, END, LEVELS, on, rimAt, TO, Y, type Level } from './where';

const RAD = Math.PI / 180, spot = (x: number, z: number, turn: number): Mark => ({ at: { x, y: Y + .05, z }, facing: turn * RAD }), up = (l: Level, a: number, b: number, turn: number): Mark => { const [x, z] = on(a, b); return { at: { x, y: LEVELS[l] + .05, z }, facing: turn * RAD }; };
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } }), [hx, hz] = way(-1.4, 4.7);
export const card: Card = {
  id: 'the-arches', partOf: 'west-market', number: 2, name: 'West Market', open: true, stops: { stop: 'The Arches' },
  box: box(-216, -187.2, 107.5, 177.9, 175, END + .6), walk: [box(-212.5, -188.8, 109, 179.6, 177.6, 194.6), box(BACK - .6, -187.6, 109, 118, 192, END + .3)],
  covers: stair, unpainted: [box(-206.5, -187.8, 110.05, 115.8, 194.6, 223)],
  ways: [{ at: { x: hx, y: 179.9, z: hz }, facing: 90 * RAD, wide: 2.7, high: 2.6, to: 'rope-street' }, /* the stair goes on down to the Foundry */ { at: { x: -198.9, y: Y, z: 190.4 }, facing: TO.west * RAD, wide: 2.8, high: 2.6, over: 2, to: 'foundry-stair' }],
  spots: {
    stop: spot(-196.4, 198, 0), /** where he gets up after he was beaten */ rise: spot(-194, 184.6, 0), noodles: spot(COUNTER[0] + 1.5, COUNTER[1], -90), 'noodles-keeper': spot(COUNTER[0] - .75, COUNTER[1], 90),
    camp: spot(-197.4, 213.6, 180), gorge: spot(rimAt(211.2) - .75, 211.4, 90), yard: spot(-196.2, END - .8, 0), 'find 1': spot(-204.3, 221.4, -90), 'find 2': up(1, 5.7, 6.3, TO.north), 'find 3': up(2, 9.3, 5.9, TO.east),
  },
};

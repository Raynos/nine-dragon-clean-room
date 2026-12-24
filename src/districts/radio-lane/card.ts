// D1, Dragon Gate Square: the lane of the radio repairers, south-east of it, with the terrace towards the New Tower. (The ten lines of the district are in ../dragon-gate. A folder of its own,
// so that a phone holds only the part he is in.) What is true only here: every shop has a set playing, each another station, and in the yard they agree on one.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { CROSS, SEA, Y, YARD, rim } from './plan';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  open: true, id: 'radio-lane', partOf: 'dragon-gate', number: 1, name: 'Dragon Gate Square', stops: {},
  box: box(10.5, 46, 248, 270, 156.2, SEA + .7), walk: [box(17.2, 46, 247, 262, 156.2, SEA + .3), box(8.5, 17.2, 247, 262, CROSS[0], CROSS[1]), box(8.5, 17.2, 247, 262, 246.3, SEA + .3)],
  // the row between lane and terrace is drawn anew, and so is what hangs on the backs of the shut stalls
  covers: [box(25.4, 36.6, 249.9, 272, 170.2, 247.6), box(17.25, 18.4, 249.9, 263, 163, 247)],
  // the two houses in the cross street with the stalls before them, and the one where the yard is
  gone: [box(7.9, 17.4, 249.9, 269, 160.7, 170.1), box(26.3, 35.7, 249.9, 263, 160.7, 170.1), box(26.3, 35.7, 249.9, 266, 199.1, 208.5)], unpainted: [box(6.2, 17.6, 249.9, 270, 160.5, 170.3), box(25.4, 36.6, 249.9, 264, 163.1, 170.3), box(25.4, 36.6, 249.9, 267, 198.9, 208.7)],
  // (with the corner of the tower's forecourt that he crosses from the square, or its name stood there for four metres)
  floor: [[10.5, 156.2], [33.4, 156.2], [33.4, 147], [39.5, 147], [39.5, 156.2], [46, 156.2], [46, SEA + .7], [8.5, SEA + .7], [8.5, 156.2]],
  ways: [{ at: { x: 35.2, y: Y, z: 156.4 }, facing: Math.PI, wide: 4, high: 4.2, to: 'dragon-gate' }],
  joins: [{ at: { x: 8.6, y: Y, z: (CROSS[0] + CROSS[1]) / 2 }, to: 'shutter-street' }, { at: { x: 9, y: Y, z: 247.8 }, to: 'shutter-street' }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(37.4, 166.6, 0), noodles: spot(37.2, 183.1, -90), 'noodles-keeper': spot(34.6, 183.1, 90), yard: spot(31, (YARD[0] + YARD[1]) / 2, 90),
    camp: spot(39.4, 217, 180), tower: spot(rim(186) - .75, 186, 90), sea: spot(38, SEA - .8, 0), 'find 1': spot(26.9, 206, 90), 'find 2': spot(18.2, 240.8, -90), 'find 3': spot(36, 247.9, 180),
  },
};

// D17, Sparrow Town: its bird market, on the long roof over the first street, and the public stair from there up to it. (The ten lines of the district are in ../sparrow-town. A folder of its own,
// so that a phone holds only the part he is in.) What is true only here: the lamps are birdcages, and one hears a street before one sees it.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { LEDGE, over, rim, TEA, Y } from './where';

const spot = (x: number, z: number, facing: number, y = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  id: 'bird-market', partOf: 'sparrow-town', number: 17, name: 'Sparrow Town', open: true, stops: { stop: 'Bird Market' },
  box: box(186.5, 206.5, 107.2, 137, 169, 249), walk: [box(188, 205.4, 122.5, 137, 184, 248.4), /* the public stair, from Sparrow Town's upper landing to its first one up here */ box(187, 204.6, 107, 128, 169.4, 184.6), box(195.3, 204.6, 103.6, 108, 176, 184.6)],
  // up the stair to the ring road, and down to Sparrow Town's own street
  ways: [{ at: { x: 196.9, y: 124, z: 181.2 }, facing: Math.PI / 2, wide: 2.9, high: 3.4, to: 'east-stairs' }, { at: { x: 195.4, y: 104, z: 182 }, facing: -Math.PI / 2, wide: 2.9, high: 3.4, to: 'sparrow-town-steps' }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(192.6, 187, 0), stop: spot(192.4, 191.4, 0), tea: spot(TEA[0] - 1.5, TEA[1], 90), 'tea-keeper': spot(TEA[0] + .75, TEA[1], -90),
    contest: spot(192.2, 212.2, 90), camp: spot(195.6, 242.6, 180), gorge: spot(rim(222.2) + .9, 222.2, -90), south: spot(196.4, 246.6, 0), ledge: spot(over(192) + 1, 191.6, -90, LEDGE.y),
    'find 1': spot(201.6, 203.6, 90), 'find 2': spot(201.6, 246, 90), 'find 3': spot(over(243) + 1.6, 244.6, 0, LEDGE.y),
  },
};

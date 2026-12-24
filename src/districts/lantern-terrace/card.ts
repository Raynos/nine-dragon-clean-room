// D1, Dragon Gate Square: the terrace over the gorge, south-west of it, with the tailors' lane and the hall on pillars. (The ten lines of the district are in ../dragon-gate. A folder of its
// own, so that a phone holds only the part he is in.) What is true only here: from its rail one sees the gorge down and up at once, and the old men bring their birds out for the evening sun.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { GAP, SILL, STANDS as HOIST } from '../lantern-hoist/where';
import { HALL } from './hall';
import { CROSS, SEA, TEA, Y, rim } from './plan';

const spot = (x: number, z: number, facing: number, y = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  open: true, id: 'lantern-terrace', partOf: 'dragon-gate', number: 1, name: 'Dragon Gate Square', stops: { stop: 'Lantern Terrace' },
  box: box(-46, -8.5, 248, 270, 152.6, SEA + .7), walk: [box(-46, -15, 247, 262, 152.6, SEA + .3), box(-15, -8.5, 247, 262, CROSS[0], CROSS[1]), box(-15, -8.5, 247, 262, 246.3, SEA + .3)],
  // the row between terrace and lane is drawn anew, and so is what hangs on the backs of the shut stalls
  covers: [/* and the house on the hall */ box(-31, -21, 255.7, 266.5, 158, 168), box(-34.6, -23.4, 249.9, 272, 170.2, 247.6), box(-16.4, -15.25, 249.9, 263, 151, 247)],
  // the house in the cross street, with its stall on the other side, and the last of the row, where a small square opens over the sea
  gone: [box(-15.4, -5.9, 249.9, 260.2, 160.7, 170.1), box(-33.7, -24.3, 249.9, 257.2, 237.5, 246.9)], unpainted: [box(-34.6, -23.4, 249.9, 258.5, 237.3, 247.2), box(-15.6, -4.2, 249.9, 262, 160.5, 170.3), box(-32.4, -19.6, 250.02, 254.9, 156.6, 169.4)],
  ways: [{ at: { x: -32.3, y: Y, z: 152.4 }, facing: Math.PI, wide: 3.4, high: 3.2, to: 'dragon-gate' }],
  joins: [{ at: { x: -6.6, y: Y, z: (CROSS[0] + CROSS[1]) / 2 }, to: 'shutter-street' }, { at: { x: -7, y: Y, z: 247.8 }, to: 'shutter-street' }, ...(HOIST ? [{ at: { x: SILL.x1 - .2, y: Y, z: (GAP[0] + GAP[1]) / 2 }, to: 'lantern-hoist' }] : [])],
  spots: {
    stop: spot(-37, 171.6, 160), /** where he gets up after he was beaten */ rise: spot(-34.4, 157.6, 0), tea: spot(TEA[0] + 1.5, TEA[1], -90), 'tea-keeper': spot(TEA[0] - .75, TEA[1], 90),
    camp: spot(-19.9, 224, 180), gorge: spot(rim(204) + .75, 204, -90), sea: spot(-38, SEA - .8, 0), 'find 1': spot(-24, 181.4, -90), 'find 2': spot(-16.1, 237.4, 90), 'find 3': spot(-32.9, 244.6, -90), hall: spot(HALL.x + 5.2, HALL.z, -90),
  },
};

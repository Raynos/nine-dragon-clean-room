// D8, Coffin Row: the street of the stone cutters, 36 m under the row, where the gorge's floor is nearer than its rim. (The ten lines of the district are in ../coffin-row. A folder of its own, so
// that a phone holds only the part he is in.) Only here: a name costs by the stroke, and whoever can't pay for all of it takes the family name alone.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { CHISELS, NOODLES } from './plan';
import { BRIDGE, HEAD, LEDGE, NORTH, OUT, PIER, SOUTH, Y, rim } from './where';

const spot = (x: number, z: number, facing: number, y = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
/** the stair in the rock, from this street up to the row's lower road */ const SHAFT = box(-102, -98.4, 112.4, 149.2, -124.2, -115.6);
/** the passages that lead out of it on the way, to roads nobody has dressed */
const shut = (y: number) => ({ at: { x: -98.3, y, z: -122.8 }, facing: Math.PI / 2, wide: 1.4, high: 2.4, to: 'coffin-between' });
const PASSAGES = [box(-99, -86, 112.9, 116.2, -124, -121.6), box(-99.2, -86, 112.9, 116.2, -159.8, -148.6)] as const;
export const card: Card = {
  id: 'coffin-river', partOf: 'coffin-row', number: 8, name: 'Coffin Row', open: true, stops: { stop: 'Stone Cutters’ Street' },
  box: box(-102, OUT + 1, 112.4, 149.2, -166.6, -76.6), walk: [SHAFT, ...PASSAGES, box(-88.6, -77.6, 111.6, 122.4, -166.6, -76.6), box(-88.6, OUT + .5, 111.6, 122.4, NORTH.z0 - .5, SOUTH.z1 + .5), box(-86, HEAD.x1 + .5, 111.6, 122.4, HEAD.z0 - .5, HEAD.z1 + .5)],
  // the plank road's small homes, its railing and lamps; its plates stay under the paving
  gone: [box(-91, -77.6, 113.4, 122.3, -166.8, PIER.z0 - .1), box(-91, -77.6, 113.4, 122.3, PIER.z1 + .1, -76)],
  unpainted: [/* the bands on the shaft's outer wall stick out over the flights: whoever went down close to the wall stood on one and got no lower */ box(-101.6, -101.3, 112.4, 157, -120.2, -119.6), box(-91, -77.6, 113, 122.3, -166.8, -76), box(-86.4, HEAD.x1 + .3, 113.5, 118, HEAD.z0 - .3, HEAD.z1 + .3)],
  ways: [
    { at: { x: -100.9, y: 150, z: -121.9 }, facing: Math.PI, wide: 1.7, high: 2.3, over: 0, to: 'coffin-row' }, { at: { x: BRIDGE.x, y: Y, z: BRIDGE.z }, facing: BRIDGE.facing * Math.PI / 180, wide: 5.2, high: 3.2, over: 4, to: 'river-bridge' },
    ...[123.55, 132, 140].map(shut), { at: { x: -100.85, y: 113.46, z: -121.9 }, facing: 0, wide: 1.4, high: 2.3, to: 'coffin-foot' },
    // the other stair, at the northern end: up to the row's north and down to the gorge
    { at: { x: -99.5, y: 113.46, z: -157.7 }, facing: 0, wide: 1.4, high: 2.3, to: 'coffin-north' }, { at: { x: -100.85, y: 113.46, z: -157.7 }, facing: 0, wide: 1.4, high: 2.3, to: 'coffin-foot' },
  ],
  spots: {
    stop: spot(-81.1, -145, 0), /** where he gets up after he was beaten */ rise: spot(-81.3, -124.9, 0), noodles: spot(NOODLES[0], NOODLES[1] + 1.5, 180), 'noodles-keeper': spot(NOODLES[0], NOODLES[1] - .4, 0), smith: spot(CHISELS[0] + 1.5, CHISELS[1], -90), 'smith-keeper': spot(CHISELS[0] - .55, CHISELS[1], 90),
    camp: spot(-83.25, -88.8, 180), gallery: spot(OUT - .9, -130.6 + 2, 90), bridge: spot(HEAD.x1 - 1.6, BRIDGE.z, 82), ledge: spot(LEDGE.x, LEDGE.z0 + .9, 180, LEDGE.y), end: spot(-84.45, -78.2, 0),
    'find 1': spot(-84.25, -160.2, -90), 'find 2': spot(-79.5, -132.6, 0), 'find 3': spot(LEDGE.x + 1.5, LEDGE.z1 - .6, 0, LEDGE.y), mouth: spot(-82.65, -122.8, 90), square: spot(-79, -127, 0), north: spot(rim(-150) - 3.3, -161, 180),
  },
};

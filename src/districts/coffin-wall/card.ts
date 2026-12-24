// D8, Coffin Row: the street of the coffin makers, 48 m above the upper plank road. (The ten lines of the district are in ../coffin-row. A folder of its own, so that a phone holds only the part
// he is in.) Only here: what is made is for the last journey, and whoever makes it hums at it. Up from the row by the stair in the rock, whose gate already had this name.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { BELOW as STAIR } from '../gorge-stairs/where';
import { LOOKOUT } from './hall';
import { TEA } from './plan';
import { BRIDGE, HALL, NORTH, SQUARE, Y, rim } from './where';

const spot = (x: number, z: number, facing: number, y = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
/** the stair in the rock, from the upper plank road's landing to over this street's */ const SHAFT = box(-102, -98.4, 166.6, 209, -124.2, -115.6);
/** the passages that lead out of it on the way, to roads nobody has dressed, and its next flight up */
const shut = (y: number) => ({ at: { x: -98.3, y, z: -122.81 }, facing: Math.PI / 2, wide: 1.4, high: 2.4, to: 'coffin-middle' });
export const card: Card = {
  id: 'coffin-wall', partOf: 'coffin-row', number: 8, name: 'Coffin Row', open: true, stops: { stop: 'Long Life Street' },
  box: box(-102, -77.4, 166.6, 216, -176.6, -82.6), walk: [SHAFT, box(-99.4, -84.8, 204.5, 214, -169.1, -82.9), box(-93.3, -78, 204.5, 214, -176.4, -169.1), box(-99, -89, 205, 208.3, -124, -121.6)],
  // the plank road's small homes, its railing and lamps: the street is 7 m wide now, and its houses stand at the rock. (The plates of the road stay under it; in the middle they lie 45 cm lower)
  gone: [box(-97, -87.4, 205.95, 214.8, -150.4, -124.45), box(-97, -87.4, 205.5, 214.8, -124.4, -106.6), box(-97, -87.4, 205.95, 214.8, -106.6, -82.6),
    // and a steel plate that lay askew over the joint between the square and the northern street, 8 cm over the paving
    box(-92.5, -88.2, 206.44, 206.6, -170.2, -166.3)],
  unpainted: [/* the bands on the shaft's outer wall stick out over the flights: whoever went down close to the wall stood on one and got no lower */ box(-101.6, -101.3, 157, 209, -120.2, -119.6), /* two ceilings that stood out over the flights (shaft.ts) */ box(-93.3, -93.1, 161, 161.1, -122.9, -122.7), box(-95.2, -95, 195.4, 195.6, -122.9, -122.7), box(-97, -84.4, 205.6, 214.6, -150.6, -82.6), box(-91.65, -84.4, 206.48, 214.6, -169.1, -150.6), box(-93.2, -78.3, 206.48, 214.6, -176.4, -169.1), box(HALL.x0 - .1, -92.1, 206.47, 210, HALL.z0 - .1, HALL.z1 + .1), box(-92.1, -91.3, 206.47, 209.6, HALL.gate[0], HALL.gate[1])],
  ways: [
    { at: { x: -99.5, y: 158.54, z: -121.9 }, facing: Math.PI, wide: 1.7, high: 2.3, to: 'coffin-row' }, { at: { x: BRIDGE.x, y: Y, z: BRIDGE.z }, facing: BRIDGE.facing * Math.PI / 180, wide: 5.2, high: 3.2, over: 4, to: 'tower-bridge' },
    // north of the bridge's head, up the public stair to the north road and the gold street
    { at: { x: STAIR.x, y: Y, z: STAIR.z }, facing: Math.PI, wide: STAIR.wide, high: 3, over: 4, to: 'gorge-stairs' },
    ...[170.55, 184.45, 193].map(shut), { at: { x: -99.5, y: 205.56, z: -121.9 }, facing: 0, wide: 1.4, high: 2.3, to: 'coffin-heights' },
  ],
  spots: {
    stop: spot(-88.3, -165.8, 0), /** where he gets up after he was beaten */ rise: spot(-88.4, -148, 0), tea: spot(TEA[0], TEA[1] + 1.5, 180), 'tea-keeper': spot(TEA[0], TEA[1] - .75, 0),
    camp: spot(-89.4, -94.8, 180), gorge: spot(rim(-123) - .85, -123, 90), bridge: spot(NORTH.x1 - 1, -170.3, 67), lookout: spot(LOOKOUT.x, LOOKOUT.z + .3, 90, LOOKOUT.y), south: spot(-90.6, -84.4, 0),
    'find 1': spot(-93.4, -164, 180), 'find 2': spot(-91, -140.7, -90), 'find 3': spot(LOOKOUT.x + .7, LOOKOUT.z - .6, 0, LOOKOUT.y), mouth: spot(-88.8, -122.8, 90), square: spot(SQUARE.x + 3, -158.6, -90),
  },
};

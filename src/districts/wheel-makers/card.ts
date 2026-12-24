// The wheel makers' street, Engine Row (D23), 400 m up behind the tower with the last roof.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { DRY, F1, GAP, LOW, PLANKS, R, STRIP, Y } from './where';

const spot = (x: number, z: number, facing: number, y = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  id: 'wheel-makers', partOf: 'engine-row', number: 23, name: 'Engine Row', open: true, stops: {},
  box: box(-220, -174.4, 394, 416, STRIP.z0 - 1, -84.6), walk: [box(-219.6, -175.4, 394.5, 416, -131.9, -84.7), box(-182.9, -179.8, 399, 405, STRIP.z0 - 1, -131)],
  floor: [[-182.9, -157], [-180, -157], [-180, -131.9], [-174.6, -131.9], [-174.6, GAP.z], [PLANKS, GAP.z], [PLANKS, -84.6], [-211, -84.6], [-211, -95], [-219.6, -95], [-219.6, -121], [-207.2, -121], [-207.2, -131.9], [-182.9, -131.9]],
  // two low houses, the ground storeys of four terraces, two huts, the stubs of old props in the street, and what hangs over the lower walk
  gone: [box(-201, -187, 399.9, 413.5, -117.9, -104.2), box(-203.6, -188.2, 399.9, 413.5, -104.1, -93.6), /* (the terraces stand a degree askew, their feet reach to x -220.84) */ box(-221, -206.4, 400.05, 404.55, -120.7, -95), box(-206.5, -194.5, 399.9, 404.2, -94.4, -88.4), box(-187.1, -179.9, 396.9, 402.8, -112.4, -109), box(-187.6, -181.4, 396.9, 402.8, -98, -94.4), box(-179.2, -174.5, 396.4, 403.6, -117, -95)],
  unpainted: [box(-219.8, -183.3, 400, 410.3, -128, -88.4), box(-183.3, -180.8, 400, 401.6, -131, -116.2), box(-181, -174.6, 395.9, 401.6, -122.8, -95.6), /* (washing at the height of his face, across the way on to the square) */ box(-201.6, -198.9, 401, 402.6, -90.3, -86.5)],
  joins: [{ at: { x: -181.6, y: Y, z: STRIP.z0 }, to: 'last-stair' }, { at: { x: GAP.x, y: Y, z: GAP.z }, to: 'village-wheel' }],
  spots: { rise: spot(-185.4, -121, 180), loft: spot(-194.6, -113, 0, F1), roof: spot(-190.6, -111, 90, R), walk: spot(-177.6, -110, 180, LOW),
    /* the topmost drying floor; the end of the lower walk; the strong room */ /* (behind its middle, so that he has room to land, and 2 m from the city's roof light behind it: tests/zone/roofs.test.ts) */ 'find 1': spot(DRY[2]!.x, DRY[2]!.z + .35, 0, DRY[2]!.top), 'find 2': spot(-178.6, -97, 0, LOW), 'find 3': spot(-217.3, -98.6, -45) },
};

// W21: the washers' lift between Station Road and the Kite Roofs, and the terrace it ends at, before the south end of their first street. (The ten lines of the district are in ../kite-roofs.) What is
// true only here: one goes up slowly, in the open, and the whole city goes by.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { FOOT, HEAD, HIGH, LOW, SILL, TERRACE } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: HIGH + .05, z }, facing: facing * Math.PI / 180 });
const { x0, x1, z0, z1 } = TERRACE;
export const card: Card = {
  id: 'kite-lift', partOf: 'kite-roofs', number: 18, name: 'Kite Roofs', open: true, stops: {},
  box: { min: { x: 163, y: LOW - 2, z: -98.2 }, max: { x: 186.2, y: HIGH + 7, z: 40.4 } },
  // (only the terrace: at the road's railing he is on Station Road)
  floor: [[x0, z0], [x1, z0], [x1, HEAD.z + 2], [x0, HEAD.z + 2]],
  walk: [{ min: { x: x0 - .3, y: HIGH - 2, z: z0 - .5 }, max: { x: x1 + .3, y: HIGH + 8, z: HEAD.z + 2.2 } }, /* the cage, all the way */ { min: { x: HEAD.x - 2, y: LOW - 1, z: HEAD.z - 2 }, max: { x: SILL.x1 + .3, y: HIGH + 6, z: FOOT.z + 2.2 } }],
  joins: [{ at: { x: 178.4, y: HIGH, z: z0 }, to: 'kite-roofs' }, { at: { x: SILL.x1, y: LOW, z: (SILL.z0 + SILL.z1) / 2 }, to: 'station-road' }], rides: [[HEAD, FOOT]],
  spots: { /** where he gets up after he was beaten */ rise: spot(178, -94, 180), lift: spot(HEAD.x, -86.8, 0), view: spot(183.4, z1 - .8, 0), 'find 1': spot(164.6, -97.2, 90) },
};

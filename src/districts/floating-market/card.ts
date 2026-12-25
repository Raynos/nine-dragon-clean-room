// D10, Riverside: the floating market, on standing water between the houses east of the river. (The ten lines of the district are in ../riverside. A folder of its own, so that a phone holds only
// the part he is in.) One comes through the fence of the landing at the southern bridge. What is true only here: the ground is boats, and a flood door keeps the river out.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { STREET } from '../riverside/where';
import { DECK, PITS, Y } from './where';

const spot = (x: number, z: number, facing: number, y = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  id: 'floating-market', partOf: 'riverside', number: 10, name: 'Riverside', open: true, stops: { stop: 'Floating Market' },
  box: box(-37.9, 9, 59, 82, -112, -70.8),
  // (the lantern makers' box lies over its southern quay, and there its board said nothing)
  floor: [[-38.4, -112], [9, -112], [9, -95.4], [3.4, -95.4], [3.4, -76.9], [-20.2, -76.9], [-20.2, -70.9], [-38.4, -70.9]],
  // the yard's earth is dug out between the houses, down to the bed of the basin and the canal
  rooms: PITS,
  // what was painted on the yard's earth, and would hang over the water
  unpainted: [box(-38.2, 9, STREET - .1, STREET + 3.9, -112, -70.8), box(-37.4, -18.6, STREET - .1, 80, -85.6, -78.6), box(-11.6, -2.2, STREET - .1, 80, -96.2, -78.6), box(-20.6, -10.6, STREET - .1, 80, -105, -91.4)],
  joins: [{ at: { x: -38.3, y: Y, z: -77 }, to: 'riverside' }],
  spots: {
    stop: spot(-34.2, -76.7, 90), /** where he gets up after he was beaten */ rise: spot(-33.6, -76.4, 90), door: spot(-34.4, -82.1, -90, Y + 1.15), way: spot(-7.8, -80.4, 180, DECK), north: spot(-17.4, -107.4, 180), kitchen: spot(-16.8, -99.2, -90, DECK), 'find 1': spot(6.4, -99.8, 90), 'find 2': spot(-1.4, -102.6, 180, DECK),
  },
};

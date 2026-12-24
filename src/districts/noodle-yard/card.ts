// D10, Riverside: the noodle makers' yard, the end of the market in the north-east. (The ten lines of the district are in ../riverside. A folder of its own, so that a phone holds only the part he is in.)
// What is true only here: noodles hang to dry like white curtains with the lamps behind them, and the way to the makers leads between them.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  open: true, id: 'noodle-yard', partOf: 'riverside', number: 10, name: 'Riverside', stops: { stop: 'Noodle Yard' },
  box: box(8, 64.2, 62.5, 90, -118.6, -61.4),
  // (the shadow players' yards lie in its corner)
  floor: [[8, -118.6], [64.2, -118.6], [64.2, -61.4], [47, -61.4], [47, -68.4], [36.8, -68.4], [38.7, -71.2], [37, -79.4], [39.4, -84.9], [35.3, -89], [34.6, -91.4], [29.7, -95.6], [17.9, -96.1], [13.3, -95.2], [8, -95.2]],
  // what the city had painted on the bare earth (and nothing in the round tower, whose foot is a corner of this)
  unpainted: [box(22.5, 64.2, Y - .13, Y + 3.9, -118.6, -61.4), box(8, 22.5, Y - .13, Y + 3.9, -109, -95)],
  joins: [{ at: { x: 8, y: Y, z: -101.6 }, to: 'floating-market' }, { at: { x: 35, y: Y, z: -90.3 }, to: 'shadow-yard' }, { at: { x: 37.3, y: Y, z: -69 }, to: 'shadow-yard' }, { at: { x: 51.8, y: Y, z: -61.4 }, to: 'carousel-yard' }],
  spots: { stop: spot(41.2, -101.4, 90), /** where he gets up after he was beaten */ rise: spot(37.6, -101.5, 90), pots: spot(51.4, -95.6, 90), curtains: spot(49.4, -105.4, 90), camp: spot(52.2, -73.6, 180), 'find 1': spot(33.8, -114.4, -90), 'find 2': spot(59.4, -83.4, -90), 'find 3': spot(36.6, -90.4, 90) },
};

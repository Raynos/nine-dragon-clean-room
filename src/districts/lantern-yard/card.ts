// D10, Riverside: the lantern makers' yards, on the dry ground behind the floating market. (The ten lines of the district are in ../riverside. A folder of its own, so that a phone holds only
// the part he is in.) What is true only here: one walks once round a house and through every colour they dye, and through a lantern as long as a boat.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  id: 'lantern-yard', partOf: 'riverside', number: 10, name: 'Riverside', open: true, stops: { stop: 'Lantern Yard' },
  box: box(-30.8, 11.6, 62.5, 86, -76.8, -43.4),
  // what the city had painted on the bare earth between the houses
  unpainted: [box(-30.8, 11.6, Y - .13, Y + 3.9, -76.8, -43.4)],
  joins: [{ at: { x: -2.8, y: Y, z: -76.8 }, to: 'floating-market' }],
  spots: { stop: spot(-2.8, -72.6, 0), /** where he gets up after he was beaten */ rise: spot(-2.6, -70, 0), great: spot(-12.5, -58.6, 0), camp: spot(.4, -51.6, -90), 'find 1': spot(-19.9, -71.8, 0), 'find 2': spot(8.1, -47.6, -60), 'find 3': spot(-28.6, -60.6, 90) },
};

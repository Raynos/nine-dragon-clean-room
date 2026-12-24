// D10, Riverside: the carousel yard, south of the shadow players and east of the lantern makers. (The ten lines of the district are in ../riverside. A folder of its own, so that a phone holds only the
// part he is in.) What is true only here: a carousel with eight animals, and he may ride it.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { LOOP } from '../chess-yard/where';
import { Y } from './where';

const spot = (x: number, z: number, facing: number): Mark => ({ at: { x, y: Y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  id: 'carousel-yard', partOf: 'riverside', number: 10, name: 'Riverside', open: true, stops: { stop: 'Carousel Yard' },
  box: box(9, 55.2, 62.5, 86, -62.8, -40.2),
  // what the city had painted on the bare earth between the houses
  unpainted: [box(9, 55.2, Y - .13, Y + 3.9, -62.8, -40.2)],
  joins: [{ at: { x: 22.4, y: Y, z: -62.8 }, to: 'shadow-yard' }, { at: { x: 9, y: Y, z: -51 }, to: 'lantern-yard' }, ...(LOOP ? [{ at: { x: 55.2, y: Y, z: -46.3 }, to: 'chess-yard' }] : [])],
  spots: { stop: spot(24.4, -57.6, 65), /** where he gets up after he was beaten */ rise: spot(21.8, -55.4, 60), round: spot(30.4, -45.9, 180), camp: spot(49.4, -50.4, -90), 'find 1': spot(53.9, -53.5, -90), 'find 2': spot(30.9, -42, 180), 'find 3': spot(10.4, -48.3, 90) },
};

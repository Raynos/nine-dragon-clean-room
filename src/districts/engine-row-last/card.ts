// The last street under the tower: Engine Row's second part (D23), in a folder of its own, so that a phone holds only the part he is in. The card of the whole is in
// ../engine-row. A quiet street: nobody fights here, and nobody opens.
//
//   Shape      a ledge over the gorge at 400 m, twelve front doors in two rows, and the tower's foot at its end
//   Light      twelve lamps, one over each door, that flicker; the city's lights far below
//   Only here  every door is lit and shut, and behind each one hears another home
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { BENCH, MOUTH, ROAD } from './where';

const RAD = Math.PI / 180, mark = (x: number, z: number, degrees: number): Mark => ({ at: { x, y: ROAD + .05, z }, facing: degrees * RAD });
export const card: Card = {
  id: 'engine-row-last', partOf: 'engine-row', number: 23, name: 'Engine Row',
  box: { min: { x: -201, y: 396, z: -200.4 }, max: { x: -181, y: 414, z: -158 } }, walk: [{ min: { x: -192, y: 398, z: -199.2 }, max: { x: -181.8, y: 414, z: -158.6 } }],
  ways: [{ at: { x: -187.95, y: ROAD, z: -198.9 }, facing: Math.PI, wide: 7, high: 3, over: 5, to: 'engine-row-last-north' }, { at: { x: MOUTH.x, y: ROAD, z: (MOUTH.north + MOUTH.south) / 2 }, facing: 90 * RAD, wide: MOUTH.south - MOUTH.north, high: 3, over: 5, to: 'gold-street' }],
  // the city's six houses, which are drawn here anew
  // (what hangs on them goes only if all of it is in the box: their bays, signs and posts stand a metre out over the ledge)
  covers: [{ min: { x: -199.5, y: 399.5, z: -195.4 }, max: { x: -187.6, y: 414, z: -164.6 } }],
  // and what lay about on its ledge: stools without seats, posts without an awning, washing on air
  gone: [{ min: { x: -189, y: 400, z: -199.4 }, max: { x: -181.8, y: 414, z: -158 } }],
  // the posts before their fronts reach from the street below through ours: no box of `covers` holds one whole
  unpainted: [{ min: { x: -191.9, y: 401.4, z: -195.2 }, max: { x: -188.4, y: 405, z: -164.8 } }],
  stops: { stop: 'The last street' },
  spots: { rise: mark(-187.4, -183.8, 0), stop: mark(-186.7, -164.6, 40), street: mark(-187.9, -195.4, 0), doors: mark(-186.2, -166.4, 184), bench: mark(BENCH.x - .5, BENCH.z - .6, BENCH.turn), stair: mark(-186, -179.3, -90) },
};

// D18, Kite Roofs: its street north of the engine house, the kite makers' hall, the yard behind it and the flying ground at the cliff's corner. (The ten lines of the district are in ../kite-roofs. A
// folder of its own, so that a phone holds only the part he is in.) What is true only here: kites are flown against each other, and he can take a line himself.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { COVER, GROUND, LINES, RIM, Y, rim } from './plan';

const spot = (x: number, z: number, facing: number, y = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  open: true, id: 'kite-makers', partOf: 'kite-roofs', number: 18, name: 'Kite Roofs', stops: { stop: 'Kite makers' },
  // (up to under the ridge's nets: whoever walks up there is on the ridge, which is ../kite-roofs)
  box: box(164.5, 204.8, 388, 415.5, -242.2, -178.4), walk: [box(165.5, 204.6, 389.5, 415, -241.8, -178.4)],
  // the shed at the street's corner, and the roof on posts beyond it: there the flying ground is
  gone: [box(177.5, 187, 394.8, 400.8, -236.4, -224.8), box(184.9, 209, 394.5, 402, -242.3, -228.1)],
  // (a basin of the plan, whose rim nobody ever drew: its water lay bare on the flying ground)
  covers: [box(194, 194.5, 395.2, 395.3, -235.3, -234.7)],
  // walls between shops that nobody has moved into, lamps, kerbs and crates
  unpainted: [box(166.9, 204, 395.2, 400.6, -228, -178.7)],
  floor: [...RIM, [204.6, GROUND.z0], [204.6, -222], [203, -217], [197.2, -178.4], [185, -178.4], [175, -178.6]],
  ways: [{ at: { x: 170.3, y: Y, z: -178.6 }, facing: 0, wide: 8, high: 4, over: 8, to: 'kite-roofs' }],
  spots: {
    /** where he gets up after he was beaten */ rise: spot(170.8, -183, 180), stop: spot(188.6, -230.4, 180), noodles: spot(195.7, -197.4, 90), 'noodles-keeper': spot(198.4, -197.6, -90),
    hall: spot(178.7, -204.9, 180), yard: spot(191.4, -200.2, 0), camp: spot(195.4, -213.6, 0), board: spot(187.5, -225.6, 0), /** where he takes a line in a kite fight */ line: spot(LINES.his[0], LINES.his[1], LINES.facing),
    corner: spot(rim(-239.4) + .9, -239.6, -135), lip: spot(rim(-199.8) + .7, -200.6, -90), 'find 1': spot(COVER.x + 4.6, COVER.z - 2.2, -90, COVER.top), 'find 2': spot(183.4, -216.6, 180), 'find 3': spot(202.7, -239.9, -90),
  },
};

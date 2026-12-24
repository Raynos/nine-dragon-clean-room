// D10, Riverside: the washers' bank, the river's other side north of the quay, up to the dam. (The ten lines of the district are in ../riverside. A folder of its own, so that a phone holds only the
// part he is in.) One comes over the third bridge from the boat builders. What is true only here: the whole valley's sheets hang here, and one fights between them.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { BRIDGE } from '../boat-yards/where';
import { BACK, BANK, HOUSES, NORTH, SOUTH, TEA, bank } from './plan';
import { STAGE, STEPS, TOP, TOWER, Y } from './where';

const spot = (x: number, z: number, facing: number, y = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
const out = (x: number, z1: number, z0: number): (readonly [number, number])[] => [[bank(z1) - .4, z1 + .4], [x - .4, z1 + .4], [x - .4, z0 - .4], [bank(z0) - .4, z0 - .4]];
export const card: Card = {
  id: 'wash-steps', partOf: 'riverside', number: 10, name: 'Riverside', open: true, stops: { stop: 'Wash Steps' },
  box: box(STAGE.x0 - .4, -21, 59, 82, NORTH - 2, SOUTH),
  // (the paving and the stage; the river between is the boat builders')
  // (with what stands out over the river: on the stage he was in Riverside, and the ferryman had no ash for him)
  floor: [[BANK[0]![0] - .4, SOUTH], ...out(STAGE.x0, STAGE.z1, STAGE.z0), ...out(STEPS.x - STEPS.n * STEPS.run, STEPS.z1, STEPS.z0), [BANK[2]![0] - .4, NORTH], ...[...BACK].reverse()],
  // the two houses that are drawn anew: they stand askew, so a little more than their halves
  covers: HOUSES.map(([x, z, w, d, top]) => box(x - w - .55, x + w + .55, 63.9, top + .4, z - d - .55, z + d + .55)),
  unpainted: [box(-38.4, -24, 63.9, 76, NORTH - 2, SOUTH)],
  joins: [{ at: { x: -34.6, y: Y, z: BRIDGE.z }, to: 'boat-yards' }],
  spots: {
    stop: spot(-35.4, -150, 0), /** where he gets up after he was beaten */ rise: spot(-35.4, -144.4, 0), tea: spot(TEA[0] - 1.5, TEA[1], 90), 'tea-keeper': spot(TEA[0] + .75, TEA[1], -90), camp: spot(-34, -193.8, 0), steps: spot(-35.6, -182.2, -90),
    stage: spot(STAGE.x0 + 1.1, (STAGE.z0 + STAGE.z1) / 2, -90), top: spot(TOWER.x - .4, TOWER.z + .7, 0, TOP), 'find 1': spot(-26, -175.4, 90), 'find 2': spot(STAGE.x0 + .9, STAGE.z1 - .5, -90), 'find 3': spot(TOWER.x + .4, TOWER.z - .5, 180, TOP),
  },
};

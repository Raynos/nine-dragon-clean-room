// D10, Riverside: the boat builders' bank, north of the quay up to the foot of the dam. (The ten lines of the district are in ../riverside. A folder of its own, so that a phone holds only the
// part he is in.) What is true only here: a boat stands in frame on its slip, and from the crane under the dam one looks down the whole river.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { EDGE, HOUSES, NORTH, SOUTH, TEA, bank } from './plan';
import { BRIDGE, CRANE, TOP, Y } from './where';

const spot = (x: number, z: number, facing: number, y = Y): Mark => ({ at: { x, y: y + .05, z }, facing: facing * Math.PI / 180 });
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
export const card: Card = {
  id: 'boat-yards', partOf: 'riverside', number: 10, name: 'Riverside', open: true, stops: { stop: 'Boat Yards' },
  box: box(EDGE - .8, -30, 59, 82, NORTH - 2, SOUTH),
  // the two houses that are drawn anew, and the bare bridge
  covers: [...HOUSES.map(([x0, x1, z0, z1, top]) => box(x0 - .3, x1 + .3, 63.9, top + .4, z0 - .3, z1 + .3)), box(BRIDGE.west - .3, BRIDGE.east + .3, 67, 68, BRIDGE.z - 2.2, BRIDGE.z + 2.2)],
  // the low house where the yard is, and all that is painted about
  gone: [box(-67.6, -56.9, 63.95, 73.2, -156.2, -148.9)], unpainted: [box(-83, -53, 63.9, 76, NORTH - 2, SOUTH - .4), box(-57, -35.5, 66.5, 72, BRIDGE.z - 3, BRIDGE.z + 3)],
  joins: [{ at: { x: -58.4, y: Y, z: SOUTH + .4 }, to: 'riverside' }, { at: { x: -46.2, y: BRIDGE.deck, z: BRIDGE.z }, to: 'wash-steps' }],
  spots: {
    stop: spot(-58, -131.4, 180), /** where he gets up after he was beaten */ rise: spot(-65.6, -131, 90), tea: spot(TEA[0], TEA[1] - 1.5, 0), 'tea-keeper': spot(TEA[0], TEA[1] + .75, 180), camp: spot(-74.4, -160.4, 0), slip: spot(-56.2, -155.4, 90),
    bridge: spot(-46.2, BRIDGE.z + .9, 0, BRIDGE.deck), top: spot(CRANE.x - .4, CRANE.z + .7, 0, TOP), fish: spot(-72.8, -203.6, 180), 'find 1': spot(-79.6, -147, -90), 'find 2': spot(bank(-164) - 1, -164.2, 90), 'find 3': spot(-60.2, CRANE.z - .5, 180, TOP),
  },
};

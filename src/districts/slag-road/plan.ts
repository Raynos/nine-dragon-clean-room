// What stands on the slag road. The ground and the houses are the city's own; what is ours is made out of this list (../quarter.ts): lamps from the lift to the steps, a soup stall for whoever waits, and
// what came down by the lift and has not been fetched.
import type { V3 } from '../../look/parts/shape';
import type { Quarter } from '../quarter';
import { slag, solids } from './slag';
import { WAY, Y } from './where';

export const SOUP = [-158.6, 91.4, 0] as const, BENCHES: Quarter['benches'] = [[-162.4, 98.4, 180]];
export const QUARTER: Quarter = {
  plan: { id: 'slag-road', seed: 640, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z] as V3, free: 1.2 })), yard: 4, fronts: [] }, y: Y, ground: [], rails: [], ends: [], benches: BENCHES,
  lamps: [[-168.4, 92.6, 0], [-155.2, 92.6, 0], [-150.2, 88.4, 90], [-150.2, 79.6, 90], [-142.4, 74.6, 0], [-131.6, 74.6, 0], [-119.6, 74.2, 0], [-108.6, 74.2, 0], [-100.6, 73.6, 0]],
  lines: [[-168.4, 92.6, -155.2, 92.6, 3.7]],
  goods: [['stall', ...SOUP, 219], ['gas', -160.6, 91.2, 0, 3], ['basket', -156.6, 91.4, 0, 8], ['crates', -167.6, 98.8, 10, 61], ['crates', -166.6, 99.4, -30, 65], ['cart', -153.4, 98.6, 80, 45], ['carton', -165.8, 98.8, 20, 5], ['pot', -150.6, 90.6, 0, 47], ['crates', -136.6, 74.4, 5, 69], ['basket', -113.6, 74.2, 0, 12]],
  things: [['jute-sack', -154.8, 99.6, 20], ['loading-basket', -169.6, 98.6, 0], ['hamper', -135.2, 74.4, 15]],
  more: slag, also: solids,
};

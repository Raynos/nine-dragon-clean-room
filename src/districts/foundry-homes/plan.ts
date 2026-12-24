// What stands where the Foundry's workers live. The ground and the houses with their shops are the city's own; what is ours is made out of this list (../quarter.ts) and in yard.ts.
import type { Trade } from '../../look/doors/fronts';
import type { Front } from '../../look/street/plan';
import { at, type Quarter } from '../quarter';
import { BRICKS, CANTEEN, COUNTER, SLAG, WAY, Y } from './where';
import { own, solids } from './yard';

type XZ = readonly [x: number, z: number];
const front = (id: string, left: XZ, right: XZ, high: number, door: number, sells?: readonly Trade[]): Front => ({ id, left, right, foot: [Y, Y], top: Y + high, deep: id === 'canteen' ? CANTEEN.deep : 1.4, corner: true, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: [{ id: `${id} door`, at: door, y: Y, wide: 1.1, high: 2.4, open: false }] });
export const BENCHES: Quarter['benches'] = [[-162.4, 112, -90], [-162.2, 131.4, -90], [-167.2, 160.6, 172], [-139.4, 164.6, 90], [-133.4, 158.4, 0]];
export const QUARTER: Quarter = {
  plan: { id: 'foundry-homes', seed: 1111, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z], free: 1.3 })), yard: 4, fronts: [
    front('canteen', CANTEEN.left, CANTEEN.right, CANTEEN.high, 1.4, ['noodles', 'roast', 'noodles']), front('home', [-155.33, 160.11], [-162.26, 159.14], 3.1, 1.4), front('mender', [-132.3, 171.64], [-138.85, 171.52], 3.6, 1.1, ['tailor'])] },
  y: Y, ground: [], bare: [...BRICKS, ...SLAG].map(([x0, x1, z0, z1]) => [at(x0), at(x1), z0, z1] as const), rails: [], ends: [], benches: BENCHES,
  lamps: [[-167.2, 117.4, -90], [-166.2, 141.6, -90], [-172.3, 149.8, 90], [-153.4, 155.4, 0], [-170, 171.4, 180], [-140.6, 171, 60], [-130, 158, 0]],
  lines: [[-177.4, 122, -162, 122.6, 5], [-177.4, 128.4, -160.9, 126.4, 5.1], [-177.4, 134.4, -159.8, 132, 5.1], [-177.4, 139.8, -157.4, 138.6, 5], [-139.6, 160.4, -126.6, 167, 4.1]],
  goods: [['stall', -174.4, 156.5, 172, 21], ['gas', -177, 118.9, 0, 3], ['crates', -175.8, 119.4, 90, 61], ['crates', -167, 118.8, 10, 65], ['basket', -169.2, 109, 0, 8], ['basket', -169.2, 112.6, 0, 12], ['cart', -128.2, 158.9, 60, 45], ['carton', -154.4, 159.2, 20, 5], ['pot', -162.6, 158.6, 0, 47], ['pot', -139.9, 160.2, 0, 43], ['pot', -140.2, 162.2, 0, 46], ['pot', -140.2, 167.2, 0, 51], ['pot', -131.6, 171, 0, 54], ['pot', -178.6, 142, 0, 57], ['crates', -176.6, 170.9, 5, 69]],
  things: [['tea-counter', ...COUNTER], ['hamper', -169, 116.4, 15], ['jute-sack', -174.8, 120.2, 20], ['jute-sack', -174.2, 119.6, 70], ['rice-tub', -176.4, 137.4, 0], ['loading-basket', -162.4, 143.4, 0]],
  more: own, also: solids,
};

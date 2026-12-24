// What stands on the low road's eastern half. The ground, the houses and the pillars are the city's own; what is ours is made out of this list (../quarter.ts): lamps, four stalls
// before the houses, which sell what fell, and over the open yard the net it falls into (net.ts). Between the pillars the city has its shut shops: there only lamps and lanterns are ours.
// The slabs lie 2 cm over the city's ground: a district's lamps light only what the district itself has laid.
import { at, type Piece, type Quarter } from '../quarter';
import { net } from './net';
import { WAY, Y } from './where';

const slabs = (x0: number, x1: number, z0: number, z1: number): Piece => [at(x0), at(x1), z0, z1];
export const QUARTER: Quarter = {
  plan: { id: 'low-road-east', seed: 640, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z], free: 2 })), yard: 4, fronts: [] }, y: Y + .02,
  ground: [slabs(-43, -31, 79, 92.2), slabs(-31, 17.8, 87, 91.6), slabs(12, 17.8, 79, 87), slabs(17.8, 32, 79, 82.6), slabs(32, 72, 79, 92.4), slabs(72, 86, 79, 82.6), slabs(86, 104, 79, 92.4)],
  rails: [], ends: [],
  lamps: [[-37, 86.2, 0], [-24.6, 91.2, 180], [-14.4, 91.2, 180], [-5.4, 91.2, 180], [4.6, 91.2, 180], [17.6, 88.6, -90], [20.4, 79.4, 0], [33, 79.4, 0], [47, 79.4, 0], [53.2, 91.6, 180], [66, 79.4, 0], [84.6, 79.4, 0], [89, 86, 90], [97.4, 92, 180]],
  lines: [[-28.6, 87.2, -21.4, 91.4, 5], [-10.4, 87, -1.2, 91.6, 5], [32, 84.4, 46.6, 79.2, 5], [65.4, 78.8, 73.4, 83.4, 5]],
  goods: [
    ['stall', -39.6, 79.9, 0, 21], ['stall', -34.6, 79.9, 0, 26], ['stall', 36, 79.9, 0, 31], ['stall', 40.4, 79.9, 0, 28], ['crates', -37.1, 79.6, 10, 33], ['crates', 38.2, 79.5, -8, 37], ['carton', -32.6, 79.8, 20, 5], ['basket', -42, 80, 0, 8], ['basket', -42, 80.8, 0, 12], ['gas', 42.4, 79.4, 0, 3],
    ['crates', 63.4, 90.6, 200, 41], ['crates', 64.3, 90.2, 160, 43], ['carton', 62.4, 90.8, 30, 9], ['cart', 49.4, 90.4, 80, 45], ['basket', 70.8, 79.5, 0, 14], ['pot', -34.6, 86.2, 0, 47], ['pot', 86.4, 79.5, 0, 51],
  ],
  benches: [[-32.4, 86.3, 0], [44.6, 80, 0], [74.2, 80, 0]], things: [['tea-counter', 78.4, 80.2, 0], ['jute-sack', 65.2, 90.6, 20], ['loading-basket', 34, 80, 0], ['hamper', -32.2, 80.7, 15]],
  more: net,
};

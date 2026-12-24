// What stands under the Night Market. The storey, its pillars, its walls with their openings and the homes in it are the city's own; ours is made out of this list (../quarter.ts), and beside it what only this place has (things.ts, rope.ts).
// The slabs lie 2 cm over the city's ground: a district's lamps light only what the district itself has laid.
import type { Solid } from '../../core/place';
import { at, type Quarter } from '../quarter';
import { inChute, under } from './things';
import { BENCHES, BRIDGE, CHUTE, SHELF, STEAMERS, TROUGHS, WAY, Y } from './where';

const box = (x: number, z: number, high: number, hx: number, hz: number): Solid => ({ tone: 'wall', x, y: Y + high / 2, z, hx, hy: high / 2, hz });
const solids = (): Solid[] => [
  box(SHELF.x, (SHELF.z0 + SHELF.z1) / 2, 2.72, .27, (SHELF.z1 - SHELF.z0) / 2 + .06), ...TROUGHS.map(([x, z0, z1]) => box(x, (z0 + z1) / 2, .88, .61, (z1 - z0) / 2 + .04)), box(-10.05, 120.65, 1.1, .5, .65), ...STEAMERS.map(([x, z, many]) => box(x, z, many * .15 + .1, .28, .28)),
  // (the chute hangs over everybody's head but for its last quarter)
  ...[.935, .95, .965, .98, .995].map((k): Solid => { const [x, y, z] = inChute(k, (CHUTE.r[0] + CHUTE.r[1]) / 2); return box(x, z, y - Y + .2, .32, .32); }),
];
export const QUARTER: Quarter = {
  plan: { id: 'under-market', seed: 907, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z], free: 1.1 })), yard: 4, fronts: [] }, y: Y + .02,
  ground: [[at(BRIDGE.x0), at(BRIDGE.x1), BRIDGE.z0, 82.7], [at(-8.4), at(10.4), 82.7, 104], [at(-9.6), at(-8.4), 87.3, 90.7], [at(10.4), at(11.6), 87.3, 90.7], [at(11.6), at(13.6), 85.7, 92.3], [at(-24.4), at(-9.6), 88.6, 103.4], [at(-24.4), at(-22.3), 103.4, 104.6], [at(-15.7), at(-12.3), 103.4, 104.6], [at(-24.4), at(-9), 104.6, 123.4]],
  rails: [[-8.3, 82.85, -4.5, 82.85], [-.85, 82.85, 10.3, 82.85], [-9.15, 104.7, -9.15, 112.9], [-9.15, 115.1, -9.15, 123.3], [-.1, 103.85, -8.3, 103.85], [10.3, 103.85, 2.1, 103.85]],
  ends: [], lamps: [[-7.9, 90.9, 90], [9.8, 95.4, -120], [-1.9, 95.4, 180], [-17, 89.3, 0], [-23.8, 98.8, 90], [-18.8, 105.2, 0], [-12.4, 112.9, 60], [-18.8, 123, 180]],
  lines: [[-8.3, 92.6, 10.3, 93.4, 5.4], [-9.7, 92.8, -24.2, 95.6, 5.2]],
  goods: [['cart', -5.6, 93.9, 80, 45], ['crates', -7.4, 84.1, 0, 37], ['crates', -6.6, 84, 20, 41], ['basket', -5.6, 84.1, 0, 9], ['gas', -10.3, 94.9, 0, 5], ['crates', -10.4, 96.4, 90, 43], ['carton', -18.3, 97.2, 30, 12], ['crates', -23.7, 89.6, 90, 33], ['basket', -12.9, 105.4, 0, 13], ['pot', 9.9, 87, 0, 47]],
  benches: BENCHES, things: [['tea-counter', 9.4, 85.2, -90], ['platform-scale', -6.2, 86, 20], ['jute-sack', -7.6, 88, 30], ['jute-sack', -7.3, 87.4, 75], ['greens-basket', -7.7, 85.1, 10], ['mushroom-tray', -6.6, 88.4, 0], ['hamper', -17.9, 98.4, 90], ['loading-basket', -12.1, 114.6, 20], ['loading-basket', -12.6, 115.6, 50], ['rope-coils', -10, 106, 0], ['rice-tub', -23.6, 91.2, 0]],
  more: under, also: solids,
};

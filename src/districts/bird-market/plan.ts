// Sparrow Town's bird market: the long roof over the first street, under the open sky. In the west its rail over the gorge, in the east under the next ledge an arcade of shops, between them the
// way with its cages, and a stair up to that ledge. The roof and the ledge are the city's own; what is ours is made out of this list (../quarter.ts) and in cages.ts. City metres.
import type { Trade } from '../../look/doors/fronts';
import type { V3 } from '../../look/parts/shape';
import type { Front } from '../../look/street/plan';
import { at, beside, type Piece, type Quarter } from '../quarter';
import { market, posts } from './cages';
import { BENCHES, BRIDGE, RIM, shops, TEA, Y } from './where';

const TRADES: readonly (readonly Trade[] | null)[] = [['herbs'], ['tea', 'cakes'], ['fruit', 'herbs'], ['hardware'], ['tea', 'noodles'], ['herbs', 'fruit'], null];
const cuts = [189.6, 197.2, 205.5, 213.8, 222.4, 230.7, 239, 246.9], FRONTS: readonly Front[] = TRADES.map((sells, i): Front => {
  const a = cuts[i]!, b = cuts[i + 1]!; return { id: `arcade ${i}`, left: [shops(a), a], right: [shops(b), b], foot: [Y, Y], top: 127.1, deep: 1.6, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: [{ id: `arcade door ${i}`, at: i % 2 ? 1.3 : b - a - 1.3, y: Y + .03, wide: 1.2, high: 2.4, open: false }] };
});
const way = ([[192.6, 186, 2.6], [192.2, 192, 3], [192.4, 204, 3], [191.8, 212, 2], [192.6, 222, 3], [193.4, 234, 3], [195.4, 243, 4], [200.6, 234, 1.6], [200.2, 212, 1.8], [199.9, 192, 1.8]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PAVED: readonly Piece[] = [[at(BRIDGE.x0), at(BRIDGE.x1), BRIDGE.z0, BRIDGE.z1], ...beside(RIM, (z) => shops(z) + .1, 189.5, 247.6)];
export const QUARTER: Quarter = {
  plan: { id: 'bird-market', seed: 1747, bare: true, way, yard: 3, fronts: FRONTS }, y: Y, ground: PAVED, ends: [], benches: BENCHES, lines: [],
  // along the gorge; round the southern end; the northern end on both sides of the bridge, and the bridge's own two sides up to the landing
  rails: [...RIM.slice(1).map(([x, z], i) => [...RIM[i]!, x, z] as const), [204.2, 247.25, 190.8, 247.8], [188.76, 189.5, BRIDGE.x0, 189.4], [BRIDGE.x0, 189.4, BRIDGE.x0, BRIDGE.z0], [BRIDGE.x1, BRIDGE.z0, BRIDGE.x1, 189.2], [BRIDGE.x1, 189.2, 202, 188.95]],
  lamps: [[190.35, 186.4, 90], [191.4, 245.6, 90]],
  goods: [
    ['stall', 197.5, 193, -90, 31], ['stall', 197.6, 196.6, -90, 36], ['stall', 197.7, 200.2, -90, 44], ['stall', 197.9, 220.4, -90, 52], ['pot', 189.7, 191.4, 0, 21], ['pot', 189.9, 198.8, 0, 26], ['pot', 190.2, 207.6, 0, 33], ['pot', 190.4, 216, 0, 38], ['pot', 190.7, 224.2, 0, 41], ['pot', 191.1, 233.6, 0, 47], ['pot', 196.4, 203.2, 0, 53],
    ['basket', 201.3, 193.4, 0, 6], ['basket', 201.4, 194.2, 0, 11], ['crates', 201.8, 208.6, -90, 9], ['carton', 201.9, 209.6, 30, 4], ['crates', 202.4, 226.4, -90, 14], ['gas', 202.3, 228.2, 0, 3], ['pot', 203, 238.2, 0, 58], ['cart', 200.7, 243.6, 12, 8],
  ],
  things: [['tea-counter', ...TEA], ['grain-bins', 201.6, 196.8, -90], ['jute-sack', 201.7, 198.4, 0], ['hamper', 201.9, 211, -90], ['loading-basket', 202.6, 234.6, 40], ['jute-sack', 198.4, 238.2, 20], ['back-basket', 192, 244.6, 90]],
  more: market, also: posts, alone: true,
};

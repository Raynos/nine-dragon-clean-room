// The swallow walk, a street of a hundred metres along the cliff at 192 m, from the terrace of the east stairs to Red Door: a rail over the gorge, shops before the homes on the rock,
// in its middle the steps over the city's truss bridge, and over all of it a flock of paper swallows (flock.ts). Its platforms and homes are the city's own; what is ours is made out of this list (../quarter.ts).
import type { Trade } from '../../look/doors/fronts';
import type { Front } from '../../look/street/plan';
import { beside, type Quarter } from '../quarter';
import { own, solids } from './flock';
import { BENCHES, middle, NORTH, OVER, shops, SOUTH, TEA, Y } from './where';

const ROWS: readonly (readonly [a: number, b: number, sells: readonly Trade[] | null, high: number])[] = [
  [168.6, 160.6, ['tailor'], 6.4], [160.6, 152.4, ['cakes', 'tea'], 9.4], [152.4, 144.4, ['hardware'], 6.4], [122.8, 115.8, ['electric'], 6.4], [115.8, 108.8, ['tea', 'cakes'], 9.4], [108.8, 102.4, ['herbs'], 6.4], [98.8, 93.2, null, 6.4], [92.6, 85.4, ['noodles', 'fruit'], 9.4], [85.4, 77.6, ['roast'], 6.4],
];
const FRONTS: readonly Front[] = ROWS.map(([b, a, sells, high], i): Front => { const wide = Math.hypot(shops(b) - shops(a), b - a); return { id: `walk ${i}`, left: [shops(a), a], right: [shops(b), b], foot: [Y, Y], top: Y + high, deep: 1.6, corner: true, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: [{ id: `walk door ${i}`, at: i % 2 ? 1.2 : wide - 1.2, y: Y, wide: 1.1, high: 2.4, open: false }] }; });
const run = (line: readonly (readonly [number, number])[]) => line.slice(1).map(([x, z], i) => [...line[i]!, x, z] as const);
export const QUARTER: Quarter = {
  plan: { id: 'swallow-walk', seed: 1758, bare: true, way: ([165, 157, 149, 119, 112, 105, 97, 89, 81] as const).map((z) => ({ at: [middle(z), Y, z], free: 2 })), yard: 3, fronts: FRONTS }, y: Y, benches: BENCHES, lines: [], ends: [],
  ground: [...beside(SOUTH.rim, (z) => shops(z) + .1, 143.6, 169.9), ...beside(NORTH.rim, (z) => shops(z) + .1, 69.6, 123.6)],
  rails: [...run(SOUTH.rim), [OVER.x1, OVER.foot, 199, OVER.foot], [195, OVER.end, OVER.x1, OVER.end], ...run(NORTH.rim.slice(0, 9)),
    // where no house stands beside the next: he stepped off the paving there, into the dark behind them
    [199, OVER.foot, shops(144.4), 144.4], [shops(122.8), 122.8, 195, OVER.end], [shops(98.8), 98.8, shops(102.4), 102.4], [shops(92.6), 92.6, shops(93.2), 93.2]],
  lamps: [],
  goods: [
    ['stall', 199.4, 158.4, -90, 21], ['stall', 199.2, 154.6, -90, 26], ['stall', 193.2, 118.8, -83, 31], ['cart', 178.8, 91, 88, 28], ['crates', 198.9, 147, -82, 33], ['crates', 188.9, 104.6, -64, 37], ['crates', 185.1, 85.6, -105, 41], ['carton', 199.6, 151.2, 20, 5], ['basket', 200.3, 165.2, 0, 8], ['basket', 200.4, 164.4, 0, 12], ['gas', 193.4, 114.4, 0, 3],
    // (right against the rail and with a corner to the way: he who walked straight on stuck between the two, and then at their flat sides)
    ['pot', 193.38, 164.45, 29, 43], ['pot', 193.79, 158.28, 42, 46], ['pot', 192.3, 149.86, 60, 48], ['pot', 188.02, 116.91, 58, 51], ['pot', 182.98, 105.22, 73, 54], ['pot', 177.86, 87.37, 39, 57], ['pot', 181.6, 76.4, 0, 61], ['pot', 198.4, 144.3, 0, 63],
  ],
  things: [['tea-counter', ...TEA], ['hamper', 192.6, 107.4, -72], ['grain-bins', 200.2, 161.6, -90], ['jute-sack', 186.6, 100.4, 20], ['loading-basket', 186.2, 79.6, 30]],
  more: own, also: solids, alone: true,
};

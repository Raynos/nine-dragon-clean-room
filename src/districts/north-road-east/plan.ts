// The eastern cliff's piece of the north road, as a list out of which ../quarter.ts makes it; the wall, the gateway and the floors are ../north-road/road.ts's.
import { edgeOf, gateway, gatePosts, HALF, named, planOf, put, seeded, walled, wallSolids, Y, type Run } from '../north-road/road';
import type { Quarter } from '../quarter';
import { GAP, M, STALL, WAY } from './where';

const p = (along: number, across: number, turn = 0) => put(M, along, across, turn), thing = named(M), good = seeded(M);
/** the low wall at the rock's side, with the opening to the gardens */ export const WALL: readonly Run[] = [...edgeOf(M, -HALF, 0, GAP[0]), ...edgeOf(M, -HALF, GAP[1], M.LONG)];
/** the board over the road, and how wide it stands */ const GATE = [p(M.LONG - 9, 0, 90), 8.5] as const;
const line = (along: number): Quarter['lines'][number] => { const [a, b] = p(along, -3.6), [c, d] = p(along, 3.6); return [a, b, c, d, 4.3]; };
export const QUARTER: Quarter = {
  plan: planOf('north-road-east', 3165, WAY), y: Y, ground: [], ends: [], rails: edgeOf(M, HALF, 1.6, M.LONG), lines: [line(STALL - 3)],
  lamps: [...[10, 30, STALL - 3, 66].map((a) => p(a, -3.6, 180)), ...[20, STALL - 3, 56, 78].map((a) => p(a, 3.55))],
  goods: [good('stall', STALL, -3.9, 180, 33), good('crates', STALL + 2.2, -3.5, 180, 6), good('basket', STALL - 2, -3.5, 0, 12), good('gas', STALL + 3, -3.6, 0, 3), good('cart', 24, -3.1, 92, 11), good('pot', 36, 3.5, 0, 14), good('pot', 58, -3.6, 0, 23), good('pot', 70, 3.5, 0, 31), good('cistern', 6, -3.2, 180, 8)],
  benches: [p(41, -3.3, 0), p(52.5, 3.2, 180), p(64.5, 3.2, 180)], things: [thing('rice-jar', STALL - 2.8, -3.5, 0), thing('hamper', 28, -3.4, 160), thing('jute-sack', 72, -3.5, 20)],
  more: ({ walls }) => { walled(walls, WALL); gateway(walls, GATE[0], GATE[1], ['to-station', 'hot-soup']); }, also: () => [...wallSolids(WALL), ...gatePosts(...GATE)],
};

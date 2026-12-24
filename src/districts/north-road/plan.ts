// The western cliff's piece of the north road, as a list out of which ../quarter.ts makes it; the wall, the gateway and the floors are road.ts's.
import type { Quarter } from '../quarter';
import { edgeOf, gateway, gatePosts, HALF, named, planOf, seeded, put, walled, wallSolids, Y, type Run } from './road';
import { GAPS, M, SOUP, STALLS, WAY, YARD } from './where';

const p = (along: number, across: number, turn = 0) => put(M, along, across, turn), thing = named(M), good = seeded(M);
/** the low wall at the rock's side, with the openings to the lunch line's yard and to the stairs */
export const WALL: readonly Run[] = [...[0, ...YARD.map((q) => q[1])].flatMap((from, i) => edgeOf(M, -HALF, from, YARD[i]?.[0] ?? GAPS.rock[0])), ...edgeOf(M, -HALF, GAPS.rock[1], M.LONG)];
/** the board over the road, and how wide it stands */ const GATE = [p(9, 0, 90), 8.5] as const;
const line = (along: number, up = 4.3): Quarter['lines'][number] => { const [a, b] = p(along, -3.6), [c, d] = p(along, 3.6); return [a, b, c, d, up]; };
export const QUARTER: Quarter = {
  plan: planOf('north-road', 3161, WAY), y: Y, ground: [], ends: [], rails: [...edgeOf(M, HALF, 0, GAPS.gorge[0]), ...edgeOf(M, HALF, GAPS.gorge[1], M.LONG + .8)],
  lamps: [...[1.6, 28, 40, 72, 106, 137].map((a) => p(a, -3.6, 180)), ...[1.6, 16, 28, 40, 56, 88, 122, 150].map((a) => p(a, 3.55))], lines: [line(28), line(40)],
  goods: [
    good('stall', STALLS[0], -3.9, 180, 12), good('stall', STALLS[1], 3.62, 0, 24), good('cart', 20, -3.1, 94, 7), good('gas', SOUP + 1.7, -3.6, 0, 4), good('gas', SOUP + 2.1, -3.55, 0, 5), good('crates', SOUP - 2, -3.5, 180, 9), good('basket', 63.6, -3.5, 0, 6), good('crates', 68.4, -3.5, 180, 3), good('carton', 110, 3.4, 20, 4),
    good('cart', 96, -3.2, 88, 15), good('pot', 48, 3.5, 0, 14), good('pot', 78, -3.6, 0, 18), good('pot', 94.6, 3.5, 0, 23), good('pot', 118, -3.6, 0, 31), good('pot', 133, 3.5, 0, 37), good('basket', 114.2, 3.4, 0, 11), good('cistern', 143, -3.2, 180, 5),
  ],
  benches: [p(45, 3.2, 180), p(82, 3.2, 180), p(128, 3.2, 180)], things: [thing('tea-counter', SOUP, -3, 180), thing('rice-jar', SOUP - 3, -3.5, 0), thing('hamper', 24, -3.4, 200), thing('jute-sack', 69.6, -3.5, 30), thing('loading-basket', 103, -3.3, 170), thing('back-basket', 59, 3.4, 10), thing('porters-board', 30.4, -3.3, 180)],
  more: ({ walls }) => { walled(walls, WALL); gateway(walls, GATE[0], GATE[1], ['to-station', 'hot-soup']); }, also: () => [...wallSolids(WALL), ...gatePosts(...GATE)],
};

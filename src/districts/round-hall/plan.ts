// The round hall under the main tower, once the station's booking hall: sixteen houses round its wall, a ring street of eight metres before them, the market between the pillars, and the old ticket
// offices under the stopped clock in the middle. Made out of this list (../quarter.ts).
import type { Trade } from '../../look/doors/fronts';
import type { V3 } from '../../look/parts/shape';
import type { Front } from '../../look/street/plan';
import type { Piece, Quarter } from '../quarter';
import { MID, PASSAGE, R, RAD, Y, along, on } from './where';

/** half a house's front */ const H = R.front * Math.tan(11.25 * RAD);
/** a house's front at that angle: from its left end to its right one, as one sees it from the hall */
const wall = (deg: number, from = -H, to = H): { left: readonly [number, number]; right: readonly [number, number] } => { const [x, z] = on(deg, R.front), a = deg * RAD, p = (v: number) => [x - Math.cos(a) * v, z + Math.sin(a) * v] as const; return { left: p(from), right: p(to) }; };
const HOUSES: readonly (readonly [deg: number, high: number, sells: readonly Trade[] | null, from?: number, to?: number])[] = [
  [0, 12, ['noodles', 'tea']], [22.5, 9, ['hardware', 'electric']], [45, 9, null], [67.5, 12, ['tailor', 'hardware']], [90, 9, ['herbs', 'tea']], [112.5, 9, ['cakes', 'fruit']], [135, 12, null], [157.5, 9, null],
  [180, 12, ['roast', 'noodles']], [-157.5, 9, ['fruit'], -H, 4], [-112.5, 9, ['tea', 'herbs']], [-90, 12, ['noodles', 'cakes']], [-67.5, 9, null], [-45, 9, ['tailor', 'electric']], [-22.5, 9, ['hardware', 'fruit']],
];
const FRONTS: readonly Front[] = HOUSES.map(([deg, high, sells, from = -H, to = H]) => ({
  id: `ring ${deg}`, ...wall(deg, from, to), foot: [Y, Y] as const, top: Y + high, deep: 3, corner: true as const, dark: true as const, ground: sells ? 'shops' as const : 'homes' as const, ...(sells ? { sells } : {}), doors: [{ id: `door ${deg}`, at: 1.1, y: Y + .03, wide: 1.2, high: 2.5, open: false }],
}));
/** the round floor in slices, each between two lines that follow its edge */
const edge = (side: 1 | -1) => (z: number): number => MID.x + side * Math.sqrt(Math.max(0, (R.front + .12) ** 2 - (z - MID.z) ** 2)), CUTS = [-29.4, -28.8, -27.6, -25.6, -22.5, -18, -12, -6, 0, 6, 12, 18, 22.5, 25.6, 27.6, 28.8, 29.4];
export const FLOOR: readonly Piece[] = CUTS.slice(1).map((z1, i): Piece => [edge(-1), edge(1), MID.z + CUTS[i]!, MID.z + z1]);
/** where the market's stalls stand, between two pillars, their fronts to the ring street */ export const STALLS = [22.5, 45, 67.5, 112.5, -22.5, -90, -112.5, 180] as const;
const way = [[...along(PASSAGE.end), PASSAGE.top, 3], [...along(PASSAGE.head), PASSAGE.top, 3, PASSAGE.steps], [...along(PASSAGE.foot), Y, 3], [...along(25), Y, 5], ...Array.from({ length: 16 }, (_, i) => [...on(-135 + (i + 1) * 22.5, 24.6), Y, 5])].map(([x, z, y, free, steps]) => ({ at: [x!, y!, z!] as V3, free: free!, ...(steps ? { steps } : {}) }));
const t = (name: Quarter['things'][number][0], deg: number, r: number, turn: number): Quarter['things'][number] => [name, ...on(deg, r), deg + turn];
const g = (name: Quarter['goods'][number][0], deg: number, r: number, turn: number, seed: number): Quarter['goods'][number] => [name, ...on(deg, r), deg + turn, seed];
export const BENCHES: Quarter['benches'] = [...[8, -8, 82, 98, 172].map((d) => [...on(d, 14.6), d] as const), ...[56, -34, -79].map((d) => [...on(d, 27.4), d + 180] as const)];
export const QUARTER: Quarter = {
  plan: { id: 'round-hall', seed: 1310, bare: true, way, yard: 3, fronts: FRONTS }, y: Y, ground: FLOOR, ends: [], rails: [], benches: BENCHES,
  lamps: [-150, -101, 101].map((d) => [...on(d, 27.6), d + 180] as const),
  // from pillar to pillar round the ring, and out to the houses
  lines: [...Array.from({ length: 8 }, (_, i) => { const a = 11.25 + i * 45; return [...on(a, 20.7), ...on(a + 22.5, 20.7), 4.7] as const; }), ...Array.from({ length: 8 }, (_, i) => { const a = 33.75 + i * 45; return [...on(a, 20.7), ...on(a + 11, 29.1), 5.2] as const; }).filter((_, i) => i % 2 === 1)],
  goods: [
    ...STALLS.map((d, i) => g('stall', d, 16.5, 0, 40 + i * 7)), ...STALLS.flatMap((d, i) => [g(i % 2 ? 'crates' : 'basket', d - 5.4, 17, 0, 15 + i), g(i % 3 ? 'basket' : 'carton', d + 5.6, 16.6, 30, 21 + i)]),
    ...[-168, -146, -124, -56, -11, 11, 33, 101, 124, 146].map((d, i) => g('pot', d, 28.2, 180, 61 + i * 5)), g('cart', 96, 27.2, 80, 9), g('cart', -28, 27, -86, 14), g('gas', -99, 28.4, 180, 6), g('gas', 8, 28.4, 180, 7),
  ],
  things: [t('porters-board', -121, 27.6, 180), t('platform-scale', 106, 17.4, 0), t('sling-stand', 118.6, 27.3, 180), t('jute-sack', 39.5, 17.2, 20), t('jute-sack', 38.2, 17, 70), t('rice-tub', -84.6, 17.6, 0), t('loading-basket', 73.6, 17.4, 10), t('citrus-crate', -17, 17.2, 0), t('greens-basket', -107, 17.3, 10), t('rope-coils', 151, 28, 90), t('hamper', -62, 28.2, 180)],
};

// East of the street of shut stalls: the lane of the radio repairers, a yard for drying where a house is missing, and a terrace that looks at the New Tower and the sea. The houses' walls are the
// city's own; what is ours is made out of this list (../quarter.ts). City metres.
import { gateRail } from './mail';
import type { Trade } from '../../look/doors/fronts';
import type { V3 } from '../../look/parts/shape';
import type { Front } from '../../look/street/plan';
import { at, beside, lineOf, type End, type Piece, type Quarter } from '../quarter';

export const Y = 250.1, SEA = 249.2;
/** the lane between the two rows; the terrace's houses; where the shut stalls' street ends; the cross street; the yard */
export const LANE = [17.2, 26.5] as const, ROW = 35.5, STALLS = 7, CROSS = [160.6, 170.2] as const, YARD = [199.1, 208.5] as const;
/** the terrace's outer edge, from the sea to the bridge of the New Tower */
export const RIM: readonly (readonly [x: number, z: number])[] = [[44.9, SEA], [44.9, 238.5], [43, 236], [43, 185], [41, 182.5], [41, 168.5], [39, 166.5], [39, 161], [37.2, 159], [37, 156.3]];
export const rim = lineOf(RIM);
/** the row between lane and terrace: the middle of each house (z) and its roof */
export const HOUSES: readonly (readonly [z: number, top: number])[] = [[175, 259.6], [184.6, 256.6], [194.2, 262.6], [213.4, 262.6], [223, 259.6], [232.6, 256.6], [242.2, 268.6]];
const BACKS: readonly (readonly [z: number, top: number])[] = [[175, 262.6], [184.6, 259.6], [194.2, 262.6], [203.8, 259.6], [213.4, 262.6], [223, 262.6], [232.6, 262.6], [242.2, 262.6]];
const H = 4.5, OUT = .03, foot = [Y, Y] as const;
const RADIOS: readonly (readonly Trade[] | null)[] = [['electric', 'hardware'], ['electric', 'electric'], null, ['hardware', 'electric'], null, ['electric', 'tea'], null], VIEW: readonly (readonly Trade[] | null)[] = [null, ['noodles', 'cakes'], ['fish', 'fruit'], null, ['tea', 'roast'], null, ['cakes', 'herbs']];
const door = (id: string, x: number) => ({ id: `radio ${id}`, at: x, y: Y + .03, wide: 1.2, high: 2.5, open: false });
const front = (id: string, left: readonly [number, number], right: readonly [number, number], top: number, deep: number, sells: readonly Trade[] | null, o: Partial<Front> = {}): Front => ({ id, left, right, foot, top, deep, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: [], ...o });
const FRONTS: readonly Front[] = [
  ...HOUSES.flatMap(([z, top], i) => [
    front(`view ${i}`, [ROW + OUT, z + H], [ROW + OUT, z - H], top, 9, VIEW[i]!, { doors: [door(`view ${i}`, i % 2 ? 7.7 : 1.3)] }), front(`radios ${i}`, [LANE[1] - OUT, z - H], [LANE[1] - OUT, z + H], top, 9, RADIOS[i]!, { doors: [door(`radios ${i}`, i % 2 ? 1.3 : 7.7)] }),
  ]),
  // the backs of the shut stalls: a hand before the city's wall
  ...BACKS.map(([z, top], i) => front(`backs ${i}`, [LANE[0] + .18, z + H], [LANE[0] + .18, z - H], top, .15, null, { doors: i % 3 === 1 ? [door(`backs ${i}`, 6.8)] : [], sides: false })),
];
const way = ([[35.6, 157.6, 2.2], [37, 162, 3], [38.6, 172, 4], [39.6, 190, 4], [40, 243, 4], [40, 248, 2.2], [21.85, 248, 2.2], [21.85, 243, 4], [21.85, 164, 4]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
/** the slanted house at the north, whose back and side look at the cross street and the lane: its corners */
const SLANT = { west: [17.98, 155.62], south: [21.98, 162.55], east: [34.62, 155.25] } as const;
const ENDS: readonly End[] = [
  { left: [ROW, 170.47], right: [LANE[1], 170.47], top: 259.6, sign: 'radio-repair' }, { left: [LANE[1], YARD[0] - .37], right: [ROW, YARD[0] - .37], top: 262.6, sign: 'freight' }, { left: [ROW, YARD[1] + .37], right: [LANE[1], YARD[1] + .37], top: 262.6, sign: 'store' }, { left: [LANE[1], 246.73], right: [ROW, 246.73], top: 262.6, sign: 'canteen' },
  { left: SLANT.south, right: SLANT.east, top: 262, sign: 'tea' }, { left: SLANT.west, right: SLANT.south, top: 262, sign: 'store' }, { left: [8, 160.33], right: [17.2, 160.33], top: 262.6, sign: 'barber' }, { left: [17.2, 170.47], right: [8, 170.47], top: 262.6, sign: 'radio-repair' },
];
/** x of the slanted house's back and of its side, at a z */ const back = (z: number): number => 21.98 + (162.55 - z) * (12.64 / 7.3), side = (z: number): number => 17.98 + (z - 155.62) * (4 / 6.93);
const lane = at(LANE[0]), row = at(ROW), stalls = at(STALLS);
const GROUND: readonly Piece[] = [
  ...beside(RIM, back, 156.3, 162.5, 'east'), [lane, side, 155.7, 162.5], ...beside(RIM, lane, 162.5, 170.5, 'east'), ...beside(RIM, row, 170.5, 246.7, 'east'), ...beside(RIM, stalls, 246.7, SEA, 'east'),
  [lane, at(LANE[1]), 170.5, 246.7], [at(LANE[1]), row, YARD[0] - .4, YARD[1] + .4], [stalls, lane, CROSS[0], CROSS[1]],
];
export const BENCHES: Quarter['benches'] = [[41.7, 188, 90], [41.4, 198, 90], [41.4, 227, 90], [29, 207.6, 180], [30, 247.05, 0], [18, 247.05, 0]];
export const QUARTER: Quarter = {
  plan: { id: 'radio-lane', seed: 7219, bare: true, way, yard: 3, fronts: FRONTS }, y: Y, ground: GROUND, ends: ENDS, benches: BENCHES,
  // from the bridge down the terrace to the corner, and along the sea to the shut stalls
  rails: [...[...RIM].reverse().slice(1).flatMap(([x, z], i) => { const [a, b] = [...RIM].reverse()[i]!; return gateRail(a, b, x, z); }), [RIM[0]![0], SEA, STALLS + .8, SEA]],
  lamps: [...[174, 191, 210, 229, 244].map((z) => [rim(z) - .5, z, -90] as const), [18.1, 196, 90], [25.8, 221, -90], [13, 247, 0]],
  lines: [[LANE[0] + .3, 178, LANE[1] - .1, 176.8, 5.2], [LANE[0] + .3, 193.6, LANE[1] - .1, 194.8, 5.4], [LANE[0] + .3, 216, LANE[1] - .1, 215, 5.2], [LANE[0] + .3, 235, LANE[1] - .1, 236, 5.4], [8.2, 160.9, 17, 169.9, 5], [17, 160.9, 8.2, 169.9, 5], [27, YARD[0], 35, YARD[1], 4.6]],
  goods: [
    ['stall', 11, 160.8, 0, 61], ['stall', 14.4, 160.8, 0, 68], ['stall', 12.8, 170, 180, 75], ['crates', 9.3, 169.6, 180, 15], ['crates', 16.4, 169.7, 180, 20], ['stall', 30.4, 169.9, 180, 83], ['carton', 28.1, 169.7, 30, 7], ['pot', 34.8, 169.9, 0, 61],
    ['cart', 25, 189.4, 0, 9], ['carton', 18, 187.2, 15, 8], ['carton', 18.1, 187.9, 50, 9], ['crates', 18, 189, 90, 17], ['gas', 25.9, 199.6, 0, 6], ['pot', 27.2, 200, 0, 66], ['pot', 34.9, 200, 0, 70], ['pot', 34.9, 207.9, 0, 74],
    ['pot', 36.2, 189.4, 0, 79], ['pot', 36.2, 218.2, 0, 83], ['pot', 36.2, 237.4, 0, 87], ['crates', 18, 239.6, 90, 23], ['basket', 27, 247, 0, 16], ['pot', 34.8, 247.05, 0, 90],
  ],
  things: [['hanging-balance', 32.9, 169.7, 180], ['back-basket', 26.2, 200.9, -90], ['loading-basket', 27.4, 206.9, 100], ['hamper', 28.2, 208, 180], ['jute-sack', 18.1, 212, 90], ['citrus-crate', 9.9, 169.8, 180], ['rice-jar', 36.1, 200, 0], ['market-banner', 24.6, 169.6, 200]],
};

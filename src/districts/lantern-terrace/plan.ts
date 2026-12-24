// West of the street of shut stalls: a terrace over the gorge, 90 m long, the tailors' lane behind it, a hall on four pillars between the two, and a cross street from there to the shut
// stalls. The houses' walls are the city's own; the shops, the paving and the railing are ours. City metres.
import type { V3 } from '../../look/parts/shape';
import type { Trade } from '../../look/doors/fronts';
import type { Front, StreetPlan } from '../../look/street/plan';
import { at, beside, lineOf, type End, type Piece, type Quarter } from '../quarter';
import { GAP, STANDS as HOIST } from '../lantern-hoist/where';
import { hall, posts } from './hall';

/** the paving, level with that of the shut stalls' street */ export const Y = 250.1;
/** where the paving ends in the south, over the sea: 0.8 m inside the city's edge (the shut stalls' street ends there too) */ export const SEA = 249.2;
/** the lane between the two rows; the terrace's houses; where the shut stalls' street begins */ export const LANE = [-24.5, -15.2] as const, ROW = -33.5, STALLS = -5;
/** the cross street, where a house of the city's went */ export const CROSS = [160.6, 170.2] as const;

/** the terrace's outer edge from the sea to the square's wall: x, z. The rock goes on for about 0.8 m outside it */
export const RIM: readonly (readonly [x: number, z: number])[] = [[-44.9, SEA], [-44.9, 238.5], [-43, 236], [-43, 185], [-41, 182.5], [-41, 168.5], [-39, 166.5], [-39, 160.5], [-37, 158.5], [-36.4, 154.2], [-35.2, 153.1]];
/** the paving's edge in the west, at that z */
export const rim = lineOf(RIM);

/** the row between the terrace and the lane: the middle of each house (z) and its roof. 9 m deep and wide. Where the last one stood is a small square over the sea */
export const HOUSES: readonly (readonly [z: number, top: number])[] = [[175, 259.6], [194.2, 259.6], [203.8, 256.6], [213.4, 265.6], [223, 259.6], [232.6, 268.6]];
/** and the lane's other side, whose houses belong to the shut stalls: only their backs are ours */
const BACKS: readonly (readonly [z: number, top: number])[] = [[155.8, 262.6], [175, 262.6], [184.6, 259.6], [194.2, 259.6], [203.8, 262.6], [213.4, 262.6], [223, 262.6], [232.6, 259.6], [242.2, 259.6]];
const H = 4.5, OUT = .03, foot = [Y, Y] as const;
const TERRACE: readonly (readonly Trade[] | null)[] = [['tea', 'cakes'], ['herbs', 'fruit'], null, ['tea', 'noodles'], null, ['roast', 'cakes']], TAILORS: readonly (readonly Trade[] | null)[] = [['tailor', 'coats'], ['tailor', 'hardware'], ['coats', 'tailor'], null, ['electric', 'tailor'], ['tailor', 'fruit']];
const door = (id: string, at: number) => ({ id: `lantern ${id}`, at, y: Y + .03, wide: 1.2, high: 2.5, open: false });
const front = (id: string, left: readonly [number, number], right: readonly [number, number], top: number, deep: number, sells: readonly Trade[] | null, o: Partial<Front> = {}): Front => ({ id, left, right, foot, top, deep, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: [], ...o });
export const FRONTS: readonly Front[] = [
  ...HOUSES.flatMap(([z, top], i) => [
    front(`terrace ${i}`, [ROW - OUT, z - H], [ROW - OUT, z + H], top, 9, TERRACE[i]!, { doors: [door(`terrace ${i}`, i % 2 ? 1.3 : 7.7)] }),
    front(`tailors ${i}`, [LANE[0] + OUT, z + H], [LANE[0] + OUT, z - H], top, 9, TAILORS[i]!, { doors: [door(`tailors ${i}`, i % 2 ? 7.7 : 1.3)] }),
  ]),
  // the backs of the shut stalls: a hand before the city's wall, for their windows have a depth of their own
  ...BACKS.map(([z, top], i) => front(`backs ${i}`, [LANE[1] - .18, z - H], [LANE[1] - .18, z + H], top, .15, null, { doors: i % 3 === 1 ? [door(`backs ${i}`, 2.2)] : [], sides: false })),
];
const way = ([[-31.8, 155.6, 3], [-35.9, 160, 4], [-36.9, 172, 4], [-38.4, 190, 4], [-38.4, 243, 4], [-38.4, 248, 2.2], [-19.9, 248, 2.2], [-19.9, 243, 4], [-19.9, 159, 4]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
/** the ends of the row, at the hall, at the yard where a house is missing, and over the sea: from its left to its right as one sees it, its roof, and the board on it */
const ENDS: readonly End[] = [
  { left: [LANE[0], 170.47], right: [ROW, 170.47], top: 259.6, sign: 'tea' }, { left: [ROW, 179.53], right: [LANE[0], 179.53], top: 259.6, sign: 'barber' }, { left: [LANE[0], 189.67], right: [ROW, 189.67], top: 259.6, sign: 'store' }, { left: [ROW, 237.13], right: [LANE[0], 237.13], top: 268.6, sign: 'canteen' },
  // the back and the side of the square's first house in the south, and both sides of the cross street
  { left: [-29, 158.03], right: [-15.25, 158.03], top: 259.4, sign: 'inn' }, { left: [-29.03, 151.9], right: [-29.03, 158], top: 259.4, sign: 'tea' }, { left: [-15.2, 160.33], right: [-6, 160.33], top: 262.6, sign: 'pawn' }, { left: [-6, 170.47], right: [-15.2, 170.47], top: 262.6, sign: 'goldsmith' },
];
/** the square's wall in the north, with the gate in it: x at a z */ export const wall = (z: number): number => -29 - (z - 151.7) / 1.3 * 6.4;
const PLAN: StreetPlan = { id: 'lantern-terrace', seed: 4411, bare: true, way, yard: 3, fronts: FRONTS };

/** lamps on posts at the rail and in the lane: x, z, and where the arm points (degrees, 0 to +z) */
const LAMPS: readonly (readonly [x: number, z: number, turn: number])[] = [...[173, 192, 209, 226, 243].map((z) => [rim(z) + .5, z, 90] as const), [-16, 200.6, -90], [-23.9, 228, 90], [-24.8, 243.6, 180], [-9, 247, 0]];
/** paper lanterns from wall to wall: x, z to x, z, and how high over the paving */
const LINES: readonly (readonly [ax: number, az: number, bx: number, bz: number, up: number])[] = [[LANE[0] + .1, 176, LANE[1] - .3, 177.4, 5.2], [LANE[0] + .1, 198, LANE[1] - .3, 196.8, 5.4], [LANE[0] + .1, 218, LANE[1] - .3, 219.2, 5.2], [LANE[0] + .1, 235.4, LANE[1] - .3, 236.6, 5.4], [-33.2, 237.4, -24.8, 246, 4.8], [-15, 160.9, -6.2, 169.9, 5], [-6.2, 160.9, -15, 169.9, 5]];
/** what stands about, out of the kit: part, x, z, turned by (degrees), and its seed. Its front is +z */
const GOODS: Quarter['goods'] = [
  // in the hall, along its north side, and along the cross street
  ['stall', -27.6, 159.9, 0, 5], ['stall', -24.4, 159.9, 0, 12], ['crates', -20.9, 159.4, 90, 3], ['basket', -31.2, 159.6, 0, 6], ['basket', -31.3, 158.9, 0, 11],
  ['stall', -13.2, 160.75, 0, 41], ['stall', -9.6, 160.75, 0, 47], ['stall', -11.4, 170, 180, 52], ['crates', -7.4, 169.7, 180, 8], ['carton', -14.6, 169.6, 20, 4],
  ['cart', -17.1, 188, 4, 6], ['crates', -23.8, 182.4, 90, 9], ['carton', -23.9, 183.4, 40, 2], ['gas', -33, 180.1, 0, 3], ['pot', -25, 180.2, 0, 14], ['pot', -33.1, 189.1, 0, 18], ['pot', -24.9, 189.1, 0, 23],
  ['pot', -34.1, 170.9, 0, 31], ['pot', -34.1, 199, 0, 37], ['pot', -34.1, 208.6, 0, 42], ['pot', -34.1, 227.8, 0, 46], ['crates', -16, 236.4, -90, 12], ['stall', -31.2, 237.6, 0, 57], ['stall', -27.4, 237.6, 0, 63], ['pot', -33, 246.2, 0, 51], ['pot', -25, 246.2, 0, 54],
];
/** benches at the rail (x, z, turn: he who sits looks along +z of it) */
export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[-39.4, 178, -90], [-41.4, 198, -90], [-41.4, 216, -90], [-41.4, 232, -90], [-30, 245.6, 0], [-13, 247.05, 0]];
/** the tea counter by the hall, and what else comes out of the porters' catalogue: name, x, z, turned by */
export const TEA = [-32, 168.6, -90] as const;
const THINGS: Quarter['things'] = [
  ['grain-bins', -20.6, 158.7, 0], ['loading-basket', -18.8, 158.8, 20], ['jute-sack', -17.9, 158.7, 0], ['rice-jar', -32.4, 158.9, 0], ['rice-jar', -31.8, 158.7, 40], ['hanging-balance', -22.3, 158.7, 0],
  ['hamper', -32.9, 169.9, 0], ['citrus-crate', -8.7, 169.8, 180], ['citrus-crate', -8.1, 169.8, 170], ['back-basket', -24, 181.9, 90], ['loading-basket', -32.8, 188.6, 60], ['jute-sack', -16.1, 211, 0],
];

const lane = at(LANE[1]), row = at(ROW), stalls = at(STALLS - .1);
const GROUND: readonly Piece[] = [
  [wall, at(-28.9), 151.75, 153.1], ...beside(RIM, (z) => (z < 154.2 ? -29.2 : -29), 153.1, 158.05), ...beside(RIM, lane, 158.05, 170.5), ...beside(RIM, row, 170.5, 246.7), ...beside(RIM, stalls, 246.7, SEA),
  [at(LANE[0]), lane, 170.5, 246.7], [row, at(LANE[0]), 179.5, 189.7], [row, at(LANE[0]), 237.1, 246.7], [lane, stalls, CROSS[0], CROSS[1]],
];
export const QUARTER: Quarter = {
  plan: PLAN, y: Y, ground: GROUND, ends: ENDS, lamps: LAMPS, lines: LINES, goods: GOODS, benches: BENCHES, things: [['tea-counter', TEA[0], TEA[1], TEA[2]], ...THINGS], more: hall, also: posts,
  // along the sea from the shut stalls to the corner, and from there up the gorge to the square's wall
  rails: [[STALLS - .8, SEA, RIM[0]![0], SEA], ...RIM.slice(1).map(([x, z], i) => [RIM[i]![0], RIM[i]![1], x, z] as const)
    // (open where the boards of the hoist from the round tower come in: ../lantern-hoist)
    .map((r) => (HOIST && r[1] > GAP[1] && r[3] <= GAP[0] ? [r[0], r[1], rim(GAP[1]), GAP[1]] as const : r))],
};

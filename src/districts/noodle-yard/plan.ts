// The noodle makers' yard: the houses round it, the paving, what stands about, and the lamps (../quarter.ts). What only it has is in where.ts and make.ts. City metres.
import type { Trade } from '../../look/doors/fronts';
import type { V3 } from '../../look/parts/shape';
import type { Front, StreetPlan } from '../../look/street/plan';
import { side, type House } from '../lantern-yard/where';
import { at, lineOf, type Piece, type Quarter } from '../quarter';
import { also, drawn } from './make';
import { HOUSES, WALL, Y } from './where';

const front = (id: string, h: House, of: 'n' | 'e' | 's' | 'w', sells: readonly Trade[] | null, doorAt: number | null, o: Partial<Front> = {}): Front => ({ id: `noodle ${id}`, ...side(h, of), foot: [Y, Y], top: h.top, deep: 3, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: doorAt === null ? [] : [{ id: `noodle door ${id}`, at: doorAt, y: Y + .03, wide: 1.2, high: 2.5, open: false }], corner: true, ...o });
const H = HOUSES, BARE = { ground: 'blank', tidy: true, plain: [0, 11.6] } as const satisfies Partial<Front>;
const FRONTS: readonly Front[] = [
  front('market north', H.market, 'n', ['noodles'], 8.4), front('market west', H.market, 'w', null, 4.4, { tidy: true }), front('kitchen north', H.kitchen, 'n', ['cakes'], 1.3), front('mid north', H.mid, 'n', null, 5.2), front('mid east', H.mid, 'e', ['noodles'], 1.2), front('mid south', H.mid, 's', null, null, BARE),
  front('north south', H.north, 's', ['hardware'], 7.2), front('north west', H.north, 'w', null, 6.6), front('north east', H.north, 'e', null, 2), front('far south', H.far, 's', null, null, BARE),
  front('tall east', H.tall, 'e', null, 6.8, { tidy: true }), front('tall south', H.tall, 's', ['tea'], 6.8), front('east east', H.east, 'e', null, 2, { tidy: true }), front('south north', H.south, 'n', ['herbs'], 1.4), front('south east', H.south, 'e', null, 4.8, { tidy: true }),
];
const way = ([[10.6, -103.2, 2], [18, -106, 3], [26.6, -107.4, 4], [31.6, -101.7, 1.3], [38.6, -101.4, 1.4], [44.6, -101.4, 1.6], [50, -101.2, 1.6], [51.4, -94.2, 1.4], [48.6, -90, 1.2], [44.9, -84.6, 1], [44.2, -78.4, 1.6], [47.2, -71.6, 1.4], [49.6, -76.4, 3], [53.4, -71.6, 3], [51, -64.6, 2.6]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PLAN: StreetPlan = { id: 'noodle-yard', seed: 3719, bare: true, way, yard: 3, fronts: FRONTS };
/** the round tower's foot (a hand under it) and the arches' wall */
const tower = lineOf([[8, -95], [8, -109], [15.6, -112.1], [22.2, -117], [23.4, -118.4]]), wall = lineOf([...WALL].reverse().map(([x, z]) => [x + .3, z] as const));
const GROUND: readonly Piece[] = [
  // from the market's northern quay along the round tower
  [at(32.6), at(35.3), -118.4, -112.4], [at(8), at(13.6), -99.2, -95.2], [tower, at(32.6), -118.4, -103.2], [at(8), at(43.4), -103.2, -99.2],
  // the curtains, and the makers' own yard
  [at(40.6), at(55.6), -110.6, -103.2], [at(43.4), at(55.6), -103.2, -98.6], [at(45.8), at(56.4), -98.6, -94.2], [at(45.8), wall, -94.2, -87.6],
  // behind the shadow players' eastern houses, and through to the carousel
  [at(35), at(45.8), -91.9, -89], [at(43.2), wall, -87.6, -80], [lineOf([[36.3, -67.6], [38.7, -71.2], [36.8, -80]]), wall, -80, -67.6], [at(47), at(55.4), -67.6, -62],
];
const LAMPS: Quarter['lamps'] = [[9.4, -96, 90], [33.4, -100.4, 0], [47.4, -100.2, 0], [50.4, -88.3, 0], [44.2, -79.4, 0], [55, -70, -90], [48.2, -66.4, 90]];
const GOODS: Quarter['goods'] = [
  ['stall', 14.2, -101.9, 174, 411], ['crates', 10, -98, 90, 31], ['basket', 11.4, -96.6, 0, 8], ['cart', 21, -110.4, 60, 9], ['pot', 31.4, -105, 0, 52], ['crates', 31.2, -116.4, 0, 33], ['carton', 33.6, -115.4, 20, 5],
  ['basket', 48.4, -99.9, 0, 12], ['gas', 55, -97, 0, 6], ['basket', 48, -95.6, 0, 14], ['basket', 48.6, -96.4, 0, 16], ['pot', 46.4, -80.2, 0, 53], ['stall', 41.2, -69.8, 4, 412], ['crates', 54.4, -78.8, 100, 35], ['carton', 53.6, -66.4, 0, 6], ['pot', 48.3, -62.6, 0, 55],
];
const THINGS: Quarter['things'] = [['jute-sack', 49.3, -99.2, 0], ['jute-sack', 49.9, -99.3, 40], ['hamper', 47.7, -92.2, 0], ['rice-jar', 47, -93.9, 0], ['rice-jar', 47, -94.7, 0], ['loading-basket', 33.2, -107.4, 0], ['jute-sack', 23.4, -108.6, 20], ['hamper', 39.9, -76.6, 0], ['back-basket', 56.2, -69.4, 0]];
export const BENCHES: Quarter['benches'] = [[38.4, -99.7, 174], [19.4, -109.4, 32], [47.2, -86.2, 102]];
export const QUARTER: Quarter = { plan: PLAN, y: Y, ground: GROUND, rails: [], ends: [], lamps: LAMPS, lines: [[13.2, -101.8, 16.4, -111.2, 4.6], [24.6, -100.4, 32, -108.4, 4.4], [47, -92, 57, -92.6, 4.2], [43.6, -82, 47, -82, 4], [47.2, -66, 55.2, -64, 4.2]], goods: GOODS, benches: BENCHES, things: THINGS, more: drawn, also };

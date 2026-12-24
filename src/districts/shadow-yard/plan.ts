// The shadow players' yards: the houses round them, the paving, what stands about, and the lamps (../quarter.ts). What only they have is in where.ts, make.ts, puppets.ts and sheet.ts. City metres.
import type { Trade } from '../../look/doors/fronts';
import type { V3 } from '../../look/parts/shape';
import type { Front, StreetPlan } from '../../look/street/plan';
import { side, type House } from '../lantern-yard/where';
import { at, lineOf, type Piece, type Quarter } from '../quarter';
import { also, drawn } from './make';
import { HOUSES, ROWS, Y } from './where';

const door = (id: string, x: number) => ({ id: `shadow door ${id}`, at: x, y: Y + .03, wide: 1.2, high: 2.5, open: false });
const front = (id: string, h: House, of: 'n' | 'e' | 's' | 'w', sells: readonly Trade[] | null, doorAt: number | null, o: Partial<Front> = {}): Front => ({ id: `shadow ${id}`, ...side(h, of), foot: [Y, Y], top: h.top, deep: 3, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: doorAt === null ? [] : [door(id, doorAt)], corner: true, ...o });
const H = HOUSES, /** nothing hangs there: a sheet is before it */ BARE = { ground: 'blank', tidy: true, plain: [0, 11.6] } as const satisfies Partial<Front>;
const FRONTS: readonly Front[] = [
  front('play north', H.play, 'n', null, null, BARE), front('play south', H.play, 's', null, null, BARE), front('play west', H.play, 'w', null, 1.4, { tidy: true }), front('play east', H.play, 'e', null, 5, { tidy: true }),
  front('river south', H.river, 's', ['tea'], 9.2), front('west north', H.west, 'n', ['noodles'], 1.3), front('west east', H.west, 'e', null, 6.2, { tidy: true }), front('north', H.north, 's', ['cakes'], 1.3), front('kitchen', H.kitchen, 's', ['roast'], 8.4), front('tall', H.tall, 'w', null, 1.4),
  front('east north', H.east, 'n', ['tea', 'hardware'], 10.2), front('east west', H.east, 'w', null, 6.8, { tidy: true }), front('east south', H.east, 's', ['hardware'], 10.2), front('low', H.low, 'n', ['tailor'], 9.6), front('corner', H.corner, 'n', ['herbs'], 1.4),
];
const way = ([[4.6, -83.6, 2.6], [10.4, -84.4, 1.6], [13.2, -89.6, 1.4], [19.7, -90.2, 1], [25.4, -88.4, 1.4], [30.6, -85.4, 2], [26.4, -82.6, 1.2], [26.6, -78, 1], [25.9, -73.6, 1.2], [25.9, -69.2, 1.4], [31.4, -68.8, 1], [25.6, -68.6, 1.4], [20, -69.8, 2.4], [12.8, -68, 2], [12.8, -73.6, 1], [12.9, -78, 1], [12.6, -82, 1]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PLAN: StreetPlan = { id: 'shadow-yard', seed: 9127, bare: true, way, yard: 3, fronts: FRONTS };
const west = lineOf([[9.1, -63], [11.2, -72.4]]), east = lineOf([[35.4, -66.2], [38.7, -71.2]]);
/** (a hand on under the houses: their feet stand on it) */
const GROUND: readonly Piece[] = [
  [at(8), at(25.2), -95.6, -92.6], [at(8), at(35.5), -92.6, -86.9], [at(3.4), at(35.5), -86.9, -80.4], [at(11.2), at(37.2), -80.4, -75], [west, east, -75, -66.2], [west, at(26), -66.2, -62.9],
];
const LAMPS: Quarter['lamps'] = [[8.9, -86.2, 0], [33.9, -81.9, 180], [11.8, -73.2, 90], [27.4, -67.3, 180]];
const GOODS: Quarter['goods'] = [
  ['stall', 16.8, -92.3, -6, 241], ['stall', 20.2, -92.05, -6, 246], ['basket', 13.6, -92.2, 0, 6], ['carton', 22.6, -90.9, 20, 2], ['pot', 9.6, -86.4, 0, 14], ['crates', 34.7, -83.2, -90, 9], ['carton', 34.5, -87.9, 40, 5], ['gas', 27.4, -81.1, 0, 3], ['cart', 6.4, -81.9, 82, 5],
  ['pot', 25.2, -74.5, 0, 22], ['crates', 11.9, -64.1, 0, 12], ['basket', 13, -63.9, 0, 11], ['pot', 23.6, -67.2, 0, 31],
];
const SEATS: Quarter['benches'] = [[16.2, -64, 180], [33.3, -67.4, 172]];
export const BENCHES: Quarter['benches'] = [...ROWS, ...SEATS];
const THINGS: Quarter['things'] = [['hamper', 14.4, -83, 0], ['loading-basket', 28.8, -80.6, 0], ['rice-jar', 9.4, -81, 0], ['jute-sack', 33.4, -90.8, 0], ['back-basket', 26, -92, 30], ['rope-coils', 13.4, -84.6, 40], ['hamper', 33.2, -71, 0]];
export const QUARTER: Quarter = { plan: PLAN, y: Y, ground: GROUND, rails: [], ends: [], lamps: LAMPS, lines: [], goods: GOODS, benches: BENCHES, things: THINGS, more: drawn, also };

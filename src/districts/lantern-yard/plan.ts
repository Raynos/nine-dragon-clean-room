// The lantern makers' yards: the houses round them, the paving, what stands about, and the lamps (../quarter.ts). What only they have is in where.ts and make.ts. City metres.
import type { Trade } from '../../look/doors/fronts';
import type { V3 } from '../../look/parts/shape';
import type { Front, StreetPlan } from '../../look/street/plan';
import { at, lineOf, type Piece, type Quarter } from '../quarter';
import { also, drawn } from './make';
import { HOUSES, Y, side, tower, type House } from './where';

const door = (id: string, x: number) => ({ id: `lantern door ${id}`, at: x, y: Y + .03, wide: 1.2, high: 2.5, open: false });
const front = (id: string, h: House, of: 'n' | 'e' | 's' | 'w', sells: readonly Trade[] | null, doorAt: number, o: Partial<Front> = {}): Front => ({ id: `lantern ${id}`, ...side(h, of), foot: [Y, Y], top: h.top, deep: 3, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: [door(id, doorAt)], corner: true, ...o });
const H = HOUSES;
const FRONTS: readonly Front[] = [
  front('gate west', H.north, 'e', ['tea'], 8.2), front('gate east', H.corner, 'w', ['hardware'], 1.2), front('north', H.north, 's', ['cakes', 'hardware'], 11.6), front('dyers', H.corner, 's', ['tailor'], 8.8),
  front('middle north', H.middle, 'n', ['noodles'], 1.3), front('middle east', H.middle, 'e', null, 1.4), front('middle south', H.middle, 's', ['tea'], 8.2), front('middle west', H.middle, 'w', ['hardware'], 1.3),
  front('west', H.west, 'e', null, 3.1, { tidy: true }), front('west south', H.west, 's', null, 8.1), front('south north', H.south, 'n', ['herbs'], 7), front('south east', H.south, 'e', null, 6.6, { tidy: true }), front('east', H.east, 'w', ['tailor'], 1.2),
];
const way = ([[-2.8, -76.2, 3], [-2.8, -68, 2], [-7.4, -66.35, 1], [-13, -65.4, 2], [-18.9, -62.4, 1.6], [-19, -59.6, 1.4], [-23.6, -59.4, 1], [-19, -59.4, 1.2], [-12.5, -58, 2.4], [-12.5, -48, 2.4], [-7, -50.6, 2.4], [3, -54.6, 2.4], [5.2, -60, 3], [5, -65, 2], [-1, -67, 1.4]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PLAN: StreetPlan = { id: 'lantern-yard', seed: 7351, bare: true, way, yard: 3, fronts: FRONTS };

const west = lineOf([[-25.9, -56.9], [-30.4, -61.1]]), east = lineOf([[9.1, -63], [11.2, -72.4]]);
/** (a hand on under the houses: their feet stand on it) */
const GROUND: readonly Piece[] = [
  [at(-6.95), at(1.8), -76.9, -72.4], [at(-20.8), east, -72.4, -61.2], [west, at(9.1), -61.2, -56.9], [at(-19.6), at(9.1), -56.9, -50.4], [at(-16.4), at(9.1), -50.4, -47],
  // before the tower's round foot, in strips
  ...[-14.8, -13, -11, -9, -7, -4.5].map((x, i, all): Piece => { const from = i ? all[i - 1]! : -16.4; return [at(from), at(x), -47, tower((from + x) / 2) + .3]; }),
];
const LAMPS: Quarter['lamps'] = [[-6, -71.6, 90], [-19.9, -67, 45], [-8.6, -57.6, -90], [8.4, -55.8, -90], [-4.6, -55.7, 0]];
const GOODS: Quarter['goods'] = [
  ['cart', -4.9, -74.6, 8, 5], ['cart', -.6, -70.2, -172, 9], ['basket', .5, -72.4, 0, 6], ['carton', -5.6, -69.2, 30, 2], ['carton', -5.5, -68.7, 70, 7], ['stall', -19.6, -58.5, 180, 211], ['pot', -8.9, -63.6, 0, 14], ['crates', -20.2, -60.6, 90, 8],
  ['gas', 1.9, -63.4, 0, 3], ['pot', 1.7, -58.6, 0, 18], ['crates', 8.5, -53.4, -90, 12], ['basket', 8.4, -52.2, 0, 11], ['pot', -7.4, -55.6, 0, 22], ['carton', -15.9, -46, 15, 5],
];
export const BENCHES: Quarter['benches'] = [[-4.4, -65.12, 176], [-8.55, -59.2, -86], [2.2, -60.4, 94], [-10.2, -46.6, 180]];
const THINGS: Quarter['things'] = [['hamper', -10.2, -67.05, 0], ['loading-basket', -19.9, -57.7, 20], ['rice-jar', 1.9, -70.6, 0], ['rice-jar', 2.4, -71, 0], ['rice-tub', 4.4, -68.2, 0], ['jute-sack', 8.5, -70.8, 0], ['back-basket', -13.4, -66.6, 30], ['rope-coils', -15, -58.5, 40], ['hamper', 7.6, -48.4, 90]];
export const QUARTER: Quarter = { plan: PLAN, y: Y, ground: GROUND, rails: [], ends: [], lamps: LAMPS, lines: [], goods: GOODS, benches: BENCHES, things: THINGS, more: drawn, also };
/** out of the kite makers' catalogue, for they split the same cane: name, x, z, turn */
export const CANES = [['splits-bundle', -13.6, -61.2, 40], ['splits-bundle', -13.4, -61.7, 52], ['spool-rack', -19.6, -66.5, 0], ['paper-line', 7.4, -61, 80], ['paper-line', 6.9, -58.6, 95], ['kite-bench', -16.8, -64.6, 20], ['splits-bundle', -10, -52, 88]] as const;

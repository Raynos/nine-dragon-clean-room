// The sailmakers' yard: the houses round it, the paving, what stands about, and the lamps (../quarter.ts). What only it has is in where.ts and make.ts. City metres.
import type { Trade } from '../../look/doors/fronts';
import type { V3 } from '../../look/parts/shape';
import type { Front, StreetPlan } from '../../look/street/plan';
import { side, type House } from '../lantern-yard/where';
import { at, lineOf, type Piece, type Quarter } from '../quarter';
import { also, drawn } from './make';
import { FOOT, HOUSES, Y } from './where';

const front = (id: string, h: House, of: 'n' | 'e' | 's' | 'w', sells: readonly Trade[] | null, doorAt: number | null, o: Partial<Front> = {}): Front => ({ id: `sail ${id}`, ...side(h, of), foot: [Y, Y], top: h.top, deep: 3, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: doorAt === null ? [] : [{ id: `sail door ${id}`, at: doorAt, y: Y + .03, wide: 1.2, high: 2.5, open: false }], corner: true, ...o });
const H = HOUSES;
const FRONTS: readonly Front[] = [
  front('inn east', H.inn, 'e', null, 5.4), front('laundry east', H.laundry, 'e', null, 7), front('back south', H.back, 's', null, 6.4), front('loft south', H.loft, 's', ['tailor'], 8),
  front('store south', H.store, 's', ['hardware', 'tailor'], 9.2), front('store west', H.store, 'w', null, 1.4), front('tall south', H.tall, 's', ['tea'], 7.4), front('tall west', H.tall, 'w', null, null, { tidy: true }), front('corner west', H.corner, 'w', null, 1.6),
];
const way = ([[-23.4, -176, 2], [-17.4, -178.4, 2], [-12.4, -179.6, 1.6], [-5, -177, 2], [1, -176.6, 1.6], [6.4, -176, 1.4], [12, -176.6, 2], [18, -175, 2.4], [24.4, -175, 3], [25.6, -167.6, 2]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PLAN: StreetPlan = { id: 'sail-yard', seed: 5531, bare: true, way, yard: 3, fronts: FRONTS };
/** the round tower's foot, a hand under it, on both sides of its northernmost corner: from the largest z to the smallest */
const west = lineOf(FOOT.slice(0, 4).map(([x, z]) => [x + .1, z + .2] as const)), east = lineOf([...FOOT.slice(3)].reverse().map(([x, z]) => [x - .1, z + .2] as const));
const GROUND: readonly Piece[] = [
  [at(-25.4), west, -171.5, -164], [east, at(30.6), -171.5, -162.6], [at(-25.4), at(29.2), -179.8, -171.5], [at(-21.9), at(29.2), -187.6, -179.8], [at(-21.9), at(-14), -191.6, -187.6], [at(-5.2), at(5.8), -188.8, -187.6],
];
const LAMPS: Quarter['lamps'] = [[-22, -179.2, 0], [-14.6, -170.2, 180], [-.6, -173.2, 180], [8.6, -179.4, 0], [26.4, -180.4, 0], [24.6, -166, 200]];
const GOODS: Quarter['goods'] = [
  ['stall', -2.4, -185.8, -4, 501], ['crates', -19.8, -189.4, 0, 61], ['carton', -17.2, -190.4, 20, 7], ['basket', -13.6, -186.4, 0, 21], ['pot', -22.6, -166, 0, 62], ['cart', 2.2, -185.4, 80, 11], ['crates', 27.4, -165, 90, 63], ['pot', 16.8, -179.6, 0, 64], ['basket', 15.4, -179.8, 0, 22], ['gas', 27.6, -181, 0, 8], ['crates', 27.8, -172.4, 90, 65],
];
const THINGS: Quarter['things'] = [['rope-coils', -7.4, -180, 20], ['rope-coils', 4.2, -181, 0], ['rope-coils', 17.6, -181.2, 60], ['hamper', -15.4, -173.2, 10], ['loading-basket', -8, -172.8, 40], ['rice-jar', -23.4, -170.8, 0], ['jute-sack', -16.4, -170.4, 30], ['back-basket', 22.8, -181.2, 0]];
export const BENCHES: Quarter['benches'] = [[-12.6, -172.9, 188], [-10.6, -177, 8], [.8, -173.8, 180], [22.4, -181.2, 0]];
export const QUARTER: Quarter = { plan: PLAN, y: Y, ground: GROUND, rails: [], ends: [], lamps: LAMPS, lines: [[-21, -181, -14.2, -188.6, 4.6], [-4.8, -188.6, 5.4, -186.4, 4.4], [16.4, -182, 19.4, -184, 4.2]], goods: GOODS, benches: BENCHES, things: THINGS, more: drawn, also };

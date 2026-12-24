// The carousel yard: the houses round it, the paving, what stands about, and the lamps (../quarter.ts). What only it has is in where.ts, make.ts, round.ts, animals.ts and music.ts. City metres.
import type { Trade } from '../../look/doors/fronts';
import type { V3 } from '../../look/parts/shape';
import type { Front, StreetPlan } from '../../look/street/plan';
import { side, type House } from '../lantern-yard/where';
import { at, type Piece, type Quarter } from '../quarter';
import { also, drawnThings } from './make';
import { BENCHES, HOUSES, Y } from './where';

const front = (id: string, h: House, of: 'n' | 'e' | 's' | 'w', sells: readonly Trade[] | null, doorAt: number | null, o: Partial<Front> = {}): Front => ({ id: `carousel ${id}`, ...side(h, of), foot: [Y, Y], top: h.top, deep: 3, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: doorAt === null ? [] : [{ id: `carousel door ${id}`, at: doorAt, y: Y + .03, wide: 1.2, high: 2.5, open: false }], corner: true, ...o });
const H = HOUSES, FRONTS: readonly Front[] = [
  front('corner south', H.corner, 's', ['cakes', 'tea'], 10), front('corner east', H.corner, 'e', null, 5.8, { tidy: true }), front('low south', H.low, 's', ['tailor', 'cakes'], 9.6), front('low west', H.low, 'w', null, 4.6, { tidy: true }), front('east south', H.east, 's', ['noodles'], 1.2),
  front('south north', H.south, 'n', ['tea'], 7.2), front('south west', H.south, 'w', null, 1.4, { tidy: true }), front('last north', H.last, 'n', ['roast'], 9.6),
];
const way = ([[22.4, -62.6, 1.6], [22.4, -57.6, 2], [22.3, -53.6, 1.6], [17.6, -52.4, 2.4], [10.6, -51, 2.6], [18, -48.6, 2], [24.6, -45.2, 1.4], [33.6, -45.6, 1.4], [38, -48.6, 2], [47, -50.6, 4], [51.6, -53, 3], [46, -56.6, 3], [37.8, -57.4, 1.4]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PLAN: StreetPlan = { id: 'carousel-yard', seed: 6143, bare: true, way, yard: 3, fronts: FRONTS };
/** the great tower's foot stands in the south: the paving goes under it */ const foot = (z: number): number => 2 + Math.sqrt(Math.max(0, 50.9 ** 2 - (3.9 - z) ** 2)) - 1.6;
const GROUND: readonly Piece[] = [[at(20.3), at(25.4), -63.2, -60.4], [at(20.3), at(55), -60.4, -55.3], [at(47), at(55), -62, -60.4], [at(9), at(55), -55.3, -47], [foot, at(55), -47, -43], [foot, at(38.6), -43, -40.4]];
const LAMPS: Quarter['lamps'] = [[21.3, -58.9, 90], [12.2, -47.6, 0], [45.8, -47.6, 180], [49.9, -59.2, 0], [36.8, -44.6, -90]];
const GOODS: Quarter['goods'] = [
  ['stall', 44.6, -60.9, 4, 301], ['stall', 48.6, -60.7, 4, 306], ['pot', 21, -61.7, 0, 41], ['pot', 23.9, -59.6, 0, 44], ['crates', 54, -57.3, -90, 21], ['carton', 54.1, -55.9, 30, 4], ['basket', 54.1, -58.2, 0, 9], ['cart', 11.9, -54.2, 0, 7], ['gas', 46.8, -60.6, 0, 5], ['pot', 36.6, -42.8, 0, 47], ['basket', 16.2, -54.4, 0, 15],
];
const THINGS: Quarter['things'] = [['hamper', 50.6, -45.2, -20], ['rice-jar', 24.8, -49.2, 0], ['rope-coils', 13.6, -54.4, 40], ['jute-sack', 30, -43.4, 0], ['loading-basket', 48.2, -45, 0]];
export const QUARTER: Quarter = { plan: PLAN, y: Y, ground: GROUND, rails: [], ends: [], lamps: LAMPS, lines: [], goods: GOODS, benches: BENCHES, things: THINGS, more: drawnThings, also };

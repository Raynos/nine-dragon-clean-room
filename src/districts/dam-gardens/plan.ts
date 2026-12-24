// The gardens behind the dam (D3, Kitchen Line): on the rock between the north road and the houses, and on the field over the water. As a list out of which ../quarter.ts makes the paving, the
// rail, the lamps and what stands about; the beds, the runs of the hens, the roof over the card tables and the tree are grown.ts's.
import type { Solid } from '../../core/place';
import { KINDS, thing, type RoofRow } from '../../zone/city/roofs';
import { planOf } from '../north-road/road';
import { at, beside, lineOf, type Piece, type Quarter } from '../quarter';
import { DROP, EAST, GATE, HOUSES, LANE, NORTH, RIM, RUNS, SOUTH, TERRACE, WAY, Y } from './where';

const W0 = WAY.x - WAY.half, W1 = WAY.x + WAY.half, rim = [...RIM];
/** where the outside stair of the houses comes down */ const STAIR = [-218.6, -212.4] as const;
/** paved with slabs */
export const PAVED: readonly Piece[] = [
  [at(GATE.x), at(W0), GATE.z[0], GATE.z[1]], [at(W0), at(W1), TERRACE, SOUTH], [at(LANE), at(HOUSES), -225.6, SOUTH], ...beside(rim, at(110.5), NORTH, TERRACE),
  ...([[-181.6, SOUTH], [-204, -201.6], STAIR, [-225.6, -223.2]] as const).map(([a, b]): Piece => [at(W1), at(LANE), a, b]), [at(W1), at(EAST), -234.4, -232.2],
];
/** earth: beside the way, between the beds, and the hens' runs */
export const EARTH: readonly Piece[] = [
  ...beside(rim, at(W0), GATE.z[1], SOUTH), ...beside(rim, at(W0), -226, GATE.z[0]), ...([[-201.6, -181.6], [-212.4, -204], [-223.2, -218.6]] as const).map(([a, b]): Piece => [at(W1), at(LANE), a, b]),
  [at(W1), at(EAST), -232.2, -225.6], [at(W1), at(EAST), TERRACE, -234.4], [at(110.5), at(EAST), NORTH, TERRACE],
];
/** the grass under the pine */ export const GRASS: readonly Piece[] = beside(rim, at(W0), TERRACE, -226);

export type Crop = 'cabbage' | 'leek' | 'beans' | 'melon' | 'chilli' | 'bare';
/** a bed: its middle, how it is turned, how long and how deep, and what grows in it */ export interface Bed { x: number; z: number; long: number; deep: number; crop: Crop }
const KIND: readonly Crop[] = ['cabbage', 'leek', 'chilli', 'cabbage', 'beans', 'melon', 'leek', 'bare', 'cabbage', 'chilli', 'beans', 'leek'], row = (x: number, long: number, zs: readonly number[], n: number): Bed[] => zs.map((z, i) => ({ x, z, long, deep: 1.25, crop: KIND[(i * 5 + n) % KIND.length]! }));
export const BEDS: readonly Bed[] = [
  ...row(103.05, 4, [-183.1, -185.2, -187.3, -189.4, -191.5, -193.6, -195.7, -197.8, -199.9], 0), ...row(103.05, 4, [-205.7, -207.8, -209.9], 4), ...row(103.05, 4, [-220.9], 2), ...row(93.4, 4.6, [-220, -222.3, -224.6], 7),
  ...([[103.1, 4.9], [109.2, 4.9], [114.6, 3.6]] as const).flatMap(([x, long], i) => [...row(x, long, [-226.9, -229, -231], 3 + i * 4), ...row(x, long, [-235.7, -237.8], 8 + i * 5)]),
];
/** the roof over the card tables; each table's middle, and the four stools round it at that far */
export const ROOF = { x: 104.2, z: -244.4, hx: 3.5, hz: 2.5, high: 2.75 } as const, TABLES = [[102.4, -244.4], [106, -244.4]] as const, AWAY = .86;
export const stool = (t: number, k: number): readonly [x: number, z: number, deg: number] => { const a = 45 + k * 90 + t * 9, q = a * Math.PI / 180; return [TABLES[t]![0] + Math.sin(q) * AWAY, TABLES[t]![1] + Math.cos(q) * AWAY, a + 180]; };
/** the pine over the water, and the coops */ export const PINE = [93.2, -234.4] as const, COOPS = [[93.6, -198.2, 90], [113.4, -242.6, 0], [116.6, -242.6, 0]] as const;
/** sheds and the like, out of the plain roofs' own kinds: kind, x, z, turn, number */
const SHEDS = [['hut', 94.4, -192.9, 90, 5], ['tank', 95.2, -180.9, 0, 8], ['pavilion', 93.7, -244.4, 6, 3], ['arbour', 118.2, -229.2, 90, 6], ['loft', 95.4, -207.4, 90, 11], ['washing', 118.4, -236.9, 90, 4]] as const;
export const ROWS: readonly RoofRow[] = SHEDS.map(([kind, x, z, turn, no]) => [KINDS.findIndex((k) => k.name === kind), x, Y, z, turn, no] as unknown as RoofRow);

const box = (x: number, z: number, hx: number, hz: number, high: number, y = Y): Solid => ({ tone: 'wall', x, y: y + high / 2, z, hx, hy: high / 2, hz });
/** the fence of a run: its sides as [x0, z0, x1, z1], with a gap of 1.3 m for the gate */ export const FENCE = .95;
export const fences = RUNS.flatMap(({ x0, x1, z0, z1 }, i): (readonly [number, number, number, number])[] => { const m = (z0 + z1) / 2, k = i ? x0 : x1, far = i ? x1 : x0; return [[x0, z0, x1, z0], [x0, z1, x1, z1], [far, z0, far, z1], [k, z0, k, m - .65], [k, m + .65, k, z1]]; });
const solids = (): Solid[] => [
  ...BEDS.map((b) => box(b.x, b.z, b.long / 2, b.deep / 2, b.crop === 'beans' ? 1.7 : .3)), ...fences.map(([a, b, c, d]) => box((a + c) / 2, (b + d) / 2, Math.abs(c - a) / 2 + .04, Math.abs(d - b) / 2 + .04, FENCE)),
  ...ROWS.flatMap((r) => thing(r, () => 0)).map(({ paint: _, of: __, ...q }) => q as Solid), ...TABLES.map(([x, z]) => box(x, z, .42, .42, .77)), ...[-1, 1].flatMap((i) => [-1, 1].map((j) => box(ROOF.x + i * (ROOF.hx - .25), ROOF.z + j * (ROOF.hz - .25), .08, .08, ROOF.high))),
  { ...box(ROOF.x, ROOF.z, ROOF.hx, ROOF.hz, .1, Y + ROOF.high) }, box(PINE[0], PINE[1], .3, .3, 4), ...COOPS.map(([x, z, t]) => box(x, z, t ? .5 : .66, t ? .66 : .5, .9)), box(101.6, SOUTH - .3 + .65, 6.6, .3, 1.3),
];

const rails = DROP.slice(1).map((b, i) => [...DROP[i]!, ...b] as const);
export const QUARTER: Quarter = {
  plan: planOf('dam-gardens', 3310, [[WAY.x, SOUTH], [WAY.x, -200], [WAY.x, -220], [WAY.x, TERRACE]], 1.6), y: Y, ground: PAVED, bare: [...EARTH, ...GRASS], ends: [], rails,
  lamps: [[96.9, -189.5, 90], [100.7, -204.4, 0], [96.9, -212.6, 90], [100.75, -225.9, -90], [111.9, -234.7, 0], [97.4, -240.6, 180], [109.6, -240.7, 180], [105.4, -181.9, -90], [106.15, -229.6, 90], [112.2, -236.9, -90]],
  lines: [[100.75, -225.9, 106.15, -229.6, 3.7], [106.15, -229.6, 111.9, -234.7, 3.7], [100.7, -204.4, 108.3, -204, 3.9], [96.4, -243.6, 100.8, -243.6, 2.9], [107.7, -243, 111.6, -241.2, 2.9], [100.9, -181.8, 108.3, -181.6, 3.9]],
  goods: [['basket', 100.9, -211.6, 20, 6], ['crates', 96.4, -190.2, 90, 9], ['pot', 96.7, -205.2, 0, 14], ['pot', 101, -219, 0, 23], ['pot', 110, -247.4, 0, 31], ['pot', 101.2, -247.4, 0, 37], ['basket', 111.4, -231.6, 0, 11], ['crates', 111.4, -238.6, 90, 4]],
  benches: [[88.9, -233.4, -98], [90.3, -238.4, -110], [96.4, -183.4, 90], [104.2, -247.4, 180]], things: [['loading-basket', 101.5, -222.5, 30], ['back-basket', 96.6, -221, 80], ['hamper', 111.8, -227.2, 10], ['jute-sack', 96.4, -195.6, 20]],
  also: solids,
};
/** the earth's own floors are the quarter's (`bare`); where the line of the rim runs at a z */ export const rimAt = lineOf([...RIM]);

// The Arches (D2): the public stair from Rope Street (180) down to 110, and there a square on the roof over four storeys of arches, where the porters' waste is sorted and sold to the Foundry.
// Stair, homes and rock are the city's own (878defec; bake.ts takes the stair out of its file); the paving, the shops, the rail, the heaps and the melting drums are ours.
import type { Solid } from '../../core/place';
import { LANDING, type LandingName } from '../../look/catalogue/landing';
import type { V3 } from '../../look/parts/shape';
import type { Front, StreetPlan } from '../../look/street/plan';
import { at, beside, lineOf, type Quarter } from '../quarter';
import type { Flights } from '../station-road/stair';
import told from './stair.json';
import { BACK, COUNTER, EDGE, END, ENDS, FROM, HOMES, LEVELS, on, RIM, rimAt, TO, Y, type Level } from './where';

const RAD = Math.PI / 180, HIGH = 1.1;
export const turned = (deg: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) });
type Bar = readonly [ax: number, ay: number, az: number, bx: number, by: number, bz: number, high: number, wide: number];
const bar = (y: number, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number]): Bar => [ax, y + HIGH / 2, az, bx, y + HIGH / 2, bz, HIGH, .1];
/** the ends of its terraces, where the city has no railing */
const OWN: readonly Bar[] = ([0, 1, 2] as const).flatMap((l) => ENDS.map((b) => bar(LEVELS[l], on(FROM, b), on(RIM, b))));
const all = told as unknown as Flights;
export const FLIGHTS: Flights = { ...all, beams: [...all.beams, ...OWN.map((q) => [...q])] };
/** a lamp on a flex over each of its small landings: its middle, and the underside above it */
export const LAMPS: readonly (readonly [x: number, y: number, z: number, top: number])[] = [
  ...([[-208.7, 177.2], [-208.3, 171.2], [-208.2, 165.4], [-207.5, 159.7], [-207.3, 153.7], [-207.1, 148], [-206.4, 142.2], [-206.2, 136.2], [-206, 130.5], [-205.2, 124.7], [-205, 118.7], [-204.8, 112.9]] as const).map(([x, y]) => [x, y, 188.4, y + 5.2] as const),
  ...([[-202.2, 174.1], [-202.2, 168.3], [-201.2, 156.6], [-201.2, 150.8], [-200, 139.1], [-200, 133.3], [-198.6, 121.7], [-198.6, 115.8]] as const).map(([x, y]) => [x, y, 189, y + 4.8] as const),
];
/** posts with lamps on its terraces: level, a, b, turn */ export const POSTS: readonly (readonly [Level, number, number, number])[] = ([0, 1, 2] as const).flatMap((l) => [[l, 9.65, -6, TO.west], [l, 9.65, 4.6, TO.west]] as const);

const foot = [Y, Y] as const, front = (id: string, z0: number, z1: number, sells: Front['sells'] | null, doorAt: number | null): Front => ({ id, left: [BACK, z1], right: [BACK, z0], foot, top: 114.5, deep: .15, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), sides: false, doors: doorAt === null ? [] : [{ id: `the arches ${id}`, at: doorAt, y: Y + .03, wide: 1.2, high: 2.5, open: false }] });
export const FRONTS: readonly Front[] = [front('scrap 1', 195.7, 204.5, ['noodles', 'hardware'], 7.6), front('scrap 2', 204.6, 213.4, ['smith', 'electric'], 1.2), front('scrap 3', 213.5, END - .1, null, 4.4)];
const way = ([[-193.6, 183, 3], [-194.6, 190.6, 3], [-197.8, 199, 3], [-199, 208, 4], [-196.6, 216, 4]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PLAN: StreetPlan = { id: 'the-arches', seed: 1110, bare: true, way, yard: 3, fronts: FRONTS };

/** the heaps they sort: x, z, how wide, how high, and what is in it */
export const HEAPS: readonly { x: number; z: number; r: number; high: number; of: 'copper' | 'iron' | 'tin'; seed: number }[] = [{ x: -190.3, z: 201.4, r: 1.5, high: 1.5, of: 'copper', seed: 3 }, { x: -190.2, z: 206.4, r: 1.7, high: 1.9, of: 'iron', seed: 8 }, { x: -203.3, z: 218.6, r: 1.4, high: 1.4, of: 'tin', seed: 12 }, { x: -190.4, z: 217.4, r: 1.3, high: 1.3, of: 'copper', seed: 17 }];
/** the drums in which it is melted, with their fire: x, z */ export const DRUMS: readonly (readonly [x: number, z: number])[] = [[-193.4, 203.6], [-201.6, 221], [-191, 212.2]];
/** two legs of the porters' road, the city's own */ export const LEGS = [{ x: -192.52, z: 196.36 }, { x: -193.76, z: 221.95 }] as const, THICK = 2.5;
/** Boards from the square's edge to under the two houses that hang before it: the gap there was a man wide, and between the two houses it held whoever got in */
export const LID = { x0: -205.2, x1: -199.1, z0: 194.55, z1: 195.5 } as const;
/** benches (x, z, turn: he who sits looks along +z of it) */
export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[-189.05, 198.6, 90], [-188.95, 209.6, 90], [-196.2, 200.4, 30], [-190.1, 183.2, 90]];
const GOODS: Quarter['goods'] = [
  ['crates', -204.5, 205.2, 90, 5], ['gas', -204.7, 207.4, 0, 3], ['gas', -204.7, 207.9, 0, 6], ['stall', -196, 204.9, 180, 44], ['cart', -190.9, 191.6, 5, 3], ['cart', -199.4, 217.8, 30, 7], ['crates', -204.5, 215.4, 90, 9], ['carton', -204.4, 214.4, 25, 4], ['crates', -189, 220.9, -90, 13], ['pot', -204.6, 196.3, 0, 6], ['basket', -204.4, 199, 0, 8],
];
const THINGS: Quarter['things'] = [
  ['tea-counter', ...COUNTER], ['platform-scale', -193.4, 206.6, -90], ['hanging-balance', -204.5, 210.6, 90], ['jute-sack', -192, 205.9, 20], ['jute-sack', -191.8, 208.2, 80], ['jute-sack', -192.3, 199.9, 50], ['loading-basket', -194.9, 207.8, 15], ['loading-basket', -202.6, 215.8, 60], ['back-basket', -204.5, 203.2, 90], ['rope-coils', -189.2, 214.6, 0], ['porters-board', -198.6, 194.2, 200], ['sling-stand', -197.6, 221.6, 180],
];
/** what stands on the terraces of the stair */
export const LEFT: readonly (readonly [name: LandingName, level: Level, a: number, b: number, turn: number])[] = [
  ['mended-bench', 0, 9.4, -1.2, TO.east], ['stair-washing', 0, 9.6, 6.2, TO.east], ['herb-tins', 0, 7, 6.4, TO.north], ['mended-bench', 1, 9.4, -1.8, TO.east], ['kettle-stove', 1, 9.2, .9, TO.west], ['left-trunk', 1, 6.4, 6.3, TO.north], ['parcel-stack', 2, 7.2, 6.2, TO.north], ['mended-bench', 2, 9.4, -1.4, TO.east], ['twig-broom', 2, 6.2, -5.9, TO.south],
];
/** the loads that hang on Rope Street's long ropes pass here too: at their end a man counts them */
const OUTER = lineOf([...EDGE]);
const heaps = (): Solid[] => HEAPS.flatMap(({ x, z, r, high }) => [{ tone: 'wall', x, y: Y + high * .3, z, hx: r * .72, hy: high * .3, hz: r * .72 }, { tone: 'wall', x, y: Y + high * .45, z, hx: r * .36, hy: high * .45, hz: r * .36 }]);
export const QUARTER: Quarter = {
  plan: PLAN, y: Y, benches: BENCHES, goods: GOODS, things: THINGS, ends: [],
  // the lowest terrace of the stair, beside the hole of the flight that goes on down; past the homes' wall; and the square
  ground: [...beside(EDGE, at(-198.1), 179.9, 193.1, 'east'), [at(HOMES[0]), OUTER, 193.1, 194.4], [at(HOMES[0]), OUTER, 194.4, HOMES[1]], ...beside(EDGE, at(BACK), HOMES[1], END, 'east')],
  rails: [[-198.1, 179.9, -189.4, 179.9], ...EDGE.slice(1).map(([x, z], i) => [x, z, EDGE[i]![0], EDGE[i]![1]] as const).reverse(), [EDGE[0]![0], END, BACK, END]],
  lamps: [[-189.75, 181.6, -90], [rimAt(203.9) - .45, 203.9, -90], [rimAt(214.2) - .45, 214.2, -90], [-204.8, 213.45, 90], [-199.6, 222, 180], [-194.6, 194, 200]],
  alone: true,
  lines: [[BACK + .1, 199.4, LEGS[0].x - 1.3, 196.6, 4.7], [BACK + .1, 212.2, rimAt(214.2) - .5, 214.2, 4.5], [BACK + .1, 218, LEGS[1].x - 1.3, 221.8, 4.7]],
  also: () => [...heaps(), { tone: 'floor', x: (LID.x0 + LID.x1) / 2, y: Y - .08, z: (LID.z0 + LID.z1) / 2, hx: (LID.x1 - LID.x0) / 2, hy: .08, hz: (LID.z1 - LID.z0) / 2 }, ...DRUMS.map(([x, z]): Solid => ({ tone: 'wall', x, y: Y + .5, z, hx: .32, hy: .5, hz: .32 })), ...LEGS.map(({ x, z }): Solid => ({ tone: 'wall', x, y: Y + 10, z, hx: THICK / 2, hy: 10, hz: THICK / 2 }))],
};
const upright = ([ax, ay, az, bx, , bz]: Bar): Solid => ({ tone: 'wall', x: (ax + bx) / 2, y: ay, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + .04, hy: HIGH / 2, hz: .05, rot: turned(Math.atan2(-(bz - az), bx - ax) / RAD) });
export const block = ([w, h, d]: readonly number[], level: Level, a: number, b: number, turn: number): Solid => { const [x, z] = on(a, b); return { tone: 'wall', x, y: LEVELS[level] + h! / 2, z, hx: w! * .46, hy: h! / 2, hz: d! * .46, rot: turned(turn) }; };
/** what is solid of the stair and its terraces beside the city's own */
export const solids = (): Solid[] => [...POSTS.map(([l, a, b]) => block([.26, 3, .26], l, a, b, 0)), ...OWN.map(upright), ...LEFT.map(([name, l, a, b, turn]) => block(LANDING[name].size, l, a, b, turn))];

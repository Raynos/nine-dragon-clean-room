// Rope Street (D2): the public stair in the south-west, from the porters' road (250) down to 180, and there a street along the cliff, over the gorge, to a yard above the sea. The porters let
// their loads down here on long ropes. Stair, homes and rock are the city's own (878defec; bake.ts takes the stair out of its file); the deck, the shops, the rail and the hoists are ours.
import type { Solid } from '../../core/place';
import type { LandingName } from '../../look/catalogue/landing';
import type { WestMarketName } from '../../look/catalogue/west-market';
import type { V3 } from '../../look/parts/shape';
import type { Front, StreetPlan } from '../../look/street/plan';
import { STONE, at, beside, lineOf, type Piece, type Quarter } from '../quarter';
import type { Flights } from '../station-road/stair';
import told from './stair.json';
import { BACK, EDGE, ENDS, FRONT, LEVELS, on, PASS, RIM, rimAt, ROW, SEA, TEA, TO, Y, type Level } from './where';

const RAD = Math.PI / 180, HIGH = 1.1;
export const turned = (deg: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) });
type Bar = readonly [ax: number, ay: number, az: number, bx: number, by: number, bz: number, high: number, wide: number];
const bar = (y: number, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number]): Bar => [ax, y + HIGH / 2, az, bx, y + HIGH / 2, bz, HIGH, .1];
/** the ends of its terraces, where the city has no railing; and in the street's paving both sides of the hole in which the stair goes on down */
const OWN: readonly Bar[] = [...([0, 1, 2, 3] as const).flatMap((l) => ENDS.map((b) => bar(LEVELS[l], on(-RIM, b), on(RIM, b)))), bar(Y, [-206.4, 191.78], [-203.35, 191.78]), bar(Y, [-206, 188.62], [-203.35, 188.62])];
const all = told as unknown as Flights;
export const FLIGHTS: Flights = { ...all, beams: [...all.beams, ...OWN.map((q) => [...q])] };
/** a lamp on a flex over each of its small landings: its middle, and the underside above it */
export const LAMPS: readonly (readonly [x: number, y: number, z: number, top: number])[] = [
  ...[241.2, 235.4, 229.6, 223.7, 217.9, 212.1, 206.2, 200.4, 194.6, 188.7, 182.9].map((y, i) => [-213.9 + i * .13, y, 187.9, y + 5.3] as const), ...[238.3, 226.7, 220.8, 209.2, 203.3, 191.7, 185.8].map((y) => [-205.4, y, 188.7, y + 5] as const),
];
/** posts with lamps on its terraces: level, a, b, turn */ export const POSTS: readonly (readonly [Level, number, number, number])[] = ([0, 1, 2, 3] as const).flatMap((l) => [[l, 2.15, -6, TO.west], [l, 2.15, 4.4, TO.west]] as const);

export const rim = rimAt;
/** the paving on the stair's lowest terrace, whose edges run askew */ const OUTER = lineOf([[-194.1, 192.95], [-193.05, 179.8]]);
const foot = [Y, Y] as const, door = (id: string, a: number) => ({ id: `rope street ${id}`, at: a, y: Y + .03, wide: 1.2, high: 2.5, open: false });
const front = (id: string, z0: number, z1: number, x: number, top: number, deep: number, sells: Front['sells'] | null, doorAt: number | null): Front => ({ id, left: [x, z1], right: [x, z0], foot, top, deep, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: doorAt === null ? [] : [door(id, doorAt)], ...(deep < 1 ? { sides: false } : {}) });
export const FRONTS: readonly Front[] = [
  front('rope maker', ROW[0], 203.85, FRONT, 187, 4.7, ['hardware', 'tea'], 7.4), front('sack house', 203.9, 212.35, FRONT, 188.9, 4.7, ['noodles', 'herbs'], 1.2), front('lodging', 212.4, ROW[1], FRONT, 187.6, 4.7, ['tailor', 'fruit'], 7.4),
  // under the arcade, a hand before the rock
  front('arcade 1', 221.4, PASS[0], BACK, 185, .15, null, null), front('arcade 2', PASS[1], 234.6, BACK, 185, .15, null, 1.5), front('arcade 3', 234.7, 241.9, BACK, 185, .15, null, 5.7), front('arcade 4', 242, SEA, BACK, 185, .15, null, null),
];
const way = ([[-198.6, 182.6, 3], [-199.2, 189.6, 3], [-202.6, 196, 3], [-203.2, 208, 3], [-203.2, 220, 3], [-206, 230, 5], [-206.6, 243, 4.6]] as const).map(([x, z, free]) => ({ at: [x, Y, z] as V3, free }));
const PLAN: StreetPlan = { id: 'rope-street', seed: 1822, bare: true, way, yard: 3, fronts: FRONTS };

/** the hoists: a post at the rail with an arm out over the gorge, z, how high, and how far down each rope hangs with its load */
export const HOISTS: readonly { z: number; high: number; down: number }[] = [{ z: 201.4, high: 6.2, down: 2.6 }, { z: 216.2, high: 6.8, down: 9.5 }, { z: 233.6, high: 6.4, down: 5 }];
/** the long ropes from the road above down to the lowest terrace: a, b, and the heights of the loads on each */
export const LONG: readonly { a: number; b: number; loads: readonly number[] }[] = [{ a: 6.3, b: -2.2, loads: [181.1, 201.5, 222, 239.4] }, { a: 6.3, b: 1.4, loads: [190.8, 211.6, 231] }];
/** benches at the rail (x, z, turn: he who sits looks along +z of it) */
export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[-199.45, 198.8, 90], [-199.5, 210.2, 90], [-200.1, 218.6, 90], [-201.6, 242.6, 90], [-206.4, 248.2, 0]];
const GOODS: Quarter['goods'] = [
  ['crates', -196.4, 180.7, 0, 6], ['stall', -200.4, 206.6, -90, 31], ['stall', -199.9, 213.2, -90, 38], ['crates', -206.3, 204, 90, 11], ['basket', -206.2, 212.6, 0, 7], ['basket', -206.1, 213.3, 0, 12], ['pot', -206.4, 195.9, 0, 9], ['gas', -206.5, 220.5, 0, 4], ['carton', -206.2, 219.8, 30, 5],
  ['cart', -211.6, 223.6, 70, 7], ['crates', -213.9, 229.4, 90, 14], ['carton', -213.8, 230.3, 25, 8], ['crates', -213.9, 240.4, 90, 17], ['cart', -203.4, 247.4, 84, 3], ['pot', -201.2, 248.4, 0, 21], ['pot', -213.8, 248.4, 0, 27], ['crates', -201.3, 238.9, -90, 22],
];
const THINGS: Quarter['things'] = [
  ['tea-counter', ...TEA], ['porters-board', -200.6, 191.2, -100], ['platform-scale', -194.9, 184.4, -95], ['loading-basket', -195.4, 188.2, 40], ['jute-sack', -195, 189.6, -70], ['jute-sack', -194.9, 190.4, 15], ['jute-sack', -195.7, 190.1, 60], ['rope-coils', -205.9, 202.2, 90], ['rope-coils', -200.2, 203.9, 0],
  ['hamper', -206.3, 206.1, 90], ['back-basket', -206.3, 210, 60], ['rice-jar', -206.4, 216.4, 0], ['rice-jar', -206.4, 217, 40], ['sling-stand', -211.4, 247.6, 180], ['loading-basket', -213.6, 238, 30], ['jute-sack', -213.8, 236.6, 90], ['jute-sack', -213.8, 235.9, 70], ['rope-coils', -212.9, 243.8, 15], ['hoist', -209, 221.9, 0], ['lantern-gate', -207.4, 246.4, 180],
];
/** what stands on the terraces of the stair: name, level, a, b, turn, how high on the wall */
export const LEFT: readonly (readonly [name: LandingName, level: Level, a: number, b: number, turn: number])[] = [
  ['mended-bench', 0, 1.9, -1.4, TO.east], ['parcel-stack', 0, -1.6, 6.3, TO.north], ['mended-bench', 1, 1.9, -1.8, TO.east], ['kettle-stove', 1, 1.6, 1.2, TO.west], ['twig-broom', 1, -1.6, -5.9, TO.south],
  ['mended-bench', 2, 1.9, -1.2, TO.east], ['half-carried', 2, .2, 6.1, TO.north], ['left-trunk', 2, 1.9, 6.2, TO.north], ['mended-bench', 3, 1.9, -1.6, TO.east], ['herb-tins', 3, -.4, 6.4, TO.north],
];
/** heavy loads that hang and stand beside the hoists: name, x, height, z, turn */
export const LOADS: readonly (readonly [name: WestMarketName, x: number, y: number, z: number, turn: number])[] = [
  ...HOISTS.map(({ z, high, down }, i) => ['crate-sling', rim(z) + 1.9, Y + high - .35 - down - 1.796, z, 20 + i * 47] as const), ...LONG.flatMap(({ a, b, loads }, k) => loads.map((y, i) => { const [x, z] = on(a, b); return ['crate-sling', x, y, z, k * 30 + i * 67] as const; })),
];
/** two legs of the porters' road, the city's own: they stand in the street, from its paving up to 247 */ export const LEGS = [{ x: -200.5, z: 195.83 }, { x: -201.75, z: 221.69 }] as const, THICK = 2.5;
/** beams that carry the deck, from the rock out under the rail */ export const BEAMS = [197.4, 205.9, 214.4, 222.6, 230.8, 239, 247.4] as const;
const GROUND: readonly Piece[] = [
  // the lowest terrace: round the hole of the next flight, and over the hole of 2.5 m that the city left at the foot of the last one
  [at(-205.2), OUTER, 179.8, 185.2], [at(-206.55), OUTER, 185.2, 188.55], [at(-203.35), OUTER, 188.55, 191.8], [at(-206.4), OUTER, 191.8, 192.95],
  /* the back lane, between the houses and the rock */ [at(-214.8), at(-211.95), 193.6, ROW[1]],
  /* (up to the wall behind the houses' corner: a hole of half a metre was open there) */ [at(-207.4), rim, 192.95, ROW[0]], ...beside(EDGE, at(FRONT), ROW[0], ROW[1], 'east'), ...beside(EDGE, at(BACK), ROW[1], SEA, 'east'),
];
/** the piece of wall that joins the last house to the rock at the stair: from, to */
const CORNER = [[-207.5, Y - .3, 193.85], [-207.2, Y + 4.4, 195.4]] as const;
const posts = (): Solid[] => [{ tone: 'wall', x: (CORNER[0][0] + CORNER[1][0]) / 2, y: (CORNER[0][1] + CORNER[1][1]) / 2, z: (CORNER[0][2] + CORNER[1][2]) / 2, hx: .15, hy: 2.35, hz: .775 }, ...LEGS.map(({ x, z }): Solid => ({ tone: 'wall', x, y: Y + 10, z, hx: THICK / 2, hy: 10, hz: THICK / 2 })), ...HOISTS.map(({ z, high }): Solid => ({ tone: 'wall', x: rim(z) - .34, y: Y + high / 2, z, hx: .15, hy: high / 2, hz: .15 }))];
export const QUARTER: Quarter = {
  plan: PLAN, y: Y, alone: true, ground: GROUND, benches: BENCHES, goods: GOODS, things: THINGS, also: posts, more: (b) => { b.walls.box([...CORNER[0]], [...CORNER[1]], STONE); },
  ends: [{ left: [FRONT - 4.7, ROW[1] + .05], right: [FRONT, ROW[1] + .05], top: 187.4, sign: 'inn' }],
  rails: [[-205.2, 179.8, -193.05, 179.8], [-194.1, 192.95, -198.5, 192.95], ...EDGE.slice(1).map(([x, z], i) => [x, z, EDGE[i]![0], EDGE[i]![1]] as const).reverse(), [-200.5, SEA, BACK, SEA]],
  lamps: [[-198.4, 180.4, 0], [-194.75, 186.6, -95], [-199.1, 194.2, -120], [rim(211) - .4, 211, -90], [rim(224.6) - .4, 224.6, -90], [-201, 240.6, -90], [-214, 233.4, 90], [-209.6, 248.6, 180], [-212.15, 207, -90]],
  lines: [[FRONT + .1, 200.2, rim(201.4) - .4, 201.4, 4.9], [FRONT + .1, 214.8, rim(216.2) - .4, 216.2, 5], [FRONT + .1, 220.4, rim(233.6) - .4, 233.4, 4.8], [BACK + .1, 239.6, rim(233.6) - .4, 233.8, 4.5]],
};
/** what is solid of the stair and its terraces beside the city's own */
const upright = ([ax, ay, az, bx, , bz]: Bar): Solid => ({ tone: 'wall', x: (ax + bx) / 2, y: ay, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + .04, hy: HIGH / 2, hz: .05, rot: turned(Math.atan2(-(bz - az), bx - ax) / RAD) });
export const block = ([w, h, d]: readonly number[], level: Level, a: number, b: number, turn: number): Solid => { const [x, z] = on(a, b); return { tone: 'wall', x, y: LEVELS[level] + h! / 2, z, hx: w! * .46, hy: h! / 2, hz: d! * .46, rot: turned(turn) }; };
export const solids = (): Solid[] => [...POSTS.map(([l, a, b]) => block([.26, 3, .26], l, a, b, 0)), ...OWN.map(upright)];

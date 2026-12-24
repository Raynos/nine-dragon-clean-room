// The foot of the porters' stair (D11): 46 m of the city's own public stair (bake.ts takes it out of the city's file), and a lane to the Foundry's yard. The paving, the fences, the stalls, the scrap
// and the fires are ours; the arcades, the low houses and the freight deck's columns round them are the city's.
import type { Solid } from '../../core/place';
import { LANDING, type LandingName } from '../../look/catalogue/landing';
import { railing, type Flat } from '../../zone/city/railing';
import { at, beside, type Quarter } from '../quarter';
import type { Flights } from '../station-road/stair';
import type { Heap } from '../the-arches/scrap';
import told from './stair.json';
import { EAST, ENDS, FROM, GATE, LEVELS, NORTH, on, RIM, SOUTH, TO, WEST, westAt, WIDENS, Y, type Level } from './where';

const RAD = Math.PI / 180, HIGH = 1.1;
const turned = (deg: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) });
type Bar = readonly [ax: number, ay: number, az: number, bx: number, by: number, bz: number, high: number, wide: number];
const bar = (y: number, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number]): Bar => [ax, y + HIGH / 2, az, bx, y + HIGH / 2, bz, HIGH, .1];
/** the ends of its terraces, where the city has no railing */
const OWN: readonly Bar[] = [...([0, 1] as const).flatMap((l) => ENDS.map((b) => bar(LEVELS[l], on(FROM, b), on(RIM, b)))), /* from the old gangway's railing to the lower terrace's: one slipped out between the two */ bar(LEVELS[1], [-191.74, 178.85], [-191.85, 180])];
const all = told as unknown as Flights;
export const FLIGHTS: Flights = { ...all, beams: [...all.beams, ...OWN.map((q) => [...q])] };
/** a lamp on a flex over each of its small landings: its middle, and the underside above it */
export const LAMPS: readonly (readonly [x: number, y: number, z: number, top: number])[] = [
  ...([[-203.7, 102.35], [-203.5, 97.25], [-202.6, 92.15], [-202.4, 87.05], [-202.2, 81.95], [-201.2, 76.85], [-201, 71.65], [-200.8, 66.55]] as const).map(([x, y]) => [x, y, 188.8, y + 4.8] as const),
  ...([[-197.9, 104.95], [-197.9, 99.85], [-196.7, 89.55], [-196.7, 84.45], [-195.7, 74.2], [-195.7, 69.1]] as const).map(([x, y]) => [x, y, 189.2, y + 4.8] as const),
];
/** posts with lamps on its terraces: level, a, b, turn */ export const POSTS: readonly (readonly [Level, number, number, number])[] = ([0, 1] as const).flatMap((l) => [[l, 13.2, -5.8, TO.west], [l, 13.2, 4.6, TO.west]] as const);

/** Fences of tin, higher than he is: from, to, and a place on his side. Between them the low houses and the arcades close the lane */
export const FENCE = 2.4, FENCES: readonly (readonly [Flat, Flat, Flat])[] = [
  [[-189.2, NORTH], [EAST, NORTH], [-186, 190]], [[EAST, NORTH], [EAST, 190], [-186, 186]], [[EAST, 190], [-182.3, 198.4], [-186, 194]], [[-181.7, WIDENS], [-175, WIDENS - .3], [-178, 212]], [[-175, WIDENS - .3], [GATE.x, WIDENS - .6], [-175, 212]],
  [[GATE.x, WIDENS - .6], [GATE.x, 213], [-175, 210]], [[GATE.x, 213], [GATE.x, GATE.z0], [-175, 215]], [[-192, SOUTH], [-184.2, SOUTH], [-186, 215]], [[-184.2, SOUTH], [-176.5, SOUTH], [-180, 215]], [[-176.5, SOUTH], [GATE.x, SOUTH], [-173, 215]],
];
/** the gate: two brick piers and a beam between them */ export const PIERS: readonly Flat[] = [[GATE.x, GATE.z0 - .05], [GATE.x, GATE.z1 + .2]];
export const HEAPS: readonly Heap[] = [{ x: -184, z: 184, r: 1.3, high: 1.4, of: 'iron', seed: 21 }, { x: -170.6, z: 212.4, r: 1.6, high: 1.8, of: 'iron', seed: 26 }, { x: -182.6, z: 221.9, r: 1.4, high: 1.4, of: 'copper', seed: 31 }];
export const DRUMS: readonly Flat[] = [[-184.1, 194.2], [-172.6, 208.2], [-187.6, 221.6]];
/** new iron, tied in bundles, still warm: x, z, turn */ export const BARS: readonly (readonly [x: number, z: number, turn: number])[] = [[-178.6, 208, 4], [-174.9, 222.2, 92], [-184, 189.4, 88]];
export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [[-183.6, 197.2, -90], [-179.6, 222.7, 180]];
const PLAN: Quarter['plan'] = { id: 'foundry-stair', seed: 6411, bare: true, way: ([[-187, 184, 2.4], [-187, 192, 2.4], [-186.6, 202, 2], [-186.2, 211, 2.6], [-178, 214.6, 4], [-171.6, 218.6, 2]] as const).map(([x, z, free]) => ({ at: [x, Y, z], free })), yard: 3, fronts: [] };
const row = (z: number, off: number): number => westAt(z) + off;
export const QUARTER: Quarter = {
  plan: PLAN, y: Y, benches: BENCHES, ends: [], rails: [],
  // before the stair's foot and the arcades; and the wide end by the gate
  ground: [...beside(WEST, at(EAST), NORTH, WIDENS, 'west'), ...beside(WEST, at(GATE.x), WIDENS, SOUTH, 'west')],
  lamps: [[-183.05, 191.8, -90], [-183.05, 181.2, -90], [-176.4, WIDENS + .1, 0], [-169.2, 217.6, -90], [-179.4, SOUTH - .4, 180], [row(209, .4), 209, 90]],
  lines: [[row(196, .1), 196, -182.4, 198, 4.6], [row(206, .1), 206, -181.8, WIDENS - .1, 4.6], [row(214, .1), 214, -181, SOUTH - .1, 4.6], [-176, WIDENS, -170, SOUTH - .2, 4.6]],
  // four stalls along the arcades: skewers, tin ware, soup, and he who sells the new iron
  goods: [['stall', row(200, 1.25), 200, 90, 21], ['stall', row(203.6, 1.25), 203.6, 90, 34], ['stall', row(212.4, 1.25), 212.4, 90, 47], ['stall', row(216.2, 1.25), 216.2, 90, 52], ['cart', -184.2, 202.6, 85, 4], ['cart', -172.4, 221.8, 95, 8], ['crates', -170, 209.6, -90, 6], ['gas', row(208, .45), 208, 90, 5], ['basket', row(218.6, .6), 218.6, 90, 9], ['crates', -190.6, 222.4, 180, 11]],
  things: [['loading-basket', -183.9, 192, 40], ['jute-sack', -183.6, 187.2, 70], ['back-basket', -184.4, 186.4, 20], ['platform-scale', -185.4, 208.2, -150], ['porters-board', -183.4, 199.8, -90]],
  also: () => [
    ...HEAPS.flatMap(({ x, z, r, high }): Solid[] => [{ tone: 'wall', x, y: Y + high * .3, z, hx: r * .72, hy: high * .3, hz: r * .72 }, { tone: 'wall', x, y: Y + high * .45, z, hx: r * .36, hy: high * .45, hz: r * .36 }]), ...DRUMS.map(([x, z]): Solid => ({ tone: 'wall', x, y: Y + .5, z, hx: .32, hy: .5, hz: .32 })),
    ...BARS.map(([x, z, turn]): Solid => ({ tone: 'wall', x, y: Y + .28, z, hx: 1.6, hy: .28, hz: .42, rot: turned(turn) })), ...PIERS.map(([x, z]): Solid => ({ tone: 'wall', x, y: Y + 1.6, z, hx: .28, hy: 1.6, hz: .28 })),
    ...FENCES.flatMap(([a, b, inside]) => { const [wall, edge] = railing(a, b, Y, Y, inside); return [{ ...wall!, y: Y + FENCE / 2, hy: FENCE / 2 }, { ...edge!, y: Y + FENCE + 1.8, hy: 1.8 }]; }),
  ],
};
/** what people have on the terraces of the stair */
export const LEFT: readonly (readonly [name: LandingName, level: Level, a: number, b: number, turn: number])[] = [
  ['mended-bench', 0, 12.9, 1.4, TO.east], ['stair-washing', 0, 13.1, 6.2, TO.east], ['left-trunk', 0, 9.8, 6.3, TO.north], ['kettle-stove', 1, 12.7, .9, TO.west], ['mended-bench', 1, 12.9, -1.8, TO.east], ['herb-tins', 1, 10.6, -5.9, TO.south], ['parcel-stack', 1, 11.4, 6.2, TO.north],
];
const upright = ([ax, ay, az, bx, , bz]: Bar): Solid => ({ tone: 'wall', x: (ax + bx) / 2, y: ay, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + .04, hy: HIGH / 2, hz: .05, rot: turned(Math.atan2(-(bz - az), bx - ax) / RAD) });
const block = ([w, h, d]: readonly number[], level: Level, a: number, b: number, turn: number): Solid => { const [x, z] = on(a, b); return { tone: 'wall', x, y: LEVELS[level] + h! / 2, z, hx: w! * .46, hy: h! / 2, hz: d! * .46, rot: turned(turn) }; };
/** what is solid of the stair and its terraces beside the city's own */
export const solids = (): Solid[] => [...POSTS.map(([l, a, b]) => block([.26, 3, .26], l, a, b, 0)), ...OWN.map(upright), ...LEFT.map(([name, l, a, b, turn]) => block(LANDING[name].size, l, a, b, turn))];

// The public stair up the east wall, from the bird market (124) to the ring road (250). Stair, homes and rock are the city's own (878defec; bake.ts takes them out of its file).
// Ours: a railing at both ends of every landing, a lamp over each, two ropes of red lanterns down its whole face, and what people have on the landings.
import type { Solid } from '../../core/place';
import type { LandingName } from '../../look/catalogue/landing';
import { PARTS, type PartName } from '../../look/kit/block';
import type { Trade } from '../../look/doors/fronts';
import type { Front, StreetPlan } from '../../look/street/plan';
import type { Flights } from '../station-road/stair';
import { COUNTER } from './counter';
import told from './stair.json';
import { ENDS, GAP, LEVELS, on, RIM, TO, type Level } from './where';

const HIGH = 1.1, RAD = Math.PI / 180;
type Bar = readonly [ax: number, ay: number, az: number, bx: number, by: number, bz: number, high: number, wide: number];
const bar = (level: Level, a0: number, a1: number, b: number): Bar => { const y = LEVELS[level] + HIGH / 2, [ax, az] = on(level, a0, b), [bx, bz] = on(level, a1, b); return [ax, y, az, bx, y, bz, HIGH, .1]; };
/** the ends of its landings, where the city has no railing */
const OWN: readonly Bar[] = ([0, 1, 2, 3, 4, 5, 6] as const).flatMap((l) => (l === 3 ? [bar(l, RIM, GAP[0], ENDS[0]), bar(l, GAP[1], 9.7, ENDS[0]), bar(l, RIM, 7.3, ENDS[1])] : [bar(l, RIM, 2.55, ENDS[0]), bar(l, RIM, 2.55, ENDS[1])]));
const all = told as unknown as Flights;
export const FLIGHTS: Flights = { ...all, beams: [...all.beams, ...OWN.map((q) => [...q])] };

/** a lamp on a flex over a landing: its middle, and the underside above it */
const outer = [129.67, 135.34, 146.66, 152.34, 163.66, 169.34, 180.66, 186.34], high = [198.44, 204.89, 217.78, 224.22, 237.11, 243.56], rock = [126.83, 132.5, 138.16, 143.84, 149.5, 155.16, 160.84, 166.5, 172.16, 177.84, 183.5, 189.16, 195.22, 201.66, 208.11, 214.56, 221, 227.44, 233.88, 240.34, 246.78];
const inRock = (y: number): number => { let x = 203; for (const [from, to] of [[143.7, 204], [160.7, 205], [177.7, 206], [195, 210], [214.4, 211.2]] as const) if (y >= from) x = to; return x; };
export const LAMPS: readonly (readonly [x: number, y: number, z: number, top: number])[] = [
  ...LEVELS.flatMap((y, l) => [-4.4, 3.4].map((b): readonly [number, number, number, number] => { const [x, z] = on(l as Level, .2, b); return [x, y, z, l === 6 ? y + 4 : LEVELS[l + 1]! - .5]; })).filter(([, y]) => y < 249 && y !== LEVELS[3]), [on(3, 7.4, 3.2)[0], LEVELS[3], on(3, 7.4, 3.2)[1], LEVELS[4] - .5],
  ...outer.map((y, i) => [196.6 + Math.floor(i / 2) * .8, y, 180, y + 4.6] as const), ...high.map((y) => [202.8, y, 179.5, y + 5.7] as const), ...rock.filter((_, i) => i % 2 === 0).map((y) => [inRock(y), y, 179.3, y + 5] as const),
];
/** the lantern ropes: from the top down, at the outer corners of the landings */
export const ROPES: readonly { at: readonly [x: number, z: number]; from: number; to: number }[] = [ENDS[0] + .1, ENDS[1] - .1].flatMap((b) => [{ at: on(4, RIM - .42, b), from: 252.4, to: 193.4 }, { at: on(0, RIM - .42, b), from: 193.8, to: 126.4 }]);

/** the shops, one behind each landing before the homes' blind wall, north of the flights: landing, how far in, trade */
const SHOPS: readonly (readonly [Level, number, Trade])[] = [[0, 1.3, 'tailor'], [1, 1.3, 'noodles'], [2, 1.3, 'tea'], [3, 8.5, 'hardware'], [4, 1.3, 'fruit'], [5, 1.3, 'herbs']];
const FRONTS = SHOPS.map(([l, a, sells]): Front => ({ id: `on landing ${l + 1}`, left: on(l, a, -6.9), right: on(l, a, -1.5), foot: [LEVELS[l], LEVELS[l]], top: LEVELS[l] + 3.3, deep: 1.25, ground: 'shops', sells: [sells], doors: [{ id: `door ${l + 1}`, at: 4.5, y: LEVELS[l], wide: 1.1, high: 2.4, open: false }] }));
/** posts that carry lamps where no storey is above: landing, a, b, turn; and lines of paper lanterns over the terrace, from post to wall */
export const POSTS: readonly (readonly [Level, number, number, number])[] = [[3, -2, -6.4, 60], [3, -2, 5.9, 130], [6, -1.9, 5.9, 130], [6, 2.1, -6.6, -30]];
export const LINES: readonly (readonly [a0: number, b0: number, a1: number, b1: number])[] = [[-2, -6.4, 8.4, -6.6], [-2, -6.4, 8.4, -1.6], [-2, 5.9, 8.4, -1.6], [-2, 5.9, 7.2, 6.3]];
/** out of the kit: part, landing, a, b, turn, seed */
export const GOODS: readonly (readonly [part: PartName, level: Level, a: number, b: number, turn: number, seed: number])[] = [
  // the washing place; the noodle kitchen; the card table; the terrace and its toll; the kite mender; the shrine's keeper; the head
  ['basket', 0, .8, -2.3, 0, 4], ['pot', 0, -1.9, -6.2, 0, 7], ['pot', 0, -1.9, 5.6, 0, 9], ['crate', 0, 1.8, 5.9, 12, 3],
  ['gas', 1, 2, 5.6, 0, 5], ['crates', 1, .7, -6.2, TO.west, 8], ['pot', 1, -1.9, 5.6, 0, 12], ['basket', 1, .9, -5.1, 0, 6],
  ['pot', 2, -1.9, -6.2, 0, 14], ['carton', 2, .8, -6.4, 20, 3], ['pot', 2, -1.9, 3.2, 0, 17],
  ['crates', 3, 7.9, -6.3, TO.west, 9], ['crates', 3, 4.4, 5.8, TO.north, 13], ['carton', 3, 3.2, 5.9, 15, 5], ['pot', 3, -1.8, 5.7, 0, 19],
  ['pot', 4, -1.9, 5.6, 0, 23], ['basket', 4, .8, -6.3, 0, 8], ['pot', 5, -1.9, -6.2, 0, 27], ['pot', 5, -1.9, 5.6, 0, 29], ['crate', 5, 1.8, 5.8, 8, 11], ['pot', 6, -1.9, -6.1, 0, 31], ['pot', 6, -1.9, 5.5, 0, 33],
];
/** out of the landings' catalogue: what stands on the floor, and what hangs on the wall between the homes and the flights (`up`: how high) */
export const THINGS: readonly (readonly [name: LandingName, level: Level, a: number, b: number, turn: number, up?: number])[] = [
  ['wall-tap', 0, 2.15, -.5, TO.west], ['mended-bench', 0, -1.7, 1.4, TO.west], ['twig-broom', 0, 1, -6.6, TO.west],
  ['mended-bench', 1, -1.7, -3.6, TO.west], ['mended-bench', 1, -1.7, 2.2, TO.west], ['kettle-stove', 1, 2.1, -1.1, TO.west],
  ['mended-bench', 2, -.6, -4.9, TO.north], ['mended-bench', 2, -.6, -2.4, TO.south], ['wall-cage', 2, 2.35, -.5, TO.west, 1.7], ['letter-row', 2, 2.35, -.9, TO.west, 1.2],
  ['parcel-stack', 3, 9.2, -.5, TO.west], ['left-trunk', 3, -1.7, -2.6, TO.west], ['mended-bench', 4, -1.7, -1.4, TO.west], ['wall-tap', 4, 2.15, -.5, TO.west],
  ['wall-shrine', 5, 2.35, -.5, TO.west, 1.2], ['mended-bench', 5, -1.7, .8, TO.west], ['mended-bench', 6, -1.7, -1.6, TO.west], ['left-trunk', 6, 1.8, 5.7, TO.north],
];
/** The city left a hole of 2.6 m between the half-way terrace and the foot of its next flight, over the one below: a floor over it, middle and size */
export const PLATE = { at: [202.52, 191.86, 180.86], size: [2.75, .28, 2.6], turn: 3.82 } as const;
export const PLAN: StreetPlan = { id: 'east-stairs', seed: 1703, bare: true, way: ([[-1, -5], [-1, 0], [-1, 5]] as const).map(([a, b]) => { const [x, z] = on(3, a, b); return { at: [x, LEVELS[3], z], free: 1.4 }; }), fronts: FRONTS };

const turned = (deg: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) });
export const block = ([w, h, d]: readonly number[], level: Level, a: number, b: number, turn: number): Solid => { const [x, z] = on(level, a, b); return { tone: 'wall', x, y: LEVELS[level] + h! / 2, z, hx: w! * .46, hy: h! / 2, hz: d! * .46, rot: turned(turn) }; };
const upright = ([ax, ay, az, bx, , bz]: Bar): Solid => ({ tone: 'wall', x: (ax + bx) / 2, y: ay, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + .04, hy: HIGH / 2, hz: .05, rot: turned(Math.atan2(-(bz - az), bx - ax) / RAD) });
export const solids = (): Solid[] => [{ tone: 'floor', x: PLATE.at[0], y: PLATE.at[1], z: PLATE.at[2], hx: PLATE.size[0] / 2, hy: PLATE.size[1] / 2, hz: PLATE.size[2] / 2, rot: turned(PLATE.turn) }, ...POSTS.map(([l, a, b]) => block([.26, 3, .26], l, a, b, 0)), ...OWN.map(upright), ...GOODS.map(([part, l, a, b, turn]) => { const [w, d, h] = PARTS[part].size; return block([w, h, d], l, a, b, turn); }), block([2.4, 1, .7], COUNTER.level, COUNTER.a, COUNTER.b, TO.west)];

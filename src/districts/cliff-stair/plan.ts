// The public stair up the cliff from Kitchen Line's northern end (250) to the ledge under the Hanging Village (325): twelve storeys of 6.25 m, two flights each. Stair, homes and rock are the city's own
// (878defec), and so is the ledge, that runs on into the village's back yards. Ours: the ledge's paving, the railing at its brink, the fence toward Gold Street, and the lamps.
import type { Solid } from '../../core/place';
import type { Flights } from '../station-road/stair';
import told from './stair.json';
import { LOW, TOP } from './where';

type Flat = readonly [x: number, z: number];
const all = told as unknown as Flights;
/** the stair as it is drawn: the city's pieces, and the deck from its topmost landing to the ledge */ export const FLIGHTS: Flights = { ...all, boxes: [...all.boxes, [-175.09, 324.71, -55.3, 4.02, .62, 11, -138.58, 1]] };
/** plain blocks of the city that lie on the ledge, as crates: middle, size, turn */
export const CRATES: readonly (readonly [number, number, number, number, number, number, number])[] = [[-172.19, 325.7, -65.63, 1.4, 1.39, .9, -97.42], [-170.63, 325.83, -63.98, .82, 1.66, .93, -97.42], [-176.98, 325.76, -75.36, 1.23, 1.51, .89, -101.2], [-177.97, 325.61, -74.69, 1.23, 1.23, .87, -101.2], [-177.68, 325.34, -73.09, 1.01, .68, .8, -101.2], [-178.86, 325.6, -76.21, 1.04, 1.2, .77, -101.2], [-177.99, 325.83, -73.67, 1.07, 1.66, .94, -101.2]];
export const STOREY = 6.25, HIGH = 1.1, HOLDS = 4.2, FENCE_HIGH = 2.3, /** at the top there is no storey over him, and he runs up a house's wall and leaps from there */ HOLDS_TOP = 12;
/** the landing toward the valley and the one at the rock, half a storey higher */ export const OUTER = [-162.6, -47.4] as const, ROCK = [-168.3, -53.9] as const;
/** both landings of each storey, and the underside over them: x, y, z, top */
export const LANDINGS: readonly (readonly [number, number, number, number])[] = Array.from({ length: 12 }, (_, i) => LOW + i * STOREY).flatMap((y, i) => [[OUTER[0], y + .05, OUTER[1], y + STOREY - .55] as const, [ROCK[0], y + STOREY / 2, ROCK[1], y + STOREY * (i < 11 ? 1.5 : 1.1) - .4] as const]);
/** the brink of the ledge, from the deck's railing to the fence */ export const BRINK: readonly Flat[] = [[-174.85, -58.05], [-172.9, -58.9], [-170.9, -60.9], [-169.5, -63.1], [-168.9, -65.4]];
/** and on the deck's other side, along the slit before the red house */ export const SLIT: readonly Flat[] = [[-172.95, -49.95], [-176.75, -54.3]];
/** from there to the red house's corner, before the same slit */ export const CORNER: readonly Flat[] = [[-176.75, -54.3], [-179.5, -51.1]];
/** the fence toward Gold Street, from the brink to the corner of the last house */ export const FENCE: readonly Flat[] = [[-168.9, -65.4], [-167.4, -70.4], [-166.4, -75.9]];
/** tall lamps: at, height, and the turn of their arm */ export const POSTS: readonly (readonly [number, number, number, number])[] = [[-179.6, TOP + .06, -56.4, 120], [-171.4, TOP + .06, -64.2, -120], [-181, TOP + .06, -77.6, 60]];

/** railings that the city's stair lacks, each with its height: round every landing at the rock, and at both ends of the wide landings, one every third storey */
const ROCKSIDE: readonly Flat[] = [[-166.95, -56.2], [-170.85, -52.75], [-170.3, -52.1]], WIDE_ENDS: readonly (readonly Flat[])[] = [[[-158.3, -48.1], [-161.4, -51.65]], [[-166.75, -40.65], [-169.95, -44.25]]];
export const MORE: readonly (readonly [y: number, way: readonly Flat[]])[] = [...Array.from({ length: 12 }, (_, i) => [LOW + (i + .5) * STOREY, ROCKSIDE] as const), ...[3, 6, 9, 12].flatMap((i) => WIDE_ENDS.map((way) => [LOW + i * STOREY, way] as const))];
const upright = ([ax, az]: Flat, [bx, bz]: Flat, y: number, high: number, thick: number, more = .04): Solid & { rot: NonNullable<Solid['rot']> } => { const t = Math.atan2(-(bz - az), bx - ax) / 2; return { tone: 'wall', x: (ax + bx) / 2, y: y + high / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + more, hy: high / 2, hz: thick, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
const pairs = (way: readonly Flat[]): (readonly [Flat, Flat])[] => way.slice(1).map((b, i) => [way[i]!, b] as const);
/** the unseen edge over a railing, that holds him on foot and him alone (src/core/physics.ts, `edge`). `inside`: a place on his side of it */
const LEDGE: Flat = [-178, -66], DECK: Flat = [-172.6, -54], guard = (a: Flat, b: Flat, [x, z]: Flat = LEDGE, y = TOP): Solid => { const s = upright(a, b, y + HIGH, y > TOP - STOREY ? HOLDS_TOP : HOLDS, .05, .3), yaw = 2 * Math.atan2(s.rot.y, s.rot.w); return { ...s, edge: (s.x - x) * Math.sin(yaw) + (s.z - z) * Math.cos(yaw) > 0 ? 1 : -1 }; };
/** and where the city's own parapets close the top: along the last two flights towards the valley, and from the deck to the wide landing at the red house. They are too low for a leap as well */
const PARAPETS: readonly (readonly [y: number, way: readonly Flat[]])[] = [[TOP - STOREY + .1, [[-161.4, -51.65], [-166.4, -57.4], [-166.95, -56.2]]], [TOP, [[-172.95, -49.95], [-169.95, -44.25]]]];
/** a place on his side of the railings of the landings, and of the deck's */ const LANDING: Flat = [-163.9, -48.9], FLIGHT: Flat = [-167, -52.4];
/** the city's own level railings are too low for a leap: those of the landings, and the deck's */
const CITY = (all.beams as unknown as readonly (readonly [number, number, number, number, number, number, number, number])[]).filter(([ax, ay, , bx, by, , high, wide]) => wide < .15 && high === HIGH && Math.abs(ay - by) < .01 && (Math.max(ax, bx) > -167 || ay > TOP));
export const solids = (): Solid[] => [
  ...pairs(CORNER).flatMap(([a, b]) => [upright(a, b, TOP - .1, HIGH + .1, .05), guard(a, b)]), ...pairs(SLIT).flatMap(([a, b]) => [upright(a, b, TOP - .1, HIGH + .1, .05), guard(a, b, DECK)]), ...pairs(BRINK).flatMap(([a, b]) => [upright(a, b, TOP - .1, HIGH + .1, .05), guard(a, b)]), ...pairs(FENCE).flatMap(([a, b]) => [upright(a, b, TOP - .1, FENCE_HIGH + .1, .08), guard(a, b)]),
  ...MORE.flatMap(([y, way]) => pairs(way).flatMap(([a, b]) => [upright(a, b, y - .1, HIGH + .1, .05), guard(a, b, way === ROCKSIDE ? FLIGHT : LANDING, y)])),
  /* behind the wall at the ledge's northern rim, 6 m high: he runs up it, and stood on its top before the abyss */ ...pairs([[-178, -93.4], [-181.2, -89.2], [-185.8, -82.8]] as const).map(([a, b]) => guard(a, b, [-175, -84])),
  ...PARAPETS.flatMap(([y, way]) => pairs(way).map(([a, b]) => guard(a, b, FLIGHT, y))),
  ...CITY.map(([ax, ay, az, bx, , bz]) => guard([ax, az], [bx, bz], ax < -167 ? DECK : LANDING, ay - HIGH / 2)),
];

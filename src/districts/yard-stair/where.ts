// The way on foot from the Foundry's rolling street to the freight yard: measures, in the city's metres. The last four pairs of workshops, the end of the street over the abyss, a gallery round the corner
// house, the lane between the low houses 64 m up, and the iron stair to the yard's deck at 104.
import { GAP, RIM, YARD } from '../edge-gate-yard/where';
import { LONG, road, type Shop } from '../foundry/where';
import type { V3 } from '../../look/parts/shape';
import type { Deck, Flight } from '../../zone/city/railing';

/** the ground among the low houses */ export const GROUND = 64;
/** metres along the street (../foundry/where.ts): behind the yard's gate, to the street's end */ export const PIECE = { from: 145, to: LONG } as const;
/** The workshops, west and then east: the city's shells, which stay solid. Out here most have shut for good */
export const SHOPS: readonly Shop[] = [
  { x: -117.95, z: 213.68, turn: 67.1, wide: 7.2, high: 8.6, kind: 'shut' }, { x: -121.08, z: 221.07, turn: 67.1, wide: 7.2, high: 8.6, kind: 'bars' }, { x: -124.19, z: 228.44, turn: 67.1, wide: 7.2, high: 8.6, kind: 'shut' }, { x: -127.32, z: 235.82, turn: 67.1, wide: 7.2, high: 8.6, kind: 'moulds' },
  { x: -97.36, z: 222.5, turn: -112.9, wide: 7.2, high: 5.8, kind: 'moulds' }, { x: -100.45, z: 229.8, turn: -112.9, wide: 7.2, high: 5.8, kind: 'shut' }, { x: -103.56, z: 237.17, turn: -112.9, wide: 7.2, high: 5.8, kind: 'forge' }, { x: -106.69, z: 244.55, turn: -112.9, wide: 7.2, high: 8.6, kind: 'shut' },
];
/** The street's end has a frame of its own: `u` metres to the west along the edge of the city's floor, `v` metres out over the abyss */
const END = road(LONG);
export const TURN = Math.atan2(END.ax, END.az) * 180 / Math.PI;
export const beyond = (u: number, v: number, y: number): V3 => [END.x - END.az * u + END.ax * v, y, END.z + END.ax * u + END.az * v];
/** the gallery round the corner house, and the steps down from it to the ground */ export const GALLERY = { from: 3.2, to: 17.3, wide: 1.8, steps: 5, run: .42 } as const;

/** The iron stair: twelve flights in two files over one another, each half a storey; half as wide as this. South, where one comes from, and north the landings lie beyond them */
export const HALF = .7, WEST = -166.5, EAST = -165, SOUTH = 232.7, NORTH = 227.2, DEPTH = 1.55, FLIGHTS_N = 12, RISE = (YARD - GROUND) / FLIGHTS_N;
export const FLIGHTS: readonly Flight[] = Array.from({ length: FLIGHTS_N }, (_, i): Flight => ({ x: i % 2 ? EAST : WEST, from: i % 2 ? NORTH : SOUTH, to: i % 2 ? SOUTH : NORTH, y0: GROUND + RISE * i, y1: GROUND + RISE * (i + 1) }));
const X0 = WEST - HALF - .06, X1 = EAST + HALF + .06;
/** each landing at the head of its flight; the last one reaches the yard's deck */
export const LANDINGS: readonly Deck[] = FLIGHTS.map(({ to, y1 }, i): Deck => ({ x0: i === FLIGHTS_N - 1 ? RIM.east - .1 : X0, x1: X1, z0: to === NORTH ? NORTH - DEPTH : SOUTH, z1: to === NORTH ? NORTH : SOUTH + DEPTH, y: y1 }));
/** and from it to the gap in the yard's fence */ export const BRIDGE: Deck = { x0: RIM.east - .1, x1: X0 - .1, z0: GAP.z - GAP.half - .1, z1: SOUTH, y: YARD };
/** the gates: in the rolling street's yard gate, and at the gap in the fence */
export const HEAD = { x: RIM.east + .5, y: YARD, z: GAP.z, facing: -Math.PI / 2, wide: GAP.half * 2 } as const;

/** The iron flower in the yard (iron-flower.ts): the pot on its little furnace, where the founder stands, and where it opens over the yard */
export const POT = { x: -157.2, z: 226.1 } as const, STANDS = { x: -158.1, z: 226.7 } as const, OPENS = { x: -160.6, y: GROUND + 5.6, z: 224.3 } as const;

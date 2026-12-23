// The wire bridge as numbers: its floor, its railings with the unseen edges over them, its lamps, and what stands on the balcony.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import { BAY, CORNER, CUT, HALF, LONG, on, START, TURN, Y } from './where';

export const HIGH = 1.1; const HOLDS = 4.6, RAIL = HALF - .06, OUT = BAY.out - .1;
type Flat = readonly [number, number];
const flat = ([x, , z]: V3): Flat => [x, z];
/** both railings as lines, and a place on his side of each piece */
export const GORGE: readonly Flat[] = [[CORNER[0] - RAIL, START + .02], ...([[-CUT * RAIL, RAIL], [BAY.s0, RAIL], [BAY.s0, OUT], [BAY.s1, OUT], [BAY.s1, RAIL], [LONG, RAIL]] as const).map(([s, a]) => flat(on(s, a)))];
export const CLIFF: readonly Flat[] = [[CORNER[0] + RAIL, START + .02], ...([[CUT * RAIL, -RAIL], [LONG, -RAIL]] as const).map(([s, a]) => flat(on(s, a)))];
const FIRST: Flat = [CORNER[0], -91], INSIDE: readonly Flat[] = [FIRST, ...([[18, 0], [37.4, 2.5], [37.4, 2.5], [37.4, 2.5], [55, 0]] as const).map(([s, a]) => flat(on(s, a)))];
/** where a lamp hangs from a frame over the way; the three over the great truss's beams are the heavy ones, and that is where the bridge stands */
export const FRAMES = [5.5, 12.5, 19, 28, 37.35, 47, 56.7, 64.6] as const, HEAVY: readonly number[] = [19, 37.35, 56.7], TALL = 3.5;
/** on the balcony, by the bridge's own measure (s, a): the bench with the gorge before it, the electrician's table, the drums of wire */
export const BENCH = { s: 35.9, a: 3.55 } as const, TABLE = { s: 39.9, a: 3.1, long: .55, deep: .85, high: .92 } as const, DRUM = { s: 34.55, a: 2.3, r: .5, wide: .62 } as const;

const spin = (deg: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(deg * Math.PI / 360), z: 0, w: Math.cos(deg * Math.PI / 360) });
const wall = ([ax, az]: Flat, [bx, bz]: Flat, low: number, high: number, more: number): Solid & { rot: NonNullable<Solid['rot']> } => ({ tone: 'wall', x: (ax + bx) / 2, y: Y + (low + high) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + more, hy: (high - low) / 2, hz: .05, rot: spin(Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI) });
/** the unseen edge over a railing that holds him on foot, and him alone (src/core/physics.ts, `edge`) */
const guard = (a: Flat, b: Flat, [x, z]: Flat): Solid => { const s = wall(a, b, HIGH, HIGH + HOLDS, .08), yaw = 2 * Math.atan2(s.rot.y, s.rot.w); return { ...s, edge: (s.x - x) * Math.sin(yaw) + (s.z - z) * Math.cos(yaw) > 0 ? 1 : -1 }; };
const rail = (line: readonly Flat[], inside: readonly Flat[]): Solid[] => line.slice(1).flatMap((b, i) => [wall(line[i]!, b, -.1, HIGH, .04), guard(line[i]!, b, inside[i]!)]);
const block = (s: number, a: number, long: number, deep: number, high: number): Solid => { const [x, , z] = on(s, a); return { tone: 'wall', x, y: Y + high / 2, z, hx: long / 2, hy: high / 2, hz: deep / 2, rot: spin(TURN) }; };
const floor = (s0: number, s1: number, a0: number, a1: number): Solid => ({ ...block((s0 + s1) / 2, (a0 + a1) / 2, s1 - s0, a1 - a0, .14), tone: 'floor', y: Y - .07 });
export const solids = (): Solid[] => [
  { tone: 'floor', x: CORNER[0], y: Y - .07, z: (START + CORNER[1] + CUT * HALF) / 2, hx: HALF, hy: .07, hz: (CORNER[1] + CUT * HALF - START) / 2 }, floor(-CUT * HALF, LONG + .15, -HALF, HALF), floor(BAY.s0, BAY.s1, HALF - .02, BAY.out),
  ...rail(GORGE, INSIDE), ...rail(CLIFF, [FIRST, INSIDE[1]!]), block(TABLE.s, TABLE.a, TABLE.long, TABLE.deep * 2, TABLE.high), block(DRUM.s, DRUM.a, DRUM.r * 1.9, DRUM.wide, DRUM.r * 2),
];

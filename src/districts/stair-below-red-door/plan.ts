// The two public stairs under Red Door's terrace: one from 192 down to the street at 124, a storey 5.67 m high, and across that street the other one down to the gorge's floor at 64, a storey 6.67 m high. Stairs,
// homes, railings and rock are the city's own (878defec). Ours: railings where a street ends in the air, the unseen edges over all of them, and lamps over the landings.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import type { Flights } from '../station-road/stair';
import told from './stair.json';

const HIGH = 1.1, HOLDS = 4.2;
export type Bar = readonly [number, number, number, number, number, number, number, number]; type Flat = readonly [number, number];
/** each stair: its streets, a storey's height, the middle of a street, of a landing over the gorge and of one at the rock */
export const UPPER = { streets: [124, 141, 158, 175], storey: 17 / 3, street: [138.67, 29.62], landing: [136.3, 23], rock: [143.3, 18.5] } as const, LOWER = { streets: [64, 84, 104, 124], storey: 20 / 3, street: [125.4, 42.1], landing: [126.25, 40.7], rock: [132.6, 35.2] } as const;
/** the gates: at the head of the first flight on Red Door's terrace, and at the lane on the gorge's floor. They stand where the neighbours have theirs, and look the other way */
export const HEAD = { x: 136.7, y: 192, z: 20.79, facing: 2.1242 + Math.PI, wide: 3.6 } as const, FOOT = { x: 128.44, y: 64, z: 43.73, facing: Math.PI - 2.4265, wide: 9.6 } as const;

const bar = (y: number, [a, b, c, d]: readonly [number, number, number, number]): Bar => [a, y + HIGH / 2, b, c, y + HIGH / 2, d, HIGH, .1];
/** each railing of ours, and a place on his side of it */
const FAR = [134.96, 23.84] as const, NEAR = [120.63, 36.7] as const, BETWEEN = [127, 31.2] as const, MORE: readonly (readonly [Bar, Flat])[] = [
  /* both ends of every street over the gorge */ ...UPPER.streets.flatMap((y) => [[bar(y, [138.35, 33.5, 142.4, 30.9]), UPPER.street], [bar(y, [130.95, 22.15, 135.05, 19.52]), FAR]] as const), ...LOWER.streets.slice(1).flatMap((y) => [[bar(y, [125.7, 46.1, 129.32, 42.95]), LOWER.street], [bar(y, [116.05, 35.3, 120.35, 31.55]), NEAR]] as const),
  /* the street at 124, where one crosses from one stair to the other: along the upper one's side of it, over the wall beside the lower one's first flight, and at the back */
  [bar(124, [138.25, 33.45, 134.9, 28.45]), UPPER.street], [bar(124, [134.65, 29.65, 129.4, 33.95]), BETWEEN], [bar(124, [130.95, 22.15, 130.3, 24.3]), FAR], [bar(124, [130.3, 24.2, 124.8, 28.9]), BETWEEN]];
/** where the city's parapet is too low for a leap: at the back of the street at 124, beside the lower stair's first flight, and at the back of the uppermost landing under Red Door */
const OVER: readonly (readonly [Bar, Flat])[] = [[bar(124.3, [124.9, 28.8, 118.9, 33.36]), BETWEEN], [bar(124.3, [128.9, 42.6, 133.6, 38.6]), LOWER.landing], [bar(189.1, [139.6, 17.6, 145.2, 14]), UPPER.rock]];
const all = told as unknown as Flights;
/** the stairs as they are drawn: the city's pieces and these */
export const FLIGHTS: Flights = { ...all, beams: [...all.beams, ...MORE.map(([q]) => [...q])] };
/** the city's own level railings, and a place on his side of each */
const RAILS = (all.beams as unknown as readonly Bar[]).filter(([, ay, , , by, , high, wide]) => wide < .15 && high === HIGH && Math.abs(ay - by) < .01).map((q) => {
  const s = q[0] > 129.9 && q[1] > 124.6 ? UPPER : LOWER, on = s.streets.some((y) => Math.abs(q[1] - HIGH / 2 - y) < .4); return [q, on ? s.street : s.landing] as const;
});

const upright = ([ax, ay, az, bx, by, bz]: Bar, low: number, high: number, more: number): Solid & { rot: NonNullable<Solid['rot']> } => { const t = Math.atan2(-(bz - az), bx - ax) / 2, foot = Math.min(ay, by) - HIGH / 2; return { tone: 'wall', x: (ax + bx) / 2, y: foot + (low + high) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + more, hy: (high - low) / 2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
/** the unseen edge over a railing that holds him on foot, and him alone (src/core/physics.ts, `edge`) */
const guard = (q: Bar, [x, z]: Flat, more = .3): Solid => { const s = upright(q, HIGH, HIGH + HOLDS, more), yaw = 2 * Math.atan2(s.rot.y, s.rot.w); return { ...s, edge: (s.x - x) * Math.sin(yaw) + (s.z - z) * Math.cos(yaw) > 0 ? 1 : -1 }; };
/** Round the front of Red Door's terrace, over which no storey stands, and past both ends of the parapet beside the lower stair's first flight: unseen edges from a height to a height */
const ROUND: readonly (readonly [ax: number, az: number, bx: number, bz: number, inside: Flat, low: number, top: number])[] = [
  [130.9, 23.3, 131.2, 21.8, [136, 23], 192.4, 206],
  // Mask Yard now has a public landing on the other side. The original
  // guard crossed its south gate in story play. Keep the ends over the
  // drops, with 1.94 m clear at the marked crossing after both end caps.
  [131.1, 21.9, 131.955, 21.444, [138.5, 22], 192.4, 206],
  [133.845, 20.436, 135.6, 19.5, [138.5, 22], 192.4, 206],
  [135.4, 19.6, 144.6, 13.5, UPPER.rock, 190.6, 206], [128.2, 43.2, 135.8, 36.7, LOWER.landing, 125.3, 131],
  /* over the southern end of every street of the upper stair, up to the storey above */ ...UPPER.streets.map((y) => [138, 33.72, 143, 30.5, UPPER.street, y + 5.2, y + 14] as const),
  /* and round the terrace's southern tip, a stride wide, where the city has a wall on one side only */ [137.9, 33.8, 143.2, 30.4, [140, 28], 192.4, 206], [138.35, 31.6, 137.9, 34, [140, 31.5], 192.4, 206]];
const high = ([ax, az, bx, bz, inside, low, top]: typeof ROUND[number]): Solid => ({ ...guard(bar(low, [ax, az, bx, bz]), inside, .1), y: (low + top) / 2, hy: (top - low) / 2 });
export const solids = (): Solid[] => [...ROUND.map(high), ...MORE.flatMap(([q, inside]) => [upright(q, -.1, HIGH, .04), guard(q, inside)]), ...RAILS.map(([q, inside]) => guard(q, inside)), ...OVER.map(([q, inside]) => guard(q, inside))];
/** the landings: over the gorge and at the rock, and the underside over each (x, y, z, top) */
export const LANDINGS: readonly (readonly [number, number, number, number])[] = [UPPER, LOWER].flatMap((s) => (s === UPPER ? s.streets : s.streets.slice(0, -1)).flatMap((y) => [0, 1, 2].flatMap((i) => {
  const at = y + i * s.storey, over = [s.rock[0], at + s.storey / 2, s.rock[1], at + s.storey * 1.5 - .5] as const; return i ? [[s.landing[0], at, s.landing[1], at + s.storey - .7] as const, over] : [over];
})));
export const flat = ([x, , z]: V3): Flat => [x, z];
/** tall lamps on the streets: at, height, and the turn of their arm */
export const POSTS: readonly (readonly [number, number, number, number])[] = [...UPPER.streets.slice(1).map((y) => [134.2, y, 26.2, 57] as const), [130.6, 124, 24.2, 57], ...LOWER.streets.map((y) => [120.9, y, 39.6, 49] as const)];

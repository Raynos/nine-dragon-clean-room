// The public stair up the cliff from behind the Four Towers' forecourt (330) to the Kite Roofs' street (395): a street every 16.25 m, and between them twelve storeys of 5.42 m, two flights each. Stair, homes and
// rock are the city's own (878defec). Ours: railings where a street ends in the air, the unseen edges over all of them, and lamps over the landings.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import type { Flights } from '../station-road/stair';
import told from './stair.json';
import { FOOT, LOW, TOP } from './where';

const HIGH = 1.1, HOLDS = 4.2;
export type Bar = readonly [number, number, number, number, number, number, number, number]; type Flat = readonly [number, number];
/** the streets over the lowest one, and a storey's height */ export const STREETS = [346.25, 362.5, 378.75] as const, STOREY = 65 / 12;
/** the middle of a street, of a landing over the gorge and of one at the rock */ const STREET = [158.8, -105.2] as const, LANDING = [161.1, -103.2] as const, ROCK = [167.3, -104.45] as const;
const bar = (y: number, [a, b, c, d]: readonly [number, number, number, number]): Bar => [a, y + HIGH / 2, b, c, y + HIGH / 2, d, HIGH, .1];
/** a street's western edge: its x at that z */ const lip = (z: number): number => 157.36 + (z + 98.95) * .1857;
const NORTH = [155.3, -110.75, 160.05, -111.65] as const, SOUTH = [157.45, -98.95, 162.25, -99.9] as const, GAP = [FOOT.z - 1.45, FOOT.z + 1.45] as const;
/** each railing of ours, and a place on his side of it: both ends of every street, and the lowest one's edge on both sides of the sill to the forecourt */
const MORE: readonly (readonly [Bar, Flat])[] = [...[LOW, ...STREETS, TOP].flatMap((y) => [[bar(y, NORTH), STREET], [bar(y, SOUTH), STREET]] as const), [bar(LOW, [lip(-110.75) + .05, -110.75, lip(GAP[0]) + .05, GAP[0]]), STREET], [bar(LOW, [lip(GAP[1]) + .05, GAP[1], lip(-98.95) + .05, -98.95]), STREET]];
/** where the city's wall is too low for a leap: beside the topmost flight and its landing at the rock, over the homes in the south */
const OVER: readonly (readonly [Bar, Flat])[] = [[bar(394, [162.8, -100.27, 174.7, -102.62]), ROCK]];
const all = told as unknown as Flights;
/** the stair as it is drawn: the city's pieces and these */
export const FLIGHTS: Flights = { ...all, beams: [...all.beams, ...MORE.map(([q]) => [...q])] };
/** the city's own level railings, and a place on his side of each */
const RAILS = (all.beams as unknown as readonly Bar[]).filter(([, ay, , , by, , high, wide]) => wide < .15 && high === HIGH && Math.abs(ay - by) < .01).map((q) => [q, [...STREETS, TOP].some((y) => Math.abs(q[1] - HIGH / 2 - y) < .4) ? STREET : LANDING] as const);

const upright = ([ax, ay, az, bx, by, bz]: Bar, low: number, high: number, more: number): Solid & { rot: NonNullable<Solid['rot']> } => { const t = Math.atan2(-(bz - az), bx - ax) / 2, foot = Math.min(ay, by) - HIGH / 2; return { tone: 'wall', x: (ax + bx) / 2, y: foot + (low + high) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + more, hy: (high - low) / 2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
/** the unseen edge over a railing that holds him on foot, and him alone (src/core/physics.ts, `edge`) */
const guard = (q: Bar, [x, z]: Flat, more = .3): Solid => { const s = upright(q, HIGH, HIGH + HOLDS, more), yaw = 2 * Math.atan2(s.rot.y, s.rot.w); return { ...s, edge: (s.x - x) * Math.sin(yaw) + (s.z - z) * Math.cos(yaw) > 0 ? 1 : -1 }; };
/** At the top no storey stands over him: unseen edges over the drop in the north, between the street and the roofs beside it. A place on his side, from a height to a height */
const ROUND: readonly (readonly [ax: number, az: number, bx: number, bz: number, inside: Flat, low: number, top: number])[] = [[159.6, -111.6, 171.4, -113.8, ROCK, 395.2, 408], [171.3, -113.6, 169.3, -121.6, [175, -117], 395.2, 408]];
const high = ([ax, az, bx, bz, inside, low, top]: typeof ROUND[number]): Solid => ({ ...guard(bar(low, [ax, az, bx, bz]), inside, .1), y: (low + top) / 2, hy: (top - low) / 2 });
export const solids = (): Solid[] => [...ROUND.map(high), ...MORE.flatMap(([q, inside]) => [upright(q, -.1, HIGH, .04), guard(q, inside)]), ...[...RAILS, ...OVER].map(([q, inside]) => guard(q, inside))];
/** the landings: over the gorge and at the rock, and the underside over each (x, y, z, top) */
export const LANDINGS: readonly (readonly [number, number, number, number])[] = Array.from({ length: 12 }, (_, i) => LOW + i * STOREY).flatMap((y, i) => [...(i % 3 ? [[LANDING[0], y, LANDING[1], y + STOREY - .7] as const] : []), ...(i < 11 ? [[ROCK[0], y + STOREY / 2, ROCK[1], y + STOREY * 1.5 - .5] as const] : [])]);
export const flat = ([x, , z]: V3): Flat => [x, z];
/** tall lamps on the streets: at, height, and the turn of their arm */
export const POSTS: readonly (readonly [number, number, number, number])[] = [LOW, ...STREETS, TOP].map((y) => [156.7, y, -107.6, 100] as const);

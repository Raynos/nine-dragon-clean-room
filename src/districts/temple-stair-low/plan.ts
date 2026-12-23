// The western public stair from Temple Street's ledge (110) up to the street at 162.5, where ../temple-stair goes on: three streets, nine storeys. Stair, homes and railings are the city's own (878defec) and are
// drawn by ../temple-stair with its own; here stand the railings at the streets' ends, the lamps, and what holds him.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import told from '../temple-stair/stair.json';

const HIGH = 1.1, HOLDS = 4.6;
export type Bar = readonly [number, number, number, number, number, number, number, number]; type Flat = readonly [number, number];
export const STREETS = [110, 127.5, 145] as const, TOP = 162.5, STOREY = 17.5 / 3;
/** Temple Street's two northern gates, seen from here: in its arcade and out on its shelf */
export const FOOT = { at: { x: -107, y: 110, z: -27.1 }, facing: 0, wide: 2.9, high: 4.4, over: 3.7 }, SHELF = { at: { x: -101.8, y: 110, z: -23.9 }, facing: 0, wide: 5, high: 4.4, over: 6 };

/** the northern and southern ends of the streets, and the edge of the lowest over the gorge: the city has no railing there */
const NORTH = [-95.7, -38.2, -100.1, -40.7] as const, SOUTH = [-102.5, -26, -106.9, -28.4] as const, EAST = [-95.65, -38.15, -102.4, -26.05] as const, MID = [-104.6, -31.2] as const, STREET = [-101.4, -33.4] as const;
const bar = (y: number, [a, b, c, d]: readonly [number, number, number, number]): Bar => [a, y + HIGH / 2, b, c, y + HIGH / 2, d, HIGH, .1];
/** each railing of ours, and a place on his side of it */
export const MORE: readonly (readonly [Bar, Flat])[] = [...STREETS.map((y) => [bar(y, NORTH), STREET] as const), ...STREETS.slice(1).map((y) => [bar(y, SOUTH), STREET] as const), [bar(STREETS[0], EAST), STREET]];
/** the stair's own level railings over the gorge */
const RAILS = (told.beams as unknown as readonly Bar[]).filter(([ax, ay, , bx, by, , high, wide]) => wide < .15 && high === HIGH && Math.abs(ay - by) < .01 && ay > STREETS[0] && ay < TOP - 1 && Math.max(ax, bx) > -107);

const upright = ([ax, ay, az, bx, by, bz]: Bar, low: number, high: number, more: number): Solid & { rot: NonNullable<Solid['rot']> } => { const t = Math.atan2(-(bz - az), bx - ax) / 2, foot = Math.min(ay, by) - HIGH / 2; return { tone: 'wall', x: (ax + bx) / 2, y: foot + (low + high) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + more, hy: (high - low) / 2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
/** the unseen edge over a railing that holds him on foot, and him alone (src/core/physics.ts, `edge`) */
const guard = (q: Bar, [x, z]: Flat): Solid => { const s = upright(q, HIGH, HIGH + HOLDS, .3), yaw = 2 * Math.atan2(s.rot.y, s.rot.w); return { ...s, edge: (s.x - x) * Math.sin(yaw) + (s.z - z) * Math.cos(yaw) > 0 ? 1 : -1 }; };
export const solids = (): Solid[] => [...MORE.flatMap(([q, inside]) => [upright(q, -.1, HIGH, .04), guard(q, inside)]), ...RAILS.map((q) => guard(q, STREETS.some((y) => Math.abs(q[1] - HIGH / 2 - y) < .4) ? STREET : MID))];
/** middles of the landings, and the underside over each: in the west at the rock, in the east over the gorge */
const steps = [...STREETS].flatMap((y) => [0, 1, 2].map((i) => y + i * STOREY));
export const LANDINGS: readonly (readonly [number, number, number, number])[] = [...steps.map((y) => [-110.9, y + STOREY / 2, -34.9, y + STOREY * 1.5 - .5] as const), ...steps.filter((y) => !STREETS.some((s) => s === y)).map((y) => [-104.6, y, -31.2, y + STOREY - 1.65] as const)];
/** tall lamps on the streets: at, and the turn of their arm */
export const POSTS: readonly (readonly [...V3, number])[] = STREETS.flatMap((y) => [[-97.35, y, -36.6, -120], [-102.9, y, -27.9, -90]] as const);

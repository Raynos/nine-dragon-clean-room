// The western public stair between the ledge at 180 and Kitchen Line's cliff at 250: four streets of 17.5 m, three storeys between each two. Stair, homes and rock are the city's own (878defec), and so is
// the steel stair from its street at 215 to The Well's deck. Ours: railings where a street ends in the air, and lamps over the landings.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import type { Flights } from '../station-road/stair';
import told from './stair.json';

const HIGH = 1.1, HOLDS = 4.6;
export type Bar = readonly [number, number, number, number, number, number, number, number]; type Flat = readonly [number, number];
export const STREETS = [180, 197.5, 215, 232.5, 250] as const, STOREY = 17.5 / 3;
/** the end of its street at 180, where the lane to the stair street behind the temple begins (../hatless-street) */
export const BEHIND = { x: -129.65, y: 180, z: -31.05, facing: -Math.PI / 4, wide: 4.6 } as const;
/** the gates: on the ledge beside the stair from Coffin Row, at The Well's deck, and at Kitchen Line's railing. They stand where the neighbours have theirs, and look the other way */
export const FOOT = { x: -121.65, y: 180, z: -38.95, facing: Math.PI * 3 / 4, wide: 4.7 } as const, DECK = { x: -140.2, y: 211, z: -25.8, facing: -65.3 * Math.PI / 180, wide: 4.8 } as const, HEAD = { x: -137.8, y: 250.1, z: -42.4, facing: .79 + Math.PI, wide: 7 } as const;

const bar = (y: number, [a, b, c, d]: readonly [number, number, number, number]): Bar => [a, y + HIGH / 2, b, c, y + HIGH / 2, d, HIGH, .1];
/** the ends of the streets over the gorge: in the north, and in the south */
const NORTH = [-120.05, -37.2, -123.45, -40.6] as const, SOUTH = [-127.95, -29.35, -131.35, -32.75] as const, MID = [-125.5, -35] as const;
/** the passage from the street at 250 to Kitchen Line, past the end of its parapets: at the gorge's side, and at the stair's */
const WEST = [-134.7, -37.4, -138.75, -41.45] as const, EAST = [-132.45, -39.2, -136.7, -43.45] as const, PASSAGE = [-134.6, -39.3] as const;
/** a landing over the gorge, half way along */ const LANDING = [-125.3, -37.3] as const;
/** each railing of ours, and a place on his side of it */
const MORE: readonly (readonly [Bar, Flat])[] = [...STREETS.slice(1).map((y) => [bar(y, NORTH), MID] as const), ...STREETS.filter((y) => y !== 215 && y !== 180).map((y) => [bar(y, SOUTH), MID] as const), /* beside the head of the steel stair to The Well, as far as its own railing */ [bar(215, [-127.9, -29.24, -129.9, -28.41]), [-130, -31]], [bar(HEAD.y - .1, WEST), PASSAGE], [bar(HEAD.y - .1, EAST), PASSAGE],
  /* and from there to the end of Kitchen Line's gate: the rock beside the passage has no railing further on */ [bar(HEAD.y - .1, [-136.75, -43.5, -134.2, -46.05]), [-138.5, -46]]];
const all = told as unknown as Flights;
/** the stair as it is drawn: the city's pieces and these */
export const FLIGHTS: Flights = { ...all, beams: [...all.beams, ...MORE.map(([q]) => [...q])] };
/** the stair's own level railings over the gorge */
const RAILS = (all.beams as unknown as readonly Bar[]).filter(([, ay, , , by, , high, wide]) => wide < .15 && high === HIGH && Math.abs(ay - by) < .01);

const upright = ([ax, ay, az, bx, by, bz]: Bar, low: number, high: number, more: number): Solid & { rot: NonNullable<Solid['rot']> } => { const t = Math.atan2(-(bz - az), bx - ax) / 2, foot = Math.min(ay, by) - HIGH / 2; return { tone: 'wall', x: (ax + bx) / 2, y: foot + (low + high) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + more, hy: (high - low) / 2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
/** the unseen edge over a railing that holds him on foot, and him alone (src/core/physics.ts, `edge`) */
const guard = (q: Bar, [x, z]: Flat, more = .3): Solid => { const s = upright(q, HIGH, HIGH + HOLDS, more), yaw = 2 * Math.atan2(s.rot.y, s.rot.w); return { ...s, edge: (s.x - x) * Math.sin(yaw) + (s.z - z) * Math.cos(yaw) > 0 ? 1 : -1 }; };
/** where nothing of the city's holds him: over the parapets beside the passage at 250, and along both sides of the steel stair to The Well, whose railings slope */
const OVER: readonly (readonly [Bar, Flat])[] = [[bar(HEAD.y - .1 - HIGH, [-130.4, -32.5, -138.95, -41.05]), PASSAGE], [bar(HEAD.y - .1 - HIGH, [-128.2, -35.4, -132.5, -39.7]), PASSAGE],
  ...[211, 215].flatMap((y) => [[bar(y - HIGH, [-127.9, -29.3, -139.95, -23.75]), [-134.7, -28.3]] as const, [bar(y - HIGH, [-131.4, -32.05, -141.6, -27.35]), [-134.7, -28.3]] as const])];
export const solids = (): Solid[] => [...MORE.flatMap(([q, inside]) => [upright(q, -.1, HIGH, .04), guard(q, inside)]), ...RAILS.map((q) => guard(q, STREETS.some((y) => Math.abs(q[1] - HIGH / 2 - y) < .4) ? MID : LANDING)), ...OVER.map(([q, inside]) => guard(q, inside, .1))];
/** the landings: over the gorge and at the rock, and the underside over each (x, y, z, top) */
const steps = STREETS.slice(0, -1).flatMap((y) => [0, 1, 2].map((i) => y + i * STOREY));
export const LANDINGS: readonly (readonly [number, number, number, number])[] = [...steps.filter((y) => !STREETS.some((s) => s === y)).map((y) => [-125.3, y, -37.3, y + STOREY - .6] as const), ...steps.map((y) => [-129.9, y + STOREY / 2, -41.9, y + STOREY * 1.5 - .5] as const)];
export const flat = ([x, , z]: V3): Flat => [x, z];
/** tall lamps on the streets: at, height, and the turn of their arm */
export const POSTS: readonly (readonly [number, number, number, number])[] = [[-128.6, 180, -31.4, 45], [-123.2, 197.5, -34.9, 225], [-126.2, 215, -32, 225], [-123.2, 232.5, -34.9, 225], [-124.6, 250, -33.6, 225]];

// The public stair on the gorge's eastern side, from Station Road (250) down to the ledge at Red Door's northern gate (192): 268 m on foot. Stair, homes and rock are the city's own (878defec).
// Ours: the way from the road's railing to the stair's head, a wall behind every landing at the rock, railings where a street of the stair ends in the air, and the ledge: paving, houses, a railing.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import type { Front, StreetPlan } from '../../look/street/plan';
import { drop } from '../station-road/drop';
import type { Flights } from '../station-road/stair';
import type { Wall } from '../station-road/walls';
import told from './stair.json';
import { GATE, PIER, ROAD, TOP, Y } from './where';

export { GATE, PIER, ROAD, TOP, Y };
export const STREETS = [211.33, 230.67, TOP] as const;
const HIGH = 1.1, HOLDS = 4.6, RAD = Math.PI / 180;
type Bar = readonly [number, number, number, number, number, number, number, number]; type Flat = readonly [number, number];

/** THE LEDGE. Its paving; the railing at the drop, from its left to its right end; what closes it in the north, in the south, and beside Red Door's gate */
export const PAVE = Y + .05;
const LIP: readonly Flat[] = [[133.6, -10.6], [131.2, -14], [129, -18], [126.6, -22], [123.6, -26], [121.2, -30], [119, -33.5], [118.4, -38.4]];
export const EDGES = drop(LIP.slice(1).map((q, i) => [...LIP[i]!, ...q] as const), [], [], Y);
export const WALLS: readonly Wall[] = [{ from: [118.3, -38.2], to: [123.6, -43] }, /* (between these two into the mask yard) */ { from: [133.4, -10.4], to: [133.9, -10.4] }, { from: [138.1, -10.4], to: [142.6, -10.4] }, { from: [149.4, -5], to: [153.5, -3.75] }, { from: [160.4, -7.95], to: [161.8, -8.8] }];
const lineAt = (points: readonly Flat[]) => (z: number): number => { let i = 0; while (i + 2 < points.length && z < points[i + 1]![1]) i++; const [a, b] = [points[i]!, points[i + 1]!]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); };
const west = lineAt(LIP);
/** the paved ground, in three pieces: between two lines, x at a z, from the south (z0) to the north (z1) */
export const GROUND = [
  { z0: -4.2, z1: -10.4, west: (): number => 149.4, east: (): number => 160.4 },
  { z0: -10.4, z1: -20, west, east: lineAt([[158.6, -10.4], [156.4, -20]]) },
  { z0: -20, z1: -43.4, west: (z: number): number => (z > -38.4 ? west(z) : 118.4 + (-38.4 - z) * 1.05), east: lineAt([[138, -20], [136, -36.2], [133, -36.2001], [126, -43.4]]) },
] as const;
/** the houses: three before the cliff, whose doors look over the ledge to the west, and three in the south-east with shops under them */
const front = (id: string, left: Flat, right: Flat, ground: 'shops' | 'homes', high: number, door?: number): Front => ({ id, left, right, deep: 5, ground, foot: [Y, Y], top: Y + high, corner: true, open: true, doors: door === undefined ? [] : [{ id: `${id} door`, at: door, y: Y, wide: 1.2, high: 2.5, open: false }] });
export const FRONTS: readonly Front[] = [
  front('by the stair', [134.4, -36.1], [135.5, -30.9], 'homes', 9.4, 1.7), front('the middle one', [135.8, -30.7], [136.5, -25.6], 'shops', 12.6), front('at the corner', [136.7, -25.4], [137.4, -20.2], 'homes', 15.8, 3.4),
  front('west of the shops', [138, -19.4], [144.4, -19], 'shops', 19), front('the tall one', [144.7, -18.9], [150.5, -18.5], 'shops', 19), front('before the rock', [150.8, -18.3], [156.3, -17.7], 'homes', 12.6, 2),
];
export const PLAN: StreetPlan = { id: 'stair-to-red-door', seed: 24133, bare: true, way: ([[128.5, -35], [130.8, -27], [133.4, -19], [139, -14.6], [148, -14], [153, -10.5], [156.6, -6.5]] as const).map(([x, z]) => ({ at: [x, Y, z], free: 5 })), fronts: FRONTS };
/** tall lamps: x, z, and where their arm points */ export const POSTS: readonly (readonly [number, number, number])[] = [[122.6, -28.6, 125], [128.5, -19.8, 120], [134.6, -11.3, 150], [150.4, -12.6, 40]];
/** benches on the ledge, with the gorge before them: x, z, turn */ export const BENCHES: readonly (readonly [number, number, number])[] = [[125.9, -25.1, -52], [131, -16.2, -56]];

/** THE STAIR. Its landings over the gorge and at the rock, a lamp over each: the middles, and the underside above them */
const STEP = 6.445, GORGE = [198.44, 204.89, 217.78, 224.22, 237.11, 243.56] as const;
/** at the rock: height, and how deep each landing is */ const ROCK = [[195.22, 2.37], [201.67, 2.87], [208.11, 3.37], [214.56, 3.05], [221, 3.3], [227.44, 3.55], [233.89, 3.8], [240.33, 4.3], [246.78, 5.05]] as const;
/** the stair's own measures: u along the gorge (to the north-west), v into the rock */ const U = [-.7501, -.6613] as const, V = [.6613, -.7501] as const, P = [131.35, -42.95] as const;
/** a place at the rock's landings: a across from the well's northern corner, b into the rock */
const inner = (a: number, b: number, low: boolean): Flat => { const o = low ? [130.97, -42.53] : P; return [o[0]! - U[0] * a + V[0] * b, o[1]! - U[1] * a + V[1] * b]; };
export const LANDINGS: readonly (readonly [number, number, number, number])[] = [
  ...GORGE.map((y) => [129.21, y, -36.44, y + STEP - .55] as const), ...ROCK.slice(0, -1).map(([y, deep]) => { const [x, z] = inner(2.71, Math.min(1.4, deep / 2), y < 210); return [x, y, z, y + STEP - .5] as const; }),
];
/** a wall behind each landing at the rock, up to the next: its middle, half its width, turn, foot and top. Behind it is a crack, and there hangs what people hung up */
export const BEHIND = ROCK.map(([y, deep], i) => { const [x, z] = inner(2.71, deep + .15, y < 210); return { x, z, half: 2.9, y0: y - .6, y1: i + 1 < ROCK.length ? ROCK[i + 1]![0] - .02 : TOP + .02 }; }), WALL_TURN = Math.atan2(-V[0], -V[1]) / RAD;
/** lamps on an iron arm, where nothing is over him to hang one from: on the end of the stair's middle wall in each street, and on the wall behind the highest landing */
export const ARMS: readonly V3[] = [...[Y, ...STREETS.slice(0, 2)].map((y): V3 => [127.35, y + 2.9, -39.2]), (([x, z]): V3 => [x, 249.5, z])(inner(2.71, 5.05, false))];
/** one tall lamp at the head: x, z, turn */ export const HEADPOST = [130.35, -49.35, 95] as const;

const bar = (y: number, [a, b, c, d]: readonly [number, number, number, number]): Bar => [a, y + HIGH / 2, b, c, y + HIGH / 2, d, HIGH, .1];
/** the ends of the stair's streets, where the city has no railing */ const ENDS = [[132.6, -34.69, 129.29, -30.94], [123.37, -42.83, 120.06, -39.08]] as const, MID = [126.2, -37] as const;
/** the way from the road to the stair's head: along the drop to the roof house, and along the open well to its wall; and a place between them */
const WEST = [[131.75, -51.1, 129.85, -48.65]] as const, EAST = [[135.85, -50.45, 135.37, -48.25], [135.37, -48.25, 130.95, -43.25]] as const, HEADMID = [132, -48.4] as const;
/** a strip of the city's ground outside the road's railing, at the drop: whoever gets on it is held there */ const STRIP = [129.5, -52.3, 129.5, -49.7] as const, ONSTRIP = [130.2, -51] as const;
/** low walls of the city's round the well, which he could leap over: an edge stands on each */ const PARAPETS = [[[136.2, -39.52, 132.2, -35.02], [131, -39.6]], [[125.5, -44.4, 123.7, -42.5], MID]] as const;
/** the head's paving, over the rock */ export const HEAD: readonly (readonly Flat[])[] = [[[131.75, -51.15], [135.85, -50.5], [135.37, -48.25], [129.85, -48.65]], [[130.5, -48.1], [135.37, -48.25], [130.95, -43.25], [128.6, -44.7]]];

/** where the wire bridge from Hum Street comes in, on the street at 211: only the piece beside its mouth */ const BESIDE = [123.37, -42.83, 122.13, -41.43] as const;
const MORE: readonly (readonly [Bar, Flat])[] = [...STREETS.flatMap((y) => (y === STREETS[0] ? [ENDS[0], BESIDE] : ENDS).map((q) => [bar(y, q), MID] as const)), ...[...WEST, ...EAST].map((q) => [bar(TOP, q), HEADMID] as const)];
const all = told as unknown as Flights;
export const FLIGHTS: Flights = { ...all, beams: [...all.beams, ...MORE.map(([q]) => [...q])] };
/** the stair's own level railings over the gorge */
const RAILS = (all.beams as unknown as readonly Bar[]).filter(([, ay, , , by, , high, wide]) => wide < .15 && high === HIGH && Math.abs(ay - by) < .01 && ay > Y + 3), WELL = [131.4, -39.4] as const;
const upright = ([ax, ay, az, bx, by, bz]: Bar, low: number, high: number, more: number): Solid & { rot: NonNullable<Solid['rot']> } => { const t = Math.atan2(-(bz - az), bx - ax) / 2, foot = Math.min(ay, by) - HIGH / 2; return { tone: 'wall', x: (ax + bx) / 2, y: foot + (low + high) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + more, hy: (high - low) / 2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
/** the unseen edge over a railing that holds him on foot, and him alone (src/core/physics.ts, `edge`). `inside`: a place on his side of it */
const guard = (q: Bar, [x, z]: Flat): Solid => { const s = upright(q, HIGH, HIGH + HOLDS, .08), yaw = 2 * Math.atan2(s.rot.y, s.rot.w); return { ...s, edge: (s.x - x) * Math.sin(yaw) + (s.z - z) * Math.cos(yaw) > 0 ? 1 : -1 }; };
/** At its head no storey stands over him: he pulls himself up on the walls round the well and on the roof house, and leaps from there. Unseen edges round all of it, from a height to 262: along the well's rim to the
 *  east and the wall behind its highest landing, at both ends of the uppermost street, and along the drop behind the roof house */
const ROUND: readonly (readonly [Flat, Flat, inside: Flat, low: number])[] = [[[132.2, -35.02], [136.2, -39.52], [131, -39.6], 250.2], [[136.2, -39.52], [139.7, -43.4], [131, -42], 247.2], [[139.7, -43.4], [134.4, -47.2], [131, -42], 250.1],
  [[132.6, -34.69], [129.29, -30.94], MID, 251.1], /* (across the slit between that end and the well's rim) */ [[132.2, -34.67], [133, -35.33], MID, 250.2], [[123.37, -42.83], [120.06, -39.08], MID, 251.1], [[123.37, -42.83], [129.85, -48.75], [131, -42], 250.2]];
const high = ([[ax, az], [bx, bz], inside, low]: typeof ROUND[number]): Solid => { const s = guard(bar(low - HIGH, [ax, az, bx, bz]), inside); return { ...s, y: (low + 262) / 2, hy: (262 - low) / 2 }; };
const spin = (deg: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) });
export const solids = (): Solid[] => [
  ...MORE.flatMap(([q, inside]) => [upright(q, -.1, HIGH, .04), guard(q, inside)]), ...PARAPETS.map(([q, inside]) => guard(bar(TOP, q), inside)), { ...guard(bar(TOP, STRIP), ONSTRIP), y: TOP + 2.5, hy: 2.6 }, ...ROUND.map(high), ...RAILS.map((q) => guard(q, q[1] > STREETS[0] && Math.max(q[0], q[3]) < 129.4 ? MID : WELL)),
  ...BEHIND.map((q): Solid => ({ tone: 'wall', x: q.x, y: (q.y0 + q.y1) / 2, z: q.z, hx: q.half, hy: (q.y1 - q.y0) / 2, hz: .15, rot: spin(WALL_TURN) })),
  { tone: 'wall', x: PIER.x, y: (Y - 1 + PIER.footTop) / 2, z: PIER.z, hx: PIER.foot, hy: (PIER.footTop - Y + 1) / 2, hz: PIER.foot },
];
export const flat = ([x, , z]: V3): Flat => [x, z];

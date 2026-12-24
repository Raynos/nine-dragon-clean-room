// The way from Station Road to Hum Street: 40 m of the ring road between a wall and the drop, and from there the public stair down along the gorge's wall, 39 m, to the street at 211.
// Hum Street's northern end lies 3.6 m over that street: iron steps lead up to it. Road, stair and homes are the city's own (878defec); the iron steps are ours.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import type { StreetPlan } from '../../look/street/plan';
import { measure } from '../station-road/along';
import { drop } from '../station-road/drop';
import { Y } from '../station-road/plan';
import type { Flights } from '../station-road/stair';
import type { Wall } from '../station-road/walls';
import told from './stair.json';

export { Y };
/** the road's middle, from the street north of Station Road to where the stair begins and 6 m past it */
const WAY = [[103.35, -82.2], [100.4, -84.3], [93.7, -90], [89.4, -97], [87.9, -104.8], [87.6, -113.2]] as const;
export const { on, LONG } = measure(WAY.map(([x, z]) => [x, Y, z]));
/** metres across: the paving's edges, the drop on one side and the raised strip on the other, and where the wall stands */
export const EDGE = -3.98, KERB = 3.7, BACK = 7.1;
export const PLAN: StreetPlan = { id: 'hum-stair', seed: 24211, bare: true, way: WAY.map(([x, z]) => ({ at: [x, Y, z], free: 6 })), fronts: [] };
const flat = (along: number, across: number): readonly [number, number] => { const { at } = on(along, across); return [at[0], at[2]]; };
/** the wall behind the road, in pieces of some 8 m, and across the end of the raised strip */
const N = 5, behind = Array.from({ length: N + 1 }, (_, i) => flat(LONG * i / N, BACK));
export const WALLS: readonly Wall[] = [...behind.slice(1).map((to, i): Wall => ({ from: behind[i]!, to, ...(i === 2 && { gates: 4 }) })), /* the north road goes on beside it */ { from: flat(LONG, BACK), to: flat(LONG, 4.3) }];
/** the head of the stair, z: there the railing at the drop is open */ export const HEAD = [-110.2, -103.9] as const;
const line = [0, 5, 10, 15, 20, 24.6, 28.4].map((a) => flat(a, EDGE));
export const EDGES = drop([...line.slice(1).map((q, i) => [...line[i]!, ...q] as const), [84.05, HEAD[0], ...flat(LONG, EDGE)]]);
export const LAMPS = [7, 19, 31] as const, BENCHES = [{ along: 12.5, across: 5.6 }, { along: 25.5, across: 5.6 }] as const;

/** the stair's levels: its landings in the west, over the gorge, and in the east, at the rock; and where it has whole streets */
export const LOW = 211.36, WEST = [LOW, 217.8, 224.2, 230.65, 237.1, 243.55] as const, EAST = [214.55, 221, 227.4, 233.9, 240.3, 246.75] as const, STREETS = [LOW, 230.65, 250.05] as const;
export const LANDINGS: readonly (readonly [number, number, number, number])[] = [...WEST.map((y, i) => [69.9, y, -100.3, (WEST[i + 1] ?? 250.05) - .62] as const), ...EAST.slice(0, 5).map((y, i) => [79.4, y, -100.6, EAST[i + 1]! - .45] as const)];

const RAD = Math.PI / 180, HIGH = 1.1, HOLDS = 4.6, /** a place inside the stair: the drop lies on the other side of a railing */ INSIDE = [75, -101.5] as const, /** and one on its head */ HEADMID = [81, -107] as const;
type Bar = readonly [number, number, number, number, number, number, number, number];
/** The iron steps up to Hum Street (its end: x 72.02, z -116.45 to -115.05, y 215). A landing first, then down to the south beside the stair's wall */
export const HUM = { x0: 70, x1: 71.3, out: 72.02, y: 215, z0: -116.45, z1: -115.05, foot: -109.35, n: 21 } as const;
export const treads = (): { z0: number; z1: number; y: number }[] => Array.from({ length: HUM.n }, (_, i) => { const deep = (HUM.foot - HUM.z1) / HUM.n; return { z0: HUM.z1 + i * deep, z1: HUM.z1 + (i + 1) * deep, y: HUM.y - (HUM.y - LOW) * (i + 1) / (HUM.n + 1) }; });
/** The city has no railing at the ends of the stair's three streets: there one walked off (x, z to x, z). In the lowest the iron steps come in beside it */
const ENDS = [[67.2, -96.55, 71.9, -96.8], [66.5, -110.75, 71.4, -110.98]] as const;
const bar = (y: number, [a, b, c, d]: readonly [number, number, number, number]): Bar => [a, y + HIGH / 2, b, c, y + HIGH / 2, d, HIGH, .1];
/** in the lowest the wire bridge begins in the south: there only the piece beside its mouth */ const BESIDE = [67.2, -96.55, 68.66, -96.63] as const;
/** and round its head, where the rock beside the road is as high as the road: to the south between the stair's wall and the road's railing, and to the north from the roof house on */
const HEADS = [[77.15, -103.9, 84.05, HEAD[1]], [77.3, -110.45, 84.05, HEAD[0]], [71.4, -110.98, 73, -111.05], /* (and from the road's railing to the wall of Station Road) */ [101.05, -78.62, 102.6, -77.75]] as const, TOP = STREETS[2];
const MORE: readonly Bar[] = [...STREETS.flatMap((y) => [y === LOW ? bar(y, BESIDE) : bar(y, ENDS[0]), y === LOW ? bar(y, [66.5, -110.75, HUM.x0 - .05, -110.92]) : bar(y, ENDS[1])]), ...HEADS.map((q) => bar(TOP, q))];
/** a low wall of the city's at the head, which he could leap over into the gorge: an edge stands on it */ const PARAPET = bar(TOP, [71.9, -97.2, 78.8, -97.5]);
/** the railings of the iron steps: along their western side, round the landing, and in the east as far as the stair's wall. Slanting ones from height to height */
const slope = (z: number): number => Math.max(LOW, HUM.y - (HUM.y - LOW) * Math.max(0, z - HUM.z1) / (HUM.foot - HUM.z1)), slant = (x: number, z0: number, z1: number): Bar => [x, slope(z0) + HIGH / 2, z0, x, slope(z1) + HIGH / 2, z1, HIGH, .08];
export const IRON: readonly Bar[] = [slant(HUM.x0 + .04, HUM.z1, -110.95), bar(HUM.y, [HUM.x0 + .04, HUM.z0 + .04, HUM.x0 + .04, HUM.z1]), bar(HUM.y, [HUM.x0 + .04, HUM.z0 + .04, HUM.out, HUM.z0 + .04]), slant(HUM.x1 - .04, HUM.z1, -111.15), bar(HUM.y, [HUM.x1 - .04, HUM.z1 + .04, HUM.out, HUM.z1 + .04])];
const all = told as unknown as Flights;
/** the stair as it is drawn: the city's pieces and these */
export const FLIGHTS: Flights = { ...all, beams: [...all.beams, ...[...MORE, ...IRON].map((q) => [...q])] };
/** its level railings over the gorge, all in the west: on the flights themselves a leap ends on the next one */
const RAILS = (all.beams as unknown as readonly Bar[]).filter(([ax, ay, az, bx, by, bz, high, wide]) => wide < .15 && high === HIGH && Math.abs(ay - by) < .01 && ay > LOW && Math.max(ax, bx) < 72.2 && Math.min(az, bz) > -110.7);
const upright = ([ax, ay, az, bx, by, bz]: Bar, low: number, high: number, more: number): Solid & { rot: NonNullable<Solid['rot']> } => { const t = Math.atan2(-(bz - az), bx - ax) / 2, foot = Math.min(ay, by) - HIGH / 2, up = Math.abs(ay - by); return { tone: 'wall', x: (ax + bx) / 2, y: foot + (low + high + up) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + more, hy: (high - low + up) / 2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
/** over it the unseen edge that holds him on foot, and him alone (src/core/physics.ts, `edge`). `inside`: a place on his side of it */
const guard = (q: Bar, [x, z]: readonly [number, number]): Solid => { const s = upright(q, HIGH, HIGH + HOLDS, .08), yaw = 2 * Math.atan2(s.rot.y, s.rot.w); return { ...s, edge: (s.x - x) * Math.sin(yaw) + (s.z - z) * Math.cos(yaw) > 0 ? 1 : -1 }; };
/** a slanting railing in short upright pieces, so that it stands no higher than a railing anywhere */
const cut = ([ax, ay, az, bx, by, bz, high, wide]: Bar): Bar[] => { const n = Math.max(1, Math.round(Math.abs(ay - by) / .35)), at = (a: number, b: number, t: number): number => a + (b - a) * t; return Array.from({ length: n }, (_, i): Bar => [at(ax, bx, i / n), at(ay, by, i / n), at(az, bz, i / n), at(ax, bx, (i + 1) / n), at(ay, by, (i + 1) / n), at(az, bz, (i + 1) / n), high, wide]); };
const spin = (deg: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) });
/** Over its head no storey stands: he pulls himself up on the rock, the roof house and the road's walls, and leaps from there. Unseen edges round all of it, from a height to 262 */
const ON_ROAD = [96, -92] as const, ROUND: readonly (readonly [ax: number, az: number, bx: number, bz: number, inside: readonly [number, number], low: number])[] = [
  [66.9, -96.95, 85.2, -97.75, INSIDE, 250.2], [77.5, -97.45, 85.2, -97.75, INSIDE, 247.5], [66.4, -111.05, 84.1, -110.35, INSIDE, 251.1], [66.35, -111.6, 67.15, -96.6, INSIDE, 212.6],
  [101.05, -78.62, 102.6, -77.75, ON_ROAD, 250.2], [102.6, -78.1, 101.5, -69.3, [106, -74], 253.4], [...flat(LONG + .1, BACK), ...flat(LONG + .1, EDGE - .4), ON_ROAD, 253.4]];
const high = ([ax, az, bx, bz, inside, low]: typeof ROUND[number]): Solid => ({ ...guard(bar(low, [ax, az, bx, bz]), inside), y: (low + 262) / 2, hy: (262 - low) / 2 });
export function climbSolids(): Solid[] {
  const mid = (HUM.x0 + HUM.x1) / 2, top = (HUM.z0 + HUM.z1) / 2, floor = (x0: number, x1: number, y: number, z0: number, z1: number, deep: number): Solid => ({ tone: 'floor', x: (x0 + x1) / 2, y: y - deep / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: deep / 2, hz: (z1 - z0) / 2, rot: spin(0) });
  // (a railing along z holds him from the steps' middle line, one along x from the middle of the landing)
  const inside = (q: Bar): readonly [number, number] => (q[0] === q[3] ? [mid, (q[2] + q[5]) / 2] : [(q[0] + q[3]) / 2, top]);
  return [...MORE.map((q) => upright(q, -.1, HIGH, .04)), ...[...MORE, PARAPET, ...RAILS].map((q) => guard(q, q[1] > TOP && q[0] > 77 ? HEADMID : INSIDE)), ...ROUND.map(high), ...IRON.flatMap(cut).flatMap((q) => [upright(q, -.05, HIGH, .03), guard(q, inside(q))]),
    floor(HUM.x0, HUM.out, HUM.y, HUM.z0, HUM.z1, .16), ...treads().map((q) => floor(HUM.x0, HUM.x1, q.y, q.z0 - .02, q.z1, .12))];
}
/** where a way leads on that nobody has dressed: down from the lowest street */
export const DOWN: V3 = [71.75, LOW, -101.9];

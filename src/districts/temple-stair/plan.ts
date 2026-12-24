// The western public stair between Temple Street (110) and the gorge's ledge at 180, and the stepped bridge from Coffin Row's southern end (158) up to its street at 162.5. Stair, homes and rock are
// the city's own (878defec); the bridge, the paving on the rock and the railings at the streets' ends are ours. Open is the upper part, from 162.5 on; below it a shutter stands in the flight.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import type { Flights } from '../station-road/stair';
import { STANDS } from '../low-bridge/where';
import told from './stair.json';

const HIGH = 1.1, HOLDS = 4.6;
export type Bar = readonly [number, number, number, number, number, number, number, number]; type Flat = readonly [number, number];
export const LOW = 158.09, STREET = 162.5, TOP = 180;

/** THE BRIDGE, by its own measure: s metres along it from Coffin Row's edge, a across (+ to the west) */
const A = [-102.3, -49.6] as const, D = [.4013, .9159] as const;
export const on = (s: number, a: number, y = 0): V3 => [A[0] + D[0] * s - D[1] * a, y, A[1] + D[1] * s + D[0] * a];
export const TURN = Math.atan2(-D[1], D[0]) * 180 / Math.PI;
/** half its width, where its steps begin and end, and how many there are; at both ends it is level, and cut off slantwise at the street's edge (`far`) and at Coffin Row's (`near`) */
export const HALF = 1.3, S0 = .85, S1 = 8.45, N = 26;
export const near = (a: number): number => -.244 - .667 * a, far = (a: number): number => 11.115 - 1.344 * a;
export const height = (s: number): number => (s < S0 ? LOW : s >= S1 ? STREET : LOW + (Math.floor((s - S0) / (S1 - S0) * N) + 1) * (STREET - LOW) / (N + 1));
export const treads = (): { s0: number; s1: number; y: number }[] => Array.from({ length: N }, (_, i) => ({ s0: S0 + (S1 - S0) * i / N, s1: S0 + (S1 - S0) * (i + 1) / N, y: LOW + (i + 1) * (STREET - LOW) / (N + 1) }));
const RAIL = HALF - .06, slope = (s: number): number => Math.min(STREET, Math.max(LOW, LOW + (s - S0 + .15) / (S1 - S0) * (STREET - LOW)));
const along = (a: number, s0: number, s1: number): Bar => { const p = on(s0, a, slope(s0) + HIGH / 2), q = on(s1, a, slope(s1) + HIGH / 2); return [...p, ...q, HIGH, .08]; };
/** its railings, a level piece at each end and a slanting one between them */
export const BRIDGE: readonly Bar[] = [RAIL, -RAIL].flatMap((a) => [along(a, near(a) + .05, S0 - .15), along(a, S0 - .15, S1 - .15), along(a, S1 - .15, far(a) - .02)]);

/** the northern and southern ends of the stair's streets; the city has no railing there */
const NORTH = [-95.7, -38.2, -100.1, -40.7] as const, SOUTH = [-102.5, -26, -106.9, -28.4] as const, /* (beside the steps down to the low bridge only its eastern half) */ WEST_HALF = STANDS ? [-102.5, -26, -104.62, -27.16] as const : SOUTH;
const bar = (y: number, [a, b, c, d]: readonly [number, number, number, number]): Bar => [a, y + HIGH / 2, b, c, y + HIGH / 2, d, HIGH, .1];
const flat = ([x, , z]: V3): Flat => [x, z];
/** round the path over the rock at 180: to the north with a gap for the yard under the arch, to the south along the stair's open well */
export const YARD = { x: -117, z: -41, wide: 2.1 } as const, WEST = { at: [-121.65, TOP, -38.95] as V3, facing: -Math.PI / 4, wide: 4.7 } as const;
const LINE: readonly (readonly [readonly [number, number, number, number], Flat])[] = [
  [[-123.35, -40.8, -118.05, -41], [-119, -39]], [[-115.95, -41, -115.95, -43.4], [-113, -42]], [[-115.95, -43.4, -108.95, -43.55], [-113, -42]], [[-101.85, -40.4, -100.55, -40.1], [-100, -37]],
  [[-108.8, -37.5, -114.2, -40.45], [-112, -41.5]], [[-114.2, -40.45, -117, -35.2], [-118, -39.5]], [[-117, -35.2, -119.95, -37.15], [-118, -39.5]],
];
/** each railing of ours, and a place on his side of it */
const [w0, e0] = [on(far(RAIL), RAIL), on(far(-RAIL), -RAIL)];
const MORE: readonly (readonly [Bar, Flat])[] = [
  [bar(STREET, [NORTH[0], NORTH[1], ...flat(e0)]), [-99, -35]], [bar(STREET, [...flat(w0), NORTH[2], NORTH[3]]), [-99, -35]], [bar(STREET, WEST_HALF), [-102, -31]],
  [bar(TOP, NORTH), [-99, -35]], [bar(TOP, SOUTH), [-102, -31]], ...LINE.map(([q, inside]) => [bar(TOP, q), inside] as const),
];
/** a low wall of the city's beside the well's southern side, which he could leap over: an edge stands on it */ const PARAPET = bar(TOP, [-106.7, -28.9, -111.5, -31.6]);
/** the street's north-eastern corner, where two edges met with a gap one could leap through */ const CORNER = bar(STREET, [-95.2, -37.92, -96.4, -38.6]);
const all = told as unknown as Flights;
/** the stair as it is drawn: the city's pieces and these */
export const FLIGHTS: Flights = { ...all, beams: [...all.beams, ...[...MORE.map(([q]) => q), ...BRIDGE].map((q) => [...q])] };
/** the stair's own level railings over the gorge */ const MID = [-104.6, -31.2] as const;
const RAILS = (all.beams as unknown as readonly Bar[]).filter(([ax, ay, , bx, by, , high, wide]) => wide < .15 && high === HIGH && Math.abs(ay - by) < .01 && ay > LOW && !(ay > TOP && Math.min(ax, bx) < -104) && Math.max(ax, bx) > -107);

const upright = ([ax, ay, az, bx, by, bz]: Bar, low: number, high: number, more: number): Solid & { rot: NonNullable<Solid['rot']> } => { const t = Math.atan2(-(bz - az), bx - ax) / 2, foot = Math.min(ay, by) - HIGH / 2, up = Math.abs(ay - by); return { tone: 'wall', x: (ax + bx) / 2, y: foot + (low + high + up) / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2 + more, hy: (high - low + up) / 2, hz: .05, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
/** the unseen edge over a railing that holds him on foot, and him alone (src/core/physics.ts, `edge`) */
const guard = (q: Bar, [x, z]: Flat): Solid => { const s = upright(q, HIGH, HIGH + HOLDS, .08), yaw = 2 * Math.atan2(s.rot.y, s.rot.w); return { ...s, edge: (s.x - x) * Math.sin(yaw) + (s.z - z) * Math.cos(yaw) > 0 ? 1 : -1 }; };
/** a slanting railing in short upright pieces, so that it stands no higher than a railing anywhere */
const cut = ([ax, ay, az, bx, by, bz, high, wide]: Bar): Bar[] => { const n = Math.max(1, Math.round(Math.abs(ay - by) / .35)), at = (p: number, q: number, t: number): number => p + (q - p) * t; return Array.from({ length: n }, (_, i): Bar => [at(ax, bx, i / n), at(ay, by, i / n), at(az, bz, i / n), at(ax, bx, (i + 1) / n), at(ay, by, (i + 1) / n), at(az, bz, (i + 1) / n), high, wide]); };
const rot = { x: 0, y: Math.sin(TURN * Math.PI / 360), z: 0, w: Math.cos(TURN * Math.PI / 360) };
const floor = (s0: number, s1: number, y: number, a0 = -HALF, a1 = HALF, deep = .14): Solid => { const [x, , z] = on((s0 + s1) / 2, (a0 + a1) / 2); return { tone: 'floor', x, y: y - deep / 2, z, hx: (s1 - s0) / 2, hy: deep / 2, hz: (a1 - a0) / 2, rot }; };
/** the slanting ends in strips across */ const STRIPS = 8, strip = (i: number): [number, number] => [-HALF + 2 * HALF * i / STRIPS, -HALF + 2 * HALF * (i + 1) / STRIPS];
/** At 180 no storey stands over him: unseen edges over the city's parapet in the north, from the yard under the arch to the stair's end. From a height to a height */
const RIM: readonly Flat[] = [[-116.1, -43.75], [-108.5, -43.75], [-104.6, -42.9], [-100.6, -41.2], [-95.4, -38.2]];
const round = (): Solid[] => [...RIM.slice(1).map(([x, z], i) => ({ ...guard(bar(TOP, [...RIM[i]!, x, z]), [-104, -34]), y: 187.6, hy: 6.4 })),
  /* and over the bridge's western railing, where he could climb the rock behind it */ { ...guard(bar(STREET, [...flat(on(1, RAIL + .06)), ...flat(on(far(RAIL) + .3, RAIL + .06))]), flat(on(5, 0))), y: 168.5, hy: 7.5 }];
export function solids(): Solid[] {
  const ends = Array.from({ length: STRIPS }, (_, i) => { const [a0, a1] = strip(i); return [floor(Math.min(near(a0), near(a1)), S0, LOW, a0, a1), floor(S1, Math.max(far(a0), far(a1)), STREET, a0, a1)]; }).flat();
  return [...round(), ...MORE.flatMap(([q, inside]) => [upright(q, -.1, HIGH, .04), guard(q, inside)]), guard(PARAPET, MID), guard(CORNER, [-99, -35]), ...RAILS.map((q) => guard(q, MID)),
    ...BRIDGE.flatMap(cut).flatMap((q) => [upright(q, -.05, HIGH, .03), guard(q, flat(on(((q[0] + q[3]) / 2 - A[0]) * D[0] + ((q[2] + q[5]) / 2 - A[1]) * D[1], 0)))]), ...ends, ...treads().map((q) => floor(q.s0 - .02, q.s1, q.y))];
}
/** the paving over the bare rock, in pieces (x, z) */
export const PAVED: readonly (readonly Flat[])[] = [
  [[-115.95, -43.4], [-108.95, -43.55], [-110.2, -41], [-113.9, -41]], [[-115.95, -41], [-115.95, -43.4], [-113.9, -41], [-114.2, -40.45]], [[-113.9, -41], [-110.2, -41], [-108.9, -37.6], [-114.2, -40.45]],
  [[-118, -41], [-115.95, -41], [-114.2, -40.45], [-117, -35.2]], [[-123.35, -40.8], [-118, -41], [-117, -35.2], [-119.95, -37.15]],
];
/** middles of the landings of the open part, and the underside over each: in the west at the rock, in the east over the gorge */
export const LANDINGS: readonly (readonly [number, number, number, number])[] = [[-111.6, 165.42, -35.3, 170.75], [-111.6, 171.25, -35.3, 176.55], [-104.6, 168.33, -31.2, 172.5], [-104.6, 174.17, -31.2, 177.9]];
/** tall lamps: at, height, and the turn of their arm */
export const POSTS: readonly (readonly [number, number, number, number])[] = [[-97.35, STREET, -36.6, -120], [-102.6, STREET, -27.2, -90], [-98.6, TOP, -34.4, -119], [-115.4, TOP, -42.9, 20], [-119.6, TOP, -40.6, 0]];
export const BENCHES: readonly (readonly [number, number, number, number])[] = [[-101.75, TOP, -28.75, -119], [-112.4, TOP, -43, 1]];
/** the flight that leads on down, where a shutter stands until the lower part is dressed */
export const DOWN = { at: [-105.95, STREET, -30.6] as V3, facing: -119.06 * Math.PI / 180, wide: 2.8 } as const;

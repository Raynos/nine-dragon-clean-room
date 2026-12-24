// The last three flights of the second street's stair, from the landing where the city's own ends up to the topmost gallery: they hang outside the great
// duct that runs along the rock there. Nothing of them stands in the city, so all of it is solid here.
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { edge } from '../../zone/city/edges';
import { carpOpen } from '../golden-carp/open';
import { lastStair } from '../last-stair/open';
import { BRIDGE } from '../last-stair/where';
import { luck } from './houses';
import { rockAt } from './rock';
import { SECOND, STAIR } from './second';

/** the flights' two files, and half of one's width: both over the gap, for the duct's irons reach out to x -175.03 and stood in his way */
const OUTER = -173.2, INNER = -174.4, HALF = .575, { south: SOUTH, north: NORTH } = STAIR.turns, FROM = STAIR.landings.at(-1)!, TO = SECOND.find((h) => h.row === 5)!, RISE = (TO.y! - FROM.y) / 3, STEPS = 17;
/** each by its foot and its head */
export const UPPER: readonly { x: number; from: number; to: number; y: number }[] = [{ x: OUTER, from: NORTH, to: SOUTH, y: FROM.y }, { x: INNER, from: SOUTH, to: NORTH, y: FROM.y + RISE }, { x: OUTER, from: NORTH, to: SOUTH, y: FROM.y + RISE * 2 }];
const EAST = OUTER + HALF + .08, WEST = INNER - HALF - .02, DEEP = 1.36;
/** what one turns on: the step from the city's last landing, the two between the flights, and the one before the gallery */
export const TURNINGS: readonly { x0: number; x1: number; z0: number; z1: number; y: number }[] = [
  { x0: FROM.x + FROM.deep / 2 - .05, x1: EAST, z0: NORTH - DEEP, z1: NORTH, y: FROM.y }, { x0: WEST, x1: EAST, z0: SOUTH, z1: SOUTH + DEEP, y: FROM.y + RISE },
  { x0: WEST, x1: EAST, z0: NORTH - DEEP, z1: NORTH, y: FROM.y + RISE * 2 }, /* (as wide as the gallery's open end) */ { x0: -176.45, x1: EAST, z0: SOUTH, z1: TO.z - TO.wide / 2 + .06, y: TO.y! },
];
/** m: so high is a rail, and so high over it he is held on foot: no higher than the floor that lies over it, 6.25 m up */
const HIGH = 1.05, HOLDS = 4.9;
/** Every edge with a drop, or with a flight under it: from and to (x, z), the height at both ends, and the way to the drop (degrees, 0 is +z, 90 is +x): an unseen edge holds only that way */
export type Rim = readonly [a: readonly [number, number], b: readonly [number, number], y0: number, y1: number, out: number];
export const RIMS: readonly Rim[] = [
  ...UPPER.flatMap(({ x, from, to, y }): Rim[] => [-1, 1].map((e): Rim => [[x + e * (HALF + .03), from], [x + e * (HALF + .03), to], y, y + RISE, e < 0 ? 270 : 90])),
  ...TURNINGS.flatMap(({ x0, x1, z0, z1, y }, i): Rim[] => { const back = i % 2 ? z1 : z0; return [...(i === 3 && carpOpen() ? [] : [[[x1, z0], [x1, z1], y, y, 90] as Rim]), ...(i < 3 ? [[[x0, back], [x1, back], y, y, i % 2 ? 0 : 180] as Rim] : [[[TO.x + 3.15, z1], [x1, z1], y, y, 0] as Rim]), ...(i ? [[[x0, z0], [x0, z1], y, y, 270] as Rim] : [])]; }),
  // the last landing's open side, beside the flight that comes up to it: with a gap for the bridge to the way up to Engine Row, once that is open
  [[lastStair() ? BRIDGE.from[0] + BRIDGE.wide / 2 + .02 : -176.45, SOUTH], [OUTER - HALF, SOUTH], TO.y!, TO.y!, 180],
  // between the flight that comes up to the step from the last landing and the one that goes on from there: a slit 0.7 m wide over the drop, and whoever ran down past it stuck in it, for two minutes
  [[STAIR.flights.at(-1)!.x + STAIR.turns.wide / 2 + .03, NORTH - .03], [OUTER - HALF - .03, NORTH - .03], FROM.y, FROM.y, 0],
];
const wood = (k: number): Paint => ({ scan: 'wood-planks', tint: [1.35 * k, 1.08 * k, .82 * k], wet: .35, grime: .45 }), OLD: Paint = { scan: 'wood-dark', tint: [1.15, .9, .7], wet: .3, grime: .45 }, ROPE: Paint = { scan: 'plain', tint: [.46, .33, .17], wet: 0, grime: .5 };

export function upper(s: Shape): void {
  UPPER.forEach(({ x, from, to, y }, k) => {
    const run = (to - from) / STEPS, at = (i: number, off: number, lift: number): V3 => [x + off, y + RISE * i / STEPS + lift, from + run * i];
    for (let i = 1; i <= STEPS; i++) { const [, py, pz] = at(i, 0, 0), c = luck('upper', k * 20 + i); s.box([x - HALF, py - .05, Math.min(pz, pz - run) - .02], [x + HALF, py + .01, Math.max(pz, pz - run) + .02], wood(.8 + c * .5)); }
    for (const e of [-1, 1]) s.tube([at(0, e * (HALF - .08), -.12), at(STEPS, e * (HALF - .08), -.12)], .07, OLD, 6, true);
  });
  TURNINGS.forEach(({ x0, x1, z0, z1, y }, k) => {
    const n = Math.max(3, Math.round((x1 - x0) / .27)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const c = luck('turning', k * 30 + i); s.box([x0 + i * w + .005, y - .05, z0], [x0 + (i + 1) * w - .005, y + .02, z1 + (c - .5) * .05], { ...wood(.8 + c * .5), turn: true }); }
    for (const z of [z0 + .2, z1 - .2]) { s.box([x0, y - .28, z - .07], [x1 + .08, y - .05, z + .07], OLD); s.tube([[x1 - .2, y - .25, z], [rockAt(y - 2.6, z) + .1, y - 2.6, z]], .075, OLD, 6); }
  });
  for (let i = 0, n = 6, w = (SCREEN.z1 - SCREEN.z0) / n; i < n; i++) { const c = luck('screen', i); s.box([SCREEN.x - .035, SCREEN.y, SCREEN.z0 + i * w + .006], [SCREEN.x + .01 + c * .02, SCREEN.y + SCREEN.high - c * .16, SCREEN.z0 + (i + 1) * w - .006], { ...wood(.7 + c * .5), turn: true }); }
  for (const up of [.5, 1.75]) s.box([SCREEN.x + .03, SCREEN.y + up - .05, SCREEN.z0], [SCREEN.x + .08, SCREEN.y + up + .05, SCREEN.z1], OLD);
  for (const [k, [[ax, az], [bx, bz], y0, y1]] of RIMS.entries()) {
    const long = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(long / 1.6)), at = (t: number, up: number): V3 => [ax + (bx - ax) * t, y0 + (y1 - y0) * t + up, az + (bz - az) * t]; if (long < .1) continue;
    s.tube([at(0, .98), at(1, .98)], .036, wood(1), 6); s.tube([at(0, .52), at(.5, .48), at(1, .52)], .02, ROPE, 5); for (let i = 0; i <= n; i++) { const c = luck('post', k * 9 + i); s.tube([at(i / n, -.1), at(i / n, 1.04 + c * .05)], .034, OLD, 6); s.tube([at(i / n, .9), at(i / n, 1.0)], .05, ROPE, 6); }
  }
}
/** the duct lies knee-high beside the third turning, and he pulled himself up on to it: a wall of boards stands there */
const SCREEN = { x: WEST - .02, z0: NORTH - DEEP, z1: NORTH, y: FROM.y + RISE * 2, high: 2.35 } as const;
/** An edge over the city's own seventh landing as every other, but only as high as the new landing above it: the tool's are 8 m */
export const UNDER = edge([-174.61, 351.08, -156.02, .78, 4.6, 90]);
/** What he walks on, the flights as smooth ramps under their steps; the rails; and over each an unseen edge that holds him alone, on foot */
export function upperSolids(): Solid[] {
  const out: Solid[] = TURNINGS.map(({ x0, x1, z0, z1, y }) => ({ tone: 'floor', x: (x0 + x1) / 2, y: y - .09, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: .1, hz: (z1 - z0) / 2 }));
  for (const { x, from, to, y } of UPPER) { const run = Math.abs(to - from), long = Math.hypot(run, RISE), a = Math.atan2(RISE, run) * (to > from ? -1 : 1) / 2; out.push({ tone: 'floor', x, y: y + RISE / 2 - .08 * long / run, z: (from + to) / 2, hx: HALF, hy: .08, hz: long / 2, rot: { x: Math.sin(a), y: 0, z: 0, w: Math.cos(a) } }); }
  for (const [[ax, az], [bx, bz], y0, y1, way] of RIMS) {
    const along = Math.abs(bz - az) > Math.abs(bx - ax), many = y0 === y1 ? 1 : 6, half = Math.hypot(bx - ax, bz - az) / many / 2; if (half < .04) continue;
    for (let i = 0; i < many; i++) { const t = (i + .5) / many, lo = y0 + (y1 - y0) * i / many, hi = y0 + (y1 - y0) * (i + 1) / many, x = ax + (bx - ax) * t, z = az + (bz - az) * t; out.push({ tone: 'wall', x, y: (lo + hi + HIGH) / 2 - .05, z, hx: along ? .04 : half, hy: (hi - lo + HIGH) / 2 + .05, hz: along ? half : .04 }, edge([x, hi + HIGH - .1, z, half + .02, HOLDS, way])); }
  }
  out.push({ tone: 'wall', x: SCREEN.x, y: SCREEN.y + SCREEN.high / 2, z: (SCREEN.z0 + SCREEN.z1) / 2, hx: .05, hy: SCREEN.high / 2, hz: (SCREEN.z1 - SCREEN.z0) / 2 });
  return [...out, UNDER];
}

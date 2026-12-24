// The gardeners' stair: from the lane among the kite houses, 17 m up the garden's west face, to a wicket in the long balustrade beside the round gate. Three flights over
// one another on bamboo poles, with planks for steps. Whoever carries water and shears comes this way, and so may he: the round gate is for guests.
import type { Solid } from '../../core/place';
import type { Green } from '../../look/green/green';
import { climber } from '../../look/green/plants';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { BARE, painted, plain, turned } from '../../look/things/make';
import { petals } from './plants';
import { Y } from './where';

/** the lane's floor below */
export const LANE = 395;
/** from where to where along z a flight climbs; the landings lie beyond, `deep` m each. x of both files, outer and inner; half a flight's width */
const SOUTH = -139.7, NORTH = -130.5, DEEP = 1.35, OUTER = 203.55, INNER = 204.95, HALF = .62, RISE = (Y - LANE) / 3;
/** the opening in the balustrade, from its post to the gate's wall */
export const WICKET = { x: 206.3, z0: NORTH, z1: NORTH + DEEP } as const;
export interface Flight { x: number; from: number; to: number; y0: number; y1: number }
export const FLIGHTS: readonly Flight[] = [{ x: OUTER, from: SOUTH, to: NORTH, y0: LANE, y1: LANE + RISE }, { x: INNER, from: NORTH, to: SOUTH, y0: LANE + RISE, y1: LANE + RISE * 2 }, { x: OUTER, from: SOUTH, to: NORTH, y0: LANE + RISE * 2, y1: Y }];
/** x0, x1, z0, z1 and height of each landing; the last one reaches the garden */
const X0 = OUTER - HALF - .08, X1 = INNER + HALF + .08;
export const LANDINGS: readonly { x0: number; x1: number; z0: number; z1: number; y: number }[] = [
  { x0: X0, x1: X1, z0: NORTH, z1: NORTH + DEEP, y: LANE + RISE }, { x0: X0, x1: X1, z0: SOUTH - DEEP, z1: SOUTH, y: LANE + RISE * 2 }, { x0: X0, x1: 206.1, z0: NORTH, z1: NORTH + DEEP, y: Y },
];
/** the arcades' face beside it, and the ledge between their two storeys */
const WALL = { x: 205.88, shelf: 403 } as const;
/** That ledge, the city's own, stood out so far that his head met it on the second flight, and there he stuck. The card takes it away, and here it is again without the piece the stair needs */
export const SHELF = { x0: 205.25, x1: 206.15, y0: 402.455, y1: WALL.shelf + .005, runs: [[-143.92, SOUTH - DEEP - .15], [NORTH + DEEP + .15, -115.12]] } as const;
/** where one steps off it on to the lane */
export const FOOT = { x: OUTER, y: LANE, z: SOUTH - .2 } as const;
const HIGH = 1.05, /** so high over a railing he is held */ HOLDS = 5, WOOD: Paint = { scan: 'wood-planks', tint: [1.35, 1.2, 1], wet: .3, grime: .35 }, CANE = plain([.5, .4, .17], { wet: .35, grime: .4 }), TIE = plain([.2, .13, .06], { wet: .1 }), LIME = painted([.72, .7, .62], { wet: .3, grime: .35 });

/** Every edge with a drop: from, to (x, z), its height at both ends, and which way the drop is */
type Edge = readonly [from: readonly [number, number], to: readonly [number, number], y0: number, y1: number, out: 'west' | 'east' | 'north' | 'south'];
export const EDGES: readonly Edge[] = [
  // the flights, on both sides; the inner file's inner side stands before the arcades, which are open
  ...FLIGHTS.flatMap(({ x, from, to, y0, y1 }): Edge[] => [[[x - HALF, from], [x - HALF, to], y0, y1, 'west'], [[x + HALF, from], [x + HALF, to], y0, y1, 'east']]),
  ...LANDINGS.flatMap(({ x0, x1, z0, z1, y }, i): Edge[] => { const n = i !== 1, end = n ? z1 : z0; return [[[x0, z0], [x0, z1], y, y, 'west'], [[x0, end], [x1, end], y, y, n ? 'north' : 'south'], ...(i < 2 ? [[[x1, z0], [x1, z1], y, y, 'east'] as Edge] : [])]; }),
  // the last landing's south side, past the flight that comes up to it
  [[OUTER + HALF, NORTH], [206.1, NORTH], Y, Y, 'south'],
];
/** Under the lowest flight the room runs out: whoever ran in there was wedged between the steps and the lane, and came out no more. A screen of canes shuts it, from where he can't stand upright: along z, and the height under the steps there */
export const SCREEN = { z0: SOUTH + 1, z1: SOUTH + 4.05 } as const, under = (z: number): number => LANE + (z - SOUTH) / (NORTH - SOUTH) * RISE - .2;
const quarter = Math.SQRT1_2;
/** what one walks on, the railings, and over each an unseen edge that holds him alone, on foot (rails.ts says why) */
export function climbSolids(): Solid[] {
  const S = SHELF, shelf = S.runs.map(([z0, z1]): Solid => ({ tone: 'floor', x: (S.x0 + S.x1) / 2, y: (S.y0 + S.y1) / 2, z: (z0 + z1) / 2, hx: (S.x1 - S.x0) / 2, hy: (S.y1 - S.y0) / 2, hz: (z1 - z0) / 2 }));
  const out: Solid[] = LANDINGS.map(({ x0, x1, z0, z1, y }) => ({ tone: 'floor', x: (x0 + x1) / 2, y: y - .08, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: .08, hz: (z1 - z0) / 2 }));
  for (const { x, from, to, y0, y1 } of FLIGHTS) { const run = Math.abs(to - from), long = Math.hypot(run, y1 - y0), a = Math.atan2(y1 - y0, run) * (to > from ? -1 : 1) / 2, cos = run / long; out.push({ tone: 'floor', x, y: (y0 + y1) / 2 - .08 / cos, z: (from + to) / 2, hx: HALF, hy: .08, hz: long / 2, rot: { x: Math.sin(a), y: 0, z: 0, w: Math.cos(a) } }); }
  for (const [[ax, az], [bx, bz], y0, y1, side] of EDGES) {
    const long = side === 'west' || side === 'east', many = y0 === y1 ? 1 : 6;
    // a railing leans as its flight does: in upright pieces it was a hand high at the upper end of each, and he stepped on to it
    const run = Math.hypot(bx - ax, bz - az), a = Math.atan2(y1 - y0, bz - az) / -2, cos = run / Math.hypot(run, y1 - y0), high = HIGH + .1;
    if (many > 1) out.push({ tone: 'wall', x: ax, y: (y0 + y1) / 2 - .1 + high / 2, z: (az + bz) / 2, hx: .04, hy: high / 2 * cos, hz: run / cos / 2, rot: { x: Math.sin(a), y: 0, z: 0, w: Math.cos(a) } });
    // (over it an unseen edge, in six upright pieces: each holds from its lower end to a leap over its upper one)
    for (let i = 0; i < many; i++) {
      const t0 = i / many, t1 = (i + 1) / many, lo = y0 + (y1 - y0) * t0, hi = y0 + (y1 - y0) * t1, x = ax + (bx - ax) * (t0 + t1) / 2, z = az + (bz - az) * (t0 + t1) / 2, half = Math.hypot(bx - ax, bz - az) / many / 2, foot = Math.min(lo, hi) - .1, top = Math.max(lo, hi) + HIGH;
      const wall = (b: number, t: number, thick: number): Solid => ({ tone: 'wall', x, y: (b + t) / 2, z, hx: half, hy: (t - b) / 2, hz: thick, rot: { x: 0, y: long ? quarter : 0, z: 0, w: long ? quarter : 1 } });
      if (many === 1) out.push(wall(foot, lo + HIGH, .04)); out.push({ ...wall(Math.min(lo, hi) + HIGH, top + HOLDS, .04), edge: side === 'east' || side === 'north' ? 1 : -1 });
    }
  }
  const { z0, z1 } = SCREEN, n = 5, d = (z1 - z0) / n; for (let i = 0; i < n; i++) { const a = z0 + d * i, top = under(a); out.push({ tone: 'wall', x: OUTER, y: (LANE + top) / 2, z: a + d / 2, hx: HALF, hy: (top - LANE) / 2, hz: d / 2 }); }
  return [...out, ...shelf];
}

const pole = (s: Shape, a: V3, b: V3, r = .045): void => { s.tube([a, b], r, CANE, 6); };
const tie = (s: Shape, [x, y, z]: V3): void => { turned(s, [x, y - .05, z], [[.062, 0], [.066, .05], [.062, .1]], TIE, 7); };
/** a bamboo railing: two rails, posts, and thin canes crossed between them */
function railing(s: Shape, [[ax, az], [bx, bz], y0, y1]: Edge): void {
  const long = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(long / 1.5)), at = (t: number, up: number): V3 => [ax + (bx - ax) * t, y0 + (y1 - y0) * t + up, az + (bz - az) * t];
  for (const up of [.98, .52]) pole(s, at(0, up), at(1, up), up > .9 ? .04 : .026);
  for (let i = 0; i <= n; i++) { pole(s, at(i / n, -.12), at(i / n, 1.06), .036); tie(s, at(i / n, .98)); }
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; s.tube([at(a, .08), at(b, .5)], .014, CANE, 4); s.tube([at(a, .5), at(b, .08)], .014, CANE, 4); }
}
export function climb(s: Shape, g: Green): void {
  const STEPS = 30;
  for (const { x, from, to, y0, y1 } of FLIGHTS) {
    const dz = (to - from) / STEPS, dy = (y1 - y0) / STEPS;
    for (let i = 0; i < STEPS; i++) { const z = from + dz * i, y = y0 + dy * (i + 1); s.box([x - HALF + .03, y - .045, Math.min(z, z + dz) - .025], [x + HALF - .03, y, Math.max(z, z + dz) + .015], WOOD, { bevel: .006 }); }
    for (const e of [-1, 1]) pole(s, [x + e * (HALF - .06), y0 - .13, from], [x + e * (HALF - .06), y1 - .13, to], .06);
  }
  for (const { x0, x1, z0, z1, y } of LANDINGS) { const n = Math.round((x1 - x0) / .19), w = (x1 - x0) / n; for (let i = 0; i < n; i++) s.box([x0 + i * w + .004, y - .05, z0], [x0 + (i + 1) * w - .004, y, z1], WOOD, { bevel: .005 }); for (const z of [z0 + .1, z1 - .1]) pole(s, [x0 - .15, y - .1, z], [x1, y - .1, z], .055); }
  for (const [z0, z1] of SHELF.runs) s.box([SHELF.x0, SHELF.y0, z0], [SHELF.x1, SHELF.y1, z1], { scan: 'concrete-cast', tint: [1.1, 1.05, .95], wet: .3, grime: .5 }, { bevel: .03 });
  for (const e of EDGES) railing(s, e);
  // the screen under the lowest flight, on its three open sides
  { const { z0, z1 } = SCREEN, cane = (x: number, z: number): void => { s.tube([[x, LANE - .02, z], [x, under(z) - .02, z]], .02, CANE, 5); }, n = Math.round((z1 - z0) / .16), m = Math.round(HALF * 2 / .14); for (let i = 0; i <= n; i++) for (const e of [-1, 1]) cane(OUTER + e * (HALF - .03), z0 + (z1 - z0) * i / n); for (let i = 1; i < m; i++) cane(OUTER - HALF + HALF * 2 * i / m, z1); for (const up of [.7, 1.6]) pole(s, [OUTER - HALF, LANE + up, z1 + .02], [OUTER + HALF, LANE + up, z1 + .02], .024); }
  // the poles that carry it: at both ends and in the middle of the run, outside and between the files, tied where they cross, with long braces outside
  const MID = (OUTER + INNER) / 2, zs = [SOUTH - DEEP + .08, SOUTH, (SOUTH + NORTH) / 2, NORTH, NORTH + DEEP - .08];
  for (const z of zs) for (const x of [X0 - .07, MID, X1 + .07]) { pole(s, [x, LANE - .05, z], [x, x === MID ? Y - .2 : Y + 1.35, z], .06); for (const { y } of LANDINGS) tie(s, [x, y - .1, z]); }
  for (let i = 0; i < 3; i++) { const a = LANE + RISE * i, b = a + RISE; pole(s, [X0 - .13, a, i % 2 ? NORTH : SOUTH], [X0 - .13, b, i % 2 ? SOUTH : NORTH], .042); }
  // at the lane two white stones; and a lantern under a small hood at the foot, on each landing and at the top, so that from below one sees the light climb to the garden
  for (const e of [-1, 1]) s.box([OUTER + e * .8 - .14, LANE - .1, SOUTH - .5], [OUTER + e * .8 + .14, LANE + .62, SOUTH - .2], LIME, { bevel: .03, skip: 'y' });
  for (const [x, y, z] of [[X0 - .07, LANE + 2.6, SOUTH], [X0 - .07, LANE + RISE + 2.75, NORTH + DEEP - .08], [X0 - .07, LANE + RISE * 2 + 2.75, SOUTH - DEEP + .08], [X0 - .07, Y + 1.35, NORTH + DEEP - .08]] as const) { pole(s, [x, y - .3, z], [x + .5, y + .12, z], .03); s.tube([[x + .46, y + .08, z], [x + .46, y - .08, z]], .006, TIE, 4); turned(s, [x + .46, y - .46, z], [[.07, 0], [.13, .06], [.16, .18], [.13, .32], [.07, .38]], plain([1, .84, .6], { glow: .55 }), 12); turned(s, [x + .46, y - .08, z], [[.2, 0], [.03, .1], [0, .11]], BARE, 10); s.lamp({ at: [x + .46, y - .3, z], colour: [1, .74, .46], power: 28, reach: 9, kind: 'lamp' }); }
  // green has climbed up the outer side
  for (const [z, y, wide, drop, flowers] of [[-131.4, Y - 5.6, 2.2, 2.4, .5], [-137.6, LANE + RISE * 2 + .5, 2.6, 3, .3], [-134.6, Y - 1.9, 1.8, 1.6, .65]] as const) g.at([X0 - .1, y, z], -90, () => climber(g, { seed: Math.round(100 - z), near: 0, wide, drop, flowers, out: .35 }));
  // and from the garden's edge it hangs down the arcades, over the upper flight and over the bare wall beside it (not where the red bridge goes through)
  for (const [z, y, wide, drop, flowers, coarse] of [[-133.7, Y, 3.6, 2.7, .6, 1], [-140.4, Y, 2.4, 3.6, .3, 1.4], [-127.5, Y, 1.9, 4.2, .45, 1.2], [-118.6, Y, 3.8, 4.6, .35, 1.7], [-126.3, WALL.shelf, 4.2, 2.6, .2, 1.7], [-119.7, WALL.shelf, 4.4, 3.2, .4, 1.7]] as const) g.at([WALL.x, y - .04, z], -90, () => climber(g, { seed: Math.round(200 - z + y), near: 0, wide, drop, flowers, out: .3, crown: .16, loose: .55, coarse }));
  // petals on the lowest steps, and before them on the lane: whoever stands below shall know what is up there
  petals(g, 1, { x0: OUTER - HALF, x1: OUTER + HALF, z0: SOUTH, z1: SOUTH + 3.6 }, (_, z) => LANE + (Math.floor((z - SOUTH) / (NORTH - SOUTH) * STEPS) + 1) * RISE / STEPS, 90);
  petals(g, 2, { x0: OUTER - 1.5, x1: OUTER + 1, z0: SOUTH - 1.9, z1: SOUTH }, () => LANE + .01, 60);
}

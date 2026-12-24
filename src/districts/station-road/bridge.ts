// The footbridge over the track, up at East Cliff's platform. From the platform's south end an iron stair goes up along the tiled pillars, outside them, with the city
// on its left hand; then planks go over the line, 3 m over the roofs of the trains. In the railing towards the city there is a gap where the menders let their
// ladders down, shut by a little gate (gate.ts): through it one can drop on whatever goes by below (mission 2). Its feet stand on the two portals under the line.
import type { Solid } from '../../core/place';
import type { Shape, V3 } from '../../look/parts/shape';
import { BARE, BLACK, can, DARK, painted, plain, turned } from '../../look/things/make';
import { bar } from '../../zone/city/railing';

/** its middle and half its width (x); the platform's floor, the planks, the ends of the deck (z), and where the stair's foot is */
export const BRIDGE = { x: 187, half: .75, foot: 279.12, deck: 285, z0: -7.1, z1: 5.47, stair: 15.2 } as const;
/** the gap in its railing: in the west, over the middle of the track, so wide to both sides */
export const GAP = { x: BRIDGE.x - BRIDGE.half, z: -.7, half: .85 } as const;
/** the landing at the stair's foot, out from between the last two pillars */
const LAND = { x0: 186.2, x1: 190.35, z0: 15.2, z1: 17.35 } as const, STEPS = 33, HIGH = 1.02;
/** The platform's own railing between its tiled pillars (x, and from where to where in z). The city's ran past the stair's landing, too: hidden, but firm, and nobody came on to it (card.ts, `gone`) */
const EDGE = { x: 190.5, runs: [/* (its end by the track, open once over 20 m) */ [1.6, 5], [5.9, 8.5], [10.35, 13.85], [14.75, LAND.z0], [LAND.z1, 18.3]] } as const;
/** Whoever misses the train may land on the girders under the platform's edge, 1.7 m down, and no leap took him up again: six iron steps, between two of the columns there, and the railing is open at their head */
const BACK = { x: 190.1, z0: 8.5, z1: 9.38, foot: 277.38, /** (and across from them a railing: whoever runs down them would run on over the girders' far edge) */ guard: 187.95, rim: 277.8, steps: 6, run: .25, rise: (BRIDGE.foot - 277.38) / 7 } as const;
/** two posts that carry its lamps, by the ends of the deck. One can stand half behind them */
export const POSTS: readonly number[] = [-4.6, 4.7];
const { x: X, half: W, foot: F, deck: D, z0: Z0, z1: Z1, stair: S } = BRIDGE, RUN = (S - Z1) / STEPS, RISE = (D - F) / (STEPS + 1), POST = { x: X + W - .16, half: .13, high: 2.9 } as const;
const IRON = painted([.045, .1, .085], { wet: .5, grime: .85 }), RAILS = painted([.3, .07, .045], { wet: .5, grime: .8 }), GLOW = plain([1, .8, .5], { glow: .8 }), STRIPE = painted([.42, .28, .03], { grime: .7 });

/** a railing from a to b on the floor: posts, a handrail, a lower bar, and iron crossed between them */
function railing(s: Shape, a: V3, b: V3): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(long / 1.25)), at = (t: number, up: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t];
  s.tube([at(0, HIGH), at(1, HIGH)], .032, RAILS, 7, true); s.tube([at(0, .14), at(1, .14)], .018, IRON, 5); s.tube([at(0, HIGH - .14), at(1, HIGH - .14)], .014, IRON, 4);
  for (let i = 0; i <= n; i++) { s.tube([at(i / n, -.1), at(i / n, HIGH)], .024, IRON, 6); if (i < n) { s.tube([at(i / n, .14), at((i + 1) / n, HIGH - .14)], .01, IRON, 4); s.tube([at((i + 1) / n, .14), at(i / n, HIGH - .14)], .01, IRON, 4); } }
}
/** a leg of two irons with bars across, from the portal up to the planks */
function leg(s: Shape, z: number, from: number, to: number): void {
  for (const x of [X - .6, X + .6]) { s.box([x - .08, from, z - .1], [x + .08, to, z + .1], IRON, { bevel: .012 }); s.box([x - .2, from, z - .22], [x + .2, from + .05, z + .22], IRON); }
  for (let y = from + .6; y + 2 < to; y += 2.4) { s.tube([[X - .6, y, z], [X + .6, y + 2, z]], .022, IRON, 5); s.tube([[X + .6, y, z], [X - .6, y + 2, z]], .022, IRON, 5); s.tube([[X - .6, y, z], [X + .6, y, z]], .026, IRON, 5); }
}
/** The hands of the platform's clock (things.ts), whose light face looks to the train: twenty to seven, for the Rail King is on time (missions/m01-m05.md, M2). And a lamp over it */
function hands(s: Shape): void {
  const [x, y, z] = [194.9, F + 2.49, 3.4 - .19], hand = (turn: number, far: number, thick: number, out: number): void => { const a = turn * Math.PI * 2, at = (l: number): V3 => [x - Math.sin(a) * l, y + Math.cos(a) * l, z - out]; s.tube([at(-far * .2), at(far)], thick, BLACK, 5, true); };
  hand((6 + 40 / 60) / 12, .22, .014, .006); hand(40 / 60, .35, .009, .014); s.lamp({ at: [x, y + .75, z - .75], colour: [1, .84, .6], power: 9, reach: 3, kind: 'lamp' });
}
export function bridge(s: Shape): void {
  hands(s);
  // the landing, on brackets from the platform's edge
  s.box([LAND.x0, F - .1, LAND.z0], [LAND.x1, F, LAND.z1], DARK, { bevel: .01 }); for (const z of [LAND.z0 + .1, LAND.z1 - .1]) { s.box([LAND.x0, F - .28, z - .05], [LAND.x1, F - .1, z + .05], IRON); s.tube([[LAND.x0 + .3, F - .25, z], [190.3, F - 1.6, z]], .035, IRON, 5); }
  // the stair: plates between two long irons
  for (const x of [X - W, X + W]) for (const up of [-.02, -.2]) s.tube([[x, F + up, S], [x, D + up, Z1]], .04, IRON, 5); for (let i = 0; i < STEPS; i++) { const y = F + RISE * (i + 1), z = S - RUN * i; s.box([X - W, y - .035, z - RUN - .02], [X + W, y, z], DARK); s.box([X - W, y - .005, z - .035], [X + W, y + .004, z], STRIPE); }
  // the steps from the girders back to the platform
  for (let i = 1; i <= BACK.steps; i++) { const y = F - BACK.rise * i, x = BACK.x - BACK.run * i; s.box([x - .02, y - .035, BACK.z0], [x + BACK.run, y, BACK.z1], DARK); s.box([x - .025, y - .005, BACK.z0], [x + .02, y + .004, BACK.z1], STRIPE); }
  for (const z of [BACK.z0, BACK.z1]) s.tube([[BACK.x + .1, F - .06, z], [BACK.x - BACK.run * BACK.steps - .1, BACK.foot, z]], .035, IRON, 5);
  railing(s, [BACK.guard, BACK.rim, 7.2], [BACK.guard, BACK.rim, 10.7]);
  // the planks, on two irons
  for (const x of [X - W + .1, X + W - .1]) s.box([x - .06, D - .36, Z0], [x + .06, D - .06, Z1], IRON); const n = Math.floor((Z1 - Z0) / .2); for (let i = 0; i < n; i++) s.box([X - W - .03 + (i * 7 % 5) * .008, D - .055, Z0 + i * .2 + .008], [X + W + .03 - (i * 5 % 7) * .006, D, Z0 + (i + 1) * .2 - .006], BARE);
  leg(s, 6.2, 271.5, D - .5); leg(s, -6.9, 271.5, D - .1); leg(s, LAND.z1 - .2, 277.4, F - .1);
  // railings, and the gap with a yellow edge
  for (const [a, b] of EDGE.runs) railing(s, [EDGE.x, F, a], [EDGE.x, F, b]);
  const w = X - W, e = X + W; railing(s, [e, D, Z0], [e, D, Z1]); railing(s, [w, D, Z0], [w, D, GAP.z - GAP.half]); railing(s, [w, D, GAP.z + GAP.half], [w, D, Z1]); railing(s, [w, D, Z0], [e, D, Z0]); for (const x of [w, e]) railing(s, [x, F + RISE, S], [x, D, Z1]);
  railing(s, [LAND.x0, F, LAND.z0], [LAND.x0, F, LAND.z1]); railing(s, [LAND.x0, F, LAND.z1], [LAND.x1, F, LAND.z1]); railing(s, [e, F, LAND.z0], [LAND.x1, F, LAND.z0]);
  s.box([w - .04, D - .002, GAP.z - GAP.half], [w + .12, D + .006, GAP.z + GAP.half], STRIPE);
  // its lamps
  for (const z of POSTS) {
    const { x, half: h, high } = POST; s.box([x - h, D, z - h], [x + h, D + high, z + h], IRON, { bevel: .02 }); s.box([x - h - .05, D, z - h - .05], [x + h + .05, D + .22, z + h + .05], IRON, { bevel: .02 }); s.tube([[x, D + high - .25, z], [x - .35, D + high + .05, z], [x - .62, D + high - .08, z]], .028, IRON, 7, true);
    turned(s, [x - .62, D + high - .34, z], [[.24, 0], [.25, .012], [.2, .08], [.07, .17], [.03, .26], [0, .27]], IRON, 16); can(s, [x - .62, D + high - .37, z], .045, .1, GLOW, 10); s.lamp({ at: [x - .62, D + high - .5, z], colour: [1, .8, .56], power: 8, reach: 7.5, kind: 'lamp' });
  }
}

const between = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, tone: 'floor' });
/** those steps for whoever feels the floors: the slope he goes up on is steeper than they take for a way, and each step is no higher than one takes in passing. Down to the girders, or a floor would lie under them, and up against the platform: they feel for his feet beside him, and there is a hand's width between */
export const backTreads = (): Solid[] => Array.from({ length: BACK.steps + 1 }, (_, i) => between(BACK.x - BACK.run * i, BACK.x - BACK.run * i + (i ? BACK.run : .25), BACK.foot - .3, BRIDGE.foot - BACK.rise * i, BACK.z0, BACK.z1));
/** and which of the solids is that slope */ export const isBackSlope = (q: Solid): boolean => !!q.hull && Math.abs(q.z - (BACK.z0 + BACK.z1) / 2) < .01 && q.x > BACK.guard && q.x < BACK.x;
/** what one stands on there, and the railings, higher than they are drawn: nobody is to fall off a stair while he looks for his way */
export function bridgeSolids(): Solid[] {
  const w = X - W, e = X + W, T = .05, UP = 1.15, all: Solid[] = [between(LAND.x0, LAND.x1, F - .12, F, LAND.z0, LAND.z1), between(w, e, D - .3, D, Z0, Z1)], wall = (x0: number, x1: number, y: number, z0: number, z1: number): number => all.push({ ...between(x0, x1, y, y + UP, z0, z1), tone: 'wall' });
  for (let i = 0; i < STEPS; i++) all.push(between(w, e, F + RISE * (i + 1) - .3, F + RISE * (i + 1), S - RUN * (i + 1) - .02, S - RUN * i));
  // (a slope under those steps, 46 degrees: they are steeper than he climbs step by step)
  { const x0 = BACK.x - BACK.run * BACK.steps - .15, x1 = BACK.x + .05, m: Solid = between(x0, x1, BACK.foot - .3, F, BACK.z0, BACK.z1), hull = [[x0, BACK.foot - .3], [x0, BACK.foot], [x1, F], [x1, BACK.foot - .3]].flatMap(([x, y]) => [BACK.z0, BACK.z1].flatMap((z) => [x! - m.x, y! - m.y, z - m.z])); all.push({ ...m, hull }, bar([BACK.guard, BACK.rim, 7.2], [BACK.guard, BACK.rim, 10.7])); }
  // (upright at their ends: turned with the stair they left a hole at its foot)
  for (const x of [w - T, e + T]) all.push(bar([x, F, S], [x, D, Z1], undefined, T));
  wall(e, e + 2 * T, D, Z0, Z1); wall(w - 2 * T, w, D, Z0, GAP.z - GAP.half); wall(w - 2 * T, w, D, GAP.z + GAP.half, Z1); wall(w, e, D, Z0 - 2 * T, Z0);
  wall(LAND.x0 - 2 * T, LAND.x0, F, LAND.z0, LAND.z1); wall(LAND.x0, LAND.x1, F, LAND.z1, LAND.z1 + 2 * T); wall(e, LAND.x1, F, LAND.z0 - 2 * T, LAND.z0);
  for (const [a, b] of EDGE.runs) wall(EDGE.x - T, EDGE.x + T, F, a, b);
  // (and over them what no leap gets past: along the line, at the landing's two sides, east of the stair and of the planks, and at the platform's edge)
  const edge = (x: number, z: number, half: number, y: number, out: 'east' | 'west' | 'north' | 'south'): number => { const t = out === 'east' || out === 'west' ? Math.PI / 4 : 0; return all.push({ tone: 'wall', x, y: y + UP + 4, z, hx: half, hy: 4, hz: T, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }, edge: out === 'east' || out === 'south' ? 1 : -1 }); }, mid = (LAND.x0 + LAND.x1) / 2;
  edge(mid, LAND.z1 + T, (LAND.x1 - LAND.x0) / 2, F, 'south'); edge((e + LAND.x1) / 2, LAND.z0 - T, (LAND.x1 - e) / 2, F, 'north'); edge(e + T, (Z0 + Z1) / 2, (Z1 - Z0) / 2, D, 'east'); for (const [a, b] of EDGE.runs) edge(EDGE.x, (a + b) / 2, (b - a) / 2, F, 'west');
  edge(BACK.guard, 8.95, 1.75, BACK.rim, 'west');
  for (let i = 0; i < 6; i++) { const z = S - (S - Z1) * (i + .5) / 6; edge(e + T, z, (S - Z1) / 12, F + (D - F) * i / 6, 'east'); }
  for (const z of POSTS) all.push({ ...between(POST.x - POST.half, POST.x + POST.half, D, D + POST.high, z - POST.half, z + POST.half), tone: 'wall' }); return all;
}

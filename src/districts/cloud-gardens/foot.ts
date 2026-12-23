// The footbridge from the upper landing to the last lawn: two straight lengths over the drop that meet on a pillar, and on the pillar a small roof with a lantern.
// The steel under it and the way over it are the city's own. All of it comes from one line, LINE: what is drawn, what stops him, and the unseen edge over the railings.
import type { Solid } from '../../core/place';
import type { Green } from '../../look/green/green';
import { climber } from '../../look/green/plants';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { painted, plain, turned } from '../../look/things/make';
import { TOP, type XZ } from './where';

/** the middle of the way: from the landing over the pillar to the lawn */
export const LINE: readonly XZ[] = [[229.7, -117.6], [227.3, -90.1], [238.6, -63]];
/** m from the middle to a railing's middle (2.2 m stay free between them), and a railing's height */
const HALF = 1.16, HIGH = 1.05, /** so high over it he is held */ HOLDS = 8;
/** The plain house behind the pillar, higher than all gardens: where its two sides that one sees from there have their upper edge, and which way they look (degrees) */
const HOUSE: readonly { at: V3; turn: number; wide: number; drop: number; flowers: number }[] = [
  { at: [234.7, 434.6, -87.1], turn: -65, wide: 5.2, drop: 9.5, flowers: .5 }, { at: [236.4, 434.6, -83.4], turn: -65, wide: 4.4, drop: 6.5, flowers: .15 }, { at: [241.2, 434.6, -92.7], turn: -155, wide: 5, drop: 11, flowers: .35 }, { at: [237, 434.6, -90.8], turn: -155, wide: 4.2, drop: 7.5, flowers: .6 },
];
const STONE: Paint = { scan: 'concrete-cast', tint: [1.7, 1.66, 1.56], wet: .25, grime: .45 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.3, .9, .66], wet: .35, grime: .3 }, PLANKS: Paint = { scan: 'wood-planks', tint: [1.3, 1.16, .98], wet: .3, grime: .35 }, TILE: Paint = { scan: 'roof-tiles', tint: [.62, .8, .74], wet: .4, grime: .5 }, LIME = painted([.72, .69, .62], { wet: .2, grime: .35 }), BRASS = plain([.62, .43, .16], { metal: 1, wet: .7 }), PAPER = plain([1, .72, .42], { glow: .45 });

/** a straight piece: from where to where, `turn` as Shape.at takes it so that its x runs along the piece */
export interface Run { from: XZ; to: XZ; long: number; turn: number }
const run = (from: XZ, to: XZ): Run => { const dx = to[0] - from[0], dz = to[1] - from[1]; return { from, to, long: Math.hypot(dx, dz), turn: Math.atan2(-dz, dx) * 180 / Math.PI }; };
export const LEGS: readonly Run[] = LINE.slice(1).map((to, i) => run(LINE[i]!, to));
/** a line beside the way, `off` m to the side where a run's z looks; in the bend both lengths meet on its corner */
function beside(off: number): XZ[] {
  const side = LEGS.map(({ from, to, long }): XZ => [-(to[1] - from[1]) / long, (to[0] - from[0]) / long]);
  return LINE.map(([x, z], i) => { const a = side[Math.max(0, i - 1)]!, b = side[Math.min(side.length - 1, i)]!, k = off / (1 + a[0] * b[0] + a[1] * b[1]); return [x + (a[0] + b[0]) * k, z + (a[1] + b[1]) * k]; });
}
/** the four lengths of railing; `side`: 1 where a run's own z looks outward, -1 where it looks inward */
export const RAILINGS: readonly (Run & { side: 1 | -1 })[] = ([1, -1] as const).flatMap((side) => { const p = beside(side * HALF); return p.slice(1).map((to, i) => ({ ...run(p[i]!, to), side })); });
const upright = ({ from, to, long, turn }: Run, y0: number, y1: number, half: number): Solid => ({ tone: 'wall', x: (from[0] + to[0]) / 2, y: (y0 + y1) / 2, z: (from[1] + to[1]) / 2, hx: long / 2, hy: (y1 - y0) / 2, hz: half, rot: { x: 0, y: Math.sin(turn * Math.PI / 360), z: 0, w: Math.cos(turn * Math.PI / 360) } });
/** Stone across the way: over the seam between landing and steel, where the city leaves a gap of 18 cm that he can catch in, and half a step up to the lawn, which lies
 *  40 cm higher. `along`: metres from the first length's beginning, and from the second one's end; `up`: its top over the way */
const SILLS = [{ leg: 0, a: -.45, b: .35, up: .012 }, { leg: 1, a: LEGS[1]!.long - 1.12, b: LEGS[1]!.long - .3, up: .2 }] as const;
const sill = ({ leg, a, b, up }: (typeof SILLS)[number]): Solid => { const { from, to, long, turn } = LEGS[leg]!, t = (a + b) / 2 / long; return { ...upright({ from, to, long, turn }, TOP - .4, TOP + up, HALF - .06), tone: 'floor', x: from[0] + (to[0] - from[0]) * t, z: from[1] + (to[1] - from[1]) * t, hx: (b - a) / 2 }; };
/** the railings themselves, and over each an unseen edge that holds him alone, on foot (rails.ts says why) */
export const footSolids = (): Solid[] => [...SILLS.map(sill), ...RAILINGS.flatMap((r) => [upright(r, TOP - .1, TOP + HIGH, .06), { ...upright(r, TOP + HIGH, TOP + HIGH + HOLDS, .05), edge: r.side }])];

function railing(s: Shape, { from, long, turn, side }: Run & { side: 1 | -1 }): void {
  const bays = Math.round(long / 1.9), step = long / bays;
  s.at([from[0], TOP, from[1]], turn, () => {
    s.box([0, .92, -.055], [long, 1, .055], WOOD, { bevel: .015 }); for (const y of [.14, .7]) s.box([0, y, -.022], [long, y + .045, .022], WOOD, { skip: 'xX' });
    // (the bridge's side, a pale board under the railing that hides the steel's upper edge)
    s.box([0, -.34, side * .04 - .04], [long, .06, side * .04 + .04], LIME, { bevel: .015 });
    for (let i = 0; i <= bays; i++) { const x = Math.min(long - .05, Math.max(.05, i * step)); s.box([x - .05, 0, -.05], [x + .05, 1.06, .05], WOOD, { bevel: .01, skip: 'y' }); s.box([x - .065, 1.06, -.065], [x + .065, 1.1, .065], BRASS, { bevel: .012 }); }
    for (let i = 0; i < bays; i++) {
      for (let k = 1; k < 8; k++) { const x = (i + k / 8) * step; s.box([x - .013, .185, -.013], [x + .013, .7, .013], WOOD, { skip: 'yY' }); }
      // over the middle bar a cloud's curl in brass in every other bay
      if (i % 2) { const m = (i + .5) * step; s.tube(Array.from({ length: 15 }, (_, k): V3 => { const a = k / 14 * Math.PI * 3.2, q = .085 - .062 * k / 14; return [m - .1 + Math.cos(a) * q, .82 + Math.sin(a) * q * .9, 0]; }), .009, BRASS, 5); s.tube([[m - .02, .8, 0], [m + .1, .76, 0], [m + .34, .78, 0]], .009, BRASS, 5); }
    }
  });
}
/** the roof on the pillar: four posts outside the railings, four swept faces of tiles, a lantern under it */
function shelter(s: Shape): void {
  const [x, z] = LINE[1]!, turn = (LEGS[0]!.turn + LEGS[1]!.turn) / 2, W = 1.42, H = 2.75;
  s.at([x, TOP, z], turn, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) { s.box([a * W - .075, -.3, b * W - .075], [a * W + .075, H, b * W + .075], WOOD, { bevel: .015, skip: 'yY' }); s.box([a * W - .11, -.3, b * W - .11], [a * W + .11, .22, b * W + .11], LIME, { bevel: .02, skip: 'y' }); }
    for (const k of [-1, 1]) { s.box([-W - .3, H - .16, k * W - .06], [W + .3, H, k * W + .06], WOOD, { bevel: .01 }); s.box([k * W - .06, H - .1, -W - .3], [k * W + .06, H + .06, W + .3], WOOD, { bevel: .01 }); }
    const out = W + .8, rings = 6, at = (i: number, k: number): V3 => { const t = i / rings, r = out * (1 - t) + .05, a = k / 8 * Math.PI * 2 + Math.PI / 4, corner = k % 2 === 0, far = r * (corner ? Math.SQRT2 : 1); return [Math.cos(a) * far, H + .04 + 1.15 * t ** 1.7 + (corner ? .26 * (1 - t) ** 3 : 0), Math.sin(a) * far]; };
    for (let i = 0; i < rings; i++) for (let k = 0; k < 8; k++) { const a = at(i, k), b = at(i, k + 1), c = at(i + 1, k + 1), d = at(i + 1, k); s.quad(b, a, d, c, TILE, { uv: [[k + 1, i * .4], [k, i * .4], [k, i * .4 + .4], [k + 1, i * .4 + .4]] }); if (!i) s.quad(a, b, [b[0] * .3, H + .05, b[2] * .3], [a[0] * .3, H + .05, a[2] * .3], WOOD); }
    for (let k = 0; k < 8; k += 2) s.tube(Array.from({ length: rings + 1 }, (_, i): V3 => { const p = at(i, k); return [p[0], p[1] + .03, p[2]]; }), .05, TILE, 6);
    turned(s, [0, H + 1.12, 0], [[.12, 0], [.13, .08], [.06, .14], [.1, .24], [.05, .36], [0, .42]], BRASS, 10);
    s.tube([[0, H, 0], [0, H - .2, 0]], .008, WOOD, 4); turned(s, [0, H - .68, 0], [[.1, 0], [.17, .07], [.21, .2], [.21, .28], [.17, .41], [.1, .48]], PAPER, 14); s.lamp({ at: [0, H - .5, 0], colour: [1, .74, .46], power: 24, reach: 9, kind: 'lamp' });
  });
}
/** where creepers hang over the outer sides, more of them near the pillar: which railing, how far along it (0 to 1), how wide and long, how much in flower */
const HANGS = [[0, .16, 1.8, 1.1, 0], [0, .78, 2.8, 2.4, .5], [1, .2, 2.4, 2, .2], [1, .84, 1.9, 1.2, .4], [2, .7, 2.2, 1.7, .3], [3, .26, 2.8, 2.5, .55], [3, .72, 1.7, 1, 0]] as const;
/** `s`: a shape of its own, so that it isn't drawn while he looks away from it */
export function footbridge(s: Shape, g: Green): void {
  for (const { from, long, turn } of LEGS) s.at([from[0], TOP, from[1]], turn, () => { const n = Math.round(long / .24); for (let i = 0; i < n; i++) s.box([i * long / n + .005, -.02, -HALF + .04], [(i + 1) * long / n - .005, .03, HALF - .04], PLANKS, { skip: 'y' }); });
  for (const { leg, a, b, up } of SILLS) { const { from, turn } = LEGS[leg]!; s.at([from[0], TOP, from[1]], turn, () => { s.box([a, -.3, -HALF + .06], [b, up + .024, HALF - .06], STONE, { bevel: .012, skip: 'y' }); }); }
  for (const r of RAILINGS) railing(s, r); shelter(s);
  for (const [i, along, wide, drop, flowers] of HANGS) { const r = RAILINGS[i]!; g.at([r.from[0] + (r.to[0] - r.from[0]) * along, TOP + .5, r.from[1] + (r.to[1] - r.from[1]) * along], r.turn + (r.side > 0 ? 0 : 180), () => climber(g, { seed: 40 + i * 7 + Math.round(along * 10), near: 0, wide, drop, flowers, out: .35, crown: .5 })); }
  HOUSE.forEach(({ at, turn, wide, drop, flowers }, i) => { g.at(at, turn, () => climber(g, { seed: 60 + i, near: 0, wide, drop, flowers, coarse: 1.8 })); });
}

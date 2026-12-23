// The shapes of the high bridge, for a worker (src/zone/city/shapes.ts). From the clinic to the middle: white tiles with a band of jade, a white railing, round lamps of milk glass.
// From the middle to the road: pale stone with a dark band, bronze rings between piers, trees cut square. Over the middle a roof on eight posts, and under it all one steel truss.
import type { Block } from '../../look/kit/block';
import { Green, type RGB } from '../../look/green/green';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { between, plain } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { ALABASTER, BAND, BRONZE, COVE, PALE, WALL } from '../four-towers/stone';
import { W } from '../white-wards/paint';
import { BAYS, BENCHES, DECK, END, FOOT, HALF, HEDGE, HIGH, JOIN, LAMPS, on, PORTAL, rail, RAIL, ROAD, ROOF, SEAM, SIDES, solids, stairs, STEPS, TREE, TREES, TURN } from './plan';

const STEEL: Paint = { scan: 'metal-green', tint: [.42, .62, .58], wet: .5, grime: .7 }, UNDER: Paint = { scan: 'concrete-stained', tint: [.62, .62, .6], wet: .3, grime: .9 }, PIPE: Paint = { scan: 'metal-flaking', tint: [.75, .72, .66], wet: .5, grime: .8 };
const MILK = plain([.86, .95, 1], { glow: .42 }), PAPER = plain([1, .74, .46], { glow: .3 }), ROOFTILE: Paint = { scan: 'metal-green', tint: [.36, .78, .66], wet: .85, grime: .35 }, CEIL: Paint = { scan: 'wood-planks', tint: [1.15, .86, .6], grime: .25 };
const COLD = [.8, .94, 1] as const, WARM = [1, .7, .4] as const;
type P = readonly [number, number];

/** the paving, 12 mm over the deck; [s0, s1] by [a0, a1] */
function flat(wet: Shape, s0: number, s1: number, a0: number, a1: number, paint: Paint, y = .012): void { wet.quad([s0, y, a1], [s1, y, a1], [s1, y, a0], [s0, y, a0], paint, { uv: [[s0, -a1], [s1, -a1], [s1, -a0], [s0, -a0]] }); }
function paving(wet: Shape): void {
  const r = dice(1519), near = ROOF.from, far = ROOF.to;
  // white: small tiles, a line of dark green and a hand of jade along either side
  flat(wet, -.5, near, -2.05, 2.05, W.walk); for (const e of SIDES) { const b = (a: number, c: number, p: Paint): void => flat(wet, -.5, near, Math.min(e * a, e * c), Math.max(e * a, e * c), p); b(2.05, 2.1, W.line); b(2.1, 2.4, W.jade); b(2.4, HALF, W.walk); }
  // stone: slabs of 1.6 m, two across, each a little lighter or darker
  const n = Math.round((END - far) / 1.6), long = (END - far) / n; for (let i = 0; i < n; i++) for (const e of SIDES) { const m = between(r, .92, 1.06), s0 = far + i * long; flat(wet, s0, s0 + long - .008, e < 0 ? -2.1 : .004, e < 0 ? -.004 : 2.1, { ...PALE, tint: [1.35 * m, 1.3 * m, 1.2 * m] }); }
  for (const e of SIDES) { const b = (a: number, c: number, p: Paint): void => flat(wet, far, END, Math.min(e * a, e * c), Math.max(e * a, e * c), p); b(2.1, 2.14, BRONZE); b(2.14, 2.44, BAND); b(2.44, HALF, PALE); } flat(wet, far, END, -2.1, 2.1, BAND, .004);
  // under the roof the two meet: white from the west, stone from the east, in teeth that reach into one another
  const w = 2 * HALF / 10; for (let i = 0; i < 10; i++) { const a = -HALF + i * w, m = SEAM + (i % 2 ? .9 : -.9); flat(wet, near, m, a, a + w, W.walk); flat(wet, m, far, a, a + w, PALE); flat(wet, m - .02, m + .02, a, a + w, BRONZE, .016); }
  for (const b of BAYS) { const [a0, a1] = b.side < 0 ? [-b.out, -HALF] : [HALF, b.out], p = (s: number): Paint => (s < SEAM - .1 ? W.floor : PALE), cut = b.from < SEAM && b.to > SEAM ? [b.from, SEAM, b.to] : [b.from, b.to]; cut.slice(1).forEach((s, i) => flat(wet, cut[i]!, s, a0, a1, p(cut[i]!))); }
}
/** white: posts with a chrome hand rail and three thin bars */
function white(s: Shape, long: number): void {
  const n = Math.max(1, Math.round(long / 1.7)); for (let i = 0; i <= n; i++) { const x = long * i / n; s.box([x - .03, -.1, -.03], [x + .03, HIGH - .05, .03], W.enamel, { skip: 'yY', bevel: .006 }); s.box([x - .07, 0, -.07], [x + .07, .05, .07], W.enamel, { skip: 'y' }); }
  s.tube([[0, HIGH - .03, 0], [long, HIGH - .03, 0]], .034, W.chrome, 8, true); for (const y of [.3, .55, .8]) s.tube([[0, y, 0], [long, y, 0]], .012, W.enamel, 5); s.box([0, 0, -.05], [long, .16, .05], W.jade, { skip: 'y', bevel: .008 });
}
/** stone and bronze, as on Tower Road: three rings to a bay */
function rings(s: Shape, long: number): void {
  const n = Math.max(1, Math.round(long / 3.1)), w = long / n, k = Math.min(.345, (w - .5) / 6.4);
  for (let i = 0; i <= n; i++) { s.box([i * w - .17, 0, -.17], [i * w + .17, 1.02, .17], WALL, { skip: 'y', bevel: .015 }); s.box([i * w - .22, 1.02, -.2], [i * w + .22, 1.12, .2], WALL, { bevel: .02 }); }
  for (let i = 0; i < n; i++) { const a = i * w + .17, b = (i + 1) * w - .17, m = (a + b) / 2; s.box([a, 0, -.12], [b, .2, .12], WALL, { skip: 'yxX', bevel: .015 }); s.box([a, .98, -.06], [b, 1.05, .06], BRONZE, { skip: 'xX', bevel: .012 }); s.box([a, .24, -.02], [b, .28, .02], BRONZE, { skip: 'xX' });
    for (const e of [-1, 0, 1]) s.tube(Array.from({ length: 19 }, (_, j): V3 => { const t = j / 18 * Math.PI * 2; return [m + e * k * 2.26 + Math.cos(t) * k, .63 + Math.sin(t) * .345, 0]; }), .014, BRONZE, 4); }
}
function railings(s: Shape): void {
  for (const side of SIDES) { const line = rail(side); line.slice(1).forEach((q, i) => {
    const p = line[i]!; if (q[0] === HEDGE) return void s.box([END - .16, ROAD - DECK, Math.min(side * STEPS.half, side * (STEPS.half + STEPS.wall))], [HEDGE, HIGH, Math.max(side * STEPS.half, side * (STEPS.half + STEPS.wall))], WALL, { bevel: .02 });
    const put = (a: P, b: P, by: typeof white): void => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]); if (long > .3) s.at([a[0], 0, a[1]], Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / Math.PI, () => by(s, long)); };
    if (p[0] < SEAM && q[0] > SEAM) { put(p, [SEAM, p[1]], white); put([SEAM, p[1]], q, rings); } else put(p, q, p[0] < SEAM ? white : rings); }); }
}
function lamps(s: Shape): void {
  for (const [x, side] of LAMPS) { const a = side * (RAIL - .26);
    if (x < SEAM) { s.tube([[x, 0, a], [x, 2.85, a]], .035, W.enamel, 8); s.tube([[x, 0, a], [x, .3, a]], .07, W.jade, 10, true); for (const y of [2.86, 2.95, 3.06, 3.17, 3.25]) { const k = Math.sqrt(Math.max(.03, 1 - ((y - 3.06) / .21) ** 2)) * .2; s.tube([[x, y - .055, a], [x, y + .055, a]], k, MILK, 12, true); } s.lamp({ at: [x, 3, a - side * .3], colour: COLD, power: 44, reach: 12, kind: 'lamp' }); }
    else { s.box([x - .1, 0, a - .1], [x + .1, 1.1, a + .1], WALL, { skip: 'y', bevel: .015 }); s.box([x - .035, 1.1, a - .035], [x + .035, 2.5, a + .035], BRONZE, { skip: 'y' }); s.box([x - .11, 2.5, a - .11], [x + .11, 3.05, a + .11], ALABASTER, { bevel: .02 }); for (const y of [2.47, 3.05]) s.box([x - .14, y, a - .14], [x + .14, y + .04, a + .14], BRONZE, { bevel: .01 }); s.lamp({ at: [x, 2.8, a - side * .3], colour: WARM, power: 40, reach: 11, kind: 'lamp' }); } }
}
/** where it leaves the clinic: two white piers with a band of jade, a flat arch over them, a long cold light under it. And at the road two piers of stone with lamps of alabaster */
function gates(s: Shape): void {
  for (const e of SIDES) { const a0 = Math.min(e * 2.35, e * 3), a1 = Math.max(e * 2.35, e * 3); s.box([PORTAL - .4, 0, a0], [PORTAL + .4, 1.1, a1], W.jade, { skip: 'yY' }); s.box([PORTAL - .42, 1.1, a0 - .02], [PORTAL + .42, 1.16, a1 + .02], W.line); s.box([PORTAL - .4, 1.16, a0], [PORTAL + .4, 3.7, a1], W.tile, { skip: 'yY' }); }
  s.box([PORTAL - .5, 3.7, -3.15], [PORTAL + .5, 4.3, 3.15], W.wall, { bevel: .05 }); s.box([PORTAL - .52, 3.82, -3.17], [PORTAL + .52, 3.94, 3.17], W.jade, { skip: 'yY' }); s.box([PORTAL - .06, 3.64, -2.2], [PORTAL + .06, 3.7, 2.2], MILK, { skip: 'Y' }); s.lamp({ at: [PORTAL, 3.4, 0], colour: COLD, power: 60, reach: 12, kind: 'lamp' });
  for (const e of SIDES) { const a = e * (STEPS.half + .3); s.box([END - .5, 0, a - .3], [END + .1, 2.3, a + .3], WALL, { skip: 'y', bevel: .025 }); s.box([END - .56, 2.3, a - .36], [END + .16, 2.42, a + .36], WALL, { bevel: .025 }); s.box([END - .36, 2.42, a - .16], [END - .04, 2.9, a + .16], ALABASTER, { bevel: .02 }); s.box([END - .4, 2.9, a - .2], [END, 2.96, a + .2], BRONZE, { bevel: .012 }); s.lamp({ at: [END - .7, 2.6, a - e * .5], colour: WARM, power: 32, reach: 9, kind: 'lamp' }); }
}
function steps(wet: Shape, s: Shape): void {
  for (const [i, q] of stairs().entries()) { const was = i ? stairs()[i - 1]!.up : 0, w = STEPS.half; flat(wet, q.s0 - .02, q.s1, -w, w, PALE, q.up + .012); wet.quad([q.s0 - .02, q.up, w], [q.s0 - .02, q.up, -w], [q.s0 - .02, was + .012, -w], [q.s0 - .02, was + .012, w], PALE); s.box([q.s0 - .035, was - .035, -w], [q.s0 - .02, was - .018, w], COVE); }
  flat(wet, FOOT - .02, HEDGE, -STEPS.half, STEPS.half, PALE, ROAD - DECK + .012); s.box([END, -3, -STEPS.half - .28], [HEDGE - .4, ROAD - DECK - .02, STEPS.half + .28], UNDER, { skip: 'Y' });
}
/** the roof: ribs of bronze, boards between them, green tin over it with a ridge, and paper lamps */
function roof(s: Shape): void {
  const { from, to, posts, half, eaves, top } = ROOF, rise = (a: number): number => eaves + (top - eaves) * Math.cos(a / 3.5 * Math.PI / 2) ** .8, line = Array.from({ length: 13 }, (_, i) => -3.45 + i * 6.9 / 12);
  for (const x of posts) for (const e of SIDES) { s.tube([[x, 0, e * half], [x, eaves + .2, e * half]], .075, BRONZE, 10); s.box([x - .15, 0, e * half - .15], [x + .15, .3, e * half + .15], WALL, { skip: 'y', bevel: .02 }); s.box([x - .12, eaves - .12, e * half - .12], [x + .12, eaves + .1, e * half + .12], BRONZE, { bevel: .015 }); }
  for (const e of SIDES) s.box([from, eaves + .06, e * half - .06], [to, eaves + .2, e * half + .06], BRONZE, { bevel: .012 });
  for (let i = 0; i + 1 < line.length; i++) { const a = line[i]!, b = line[i + 1]!, y = rise(a), Y = rise(b); s.quad([from, Y + .13, b], [to, Y + .13, b], [to, y + .13, a], [from, y + .13, a], ROOFTILE); s.quad([from, y + .05, a], [to, y + .05, a], [to, Y + .05, b], [from, Y + .05, b], CEIL); }
  for (let i = 0; i <= 9; i++) { const x = from + (to - from) * i / 9; s.tube(line.map((a): V3 => [x, rise(a) + .1, a]), .04, BRONZE, 5); }
  s.box([from - .1, top + .1, -.13], [to + .1, top + .24, .13], ROOFTILE, { bevel: .03 }); for (const e of SIDES) s.box([from - .06, rise(3.45) + .02, e * 3.45 - .05], [to + .06, rise(3.45) + .16, e * 3.45 + .05], BRONZE, { bevel: .015 });
  for (const [i, x] of [57.6, 61.7, 65.8].entries()) for (const a of [-1.5, 1.5]) { const y = 2.95, paint = i === 0 ? MILK : i === 2 ? PAPER : a < 0 ? MILK : PAPER; s.tube([[x, y + .2, a], [x, rise(a) + .05, a]], .008, BRONZE, 4); for (const [v, k] of [[-.2, .11], [-.12, .17], [0, .2], [.12, .17]] as const) s.tube([[x, y + v - .02, a], [x, y + v + .1, a]], k, paint, 12, true); s.tube([[x, y - .26, a], [x, y - .2, a]], .09, BRONZE, 10, true); if (a > 0) s.lamp({ at: [x, y - .1, 0], colour: i === 0 ? COLD : WARM, power: 46, reach: 10, kind: 'lamp' }); }
}
function benches(s: Shape): void {
  for (const [x, a] of BENCHES) { const stone = x > SEAM; s.box([x - .95, .4, a - .24], [x + .95, .5, a + .24], stone ? WALL : W.enamel, { bevel: .02 }); for (const e of [-1, 1]) s.box([x + e * .62 - .05, 0, a - .17], [x + e * .62 + .05, .4, a + .17], stone ? BRONZE : W.chrome, { skip: 'yY' }); if (stone) s.box([x - .8, .385, a - .03], [x + .8, .4, a + .03], COVE, { skip: 'Y' }); }
}
/** dark and blue against the evening sky, as on Tower Road */ const LEAF: readonly RGB[] = [[.113, .23, .186], [.097, .21, .18], [.13, .245, .186]], CORE = plain([.05, .1, .035], { wet: 0, grime: .3 });
/** a tree cut to a cube, in a box of stone: Tower Road's own, a little smaller */
function tree(s: Shape, g: Green, x: number, a: number, seed: number): void {
  const r = dice(seed * 71 + 5), h = TREE, H = .56, low = 1.75, tint = LEAF[seed % 3]!; s.box([x - h, 0, a - h], [x + h, .62, a + h], WALL, { skip: 'y', bevel: .03 }); s.box([x - h - .01, .06, a - h - .01], [x + h + .01, .1, a + h + .01], BRONZE, { skip: 'yY' }); s.box([x - h + .08, .6, a - h + .08], [x + h - .08, .626, a + h - .08], CORE, { skip: 'y' });
  g.stem([[x, .6, a], [x + .01, 1.2, a], [x, low + .3, a]], .04, [.24, .18, .13], { sides: 7 }); s.box([x - H + .12, low + .11, a - H + .12], [x + H - .12, low + 2 * H - .11, a + H - .12], CORE, { bevel: .1 });
  for (let i = 0; i < 1050; i++) { const f = i % 6, u = between(r, -1, 1), v = between(r, -1, 1), e = f % 2 ? 1 : -1, q = e * (H + between(r, -.05, .025)), [px, py, pz]: V3 = f < 2 ? [q, u * H, v * H] : f < 4 ? [u * H, v * H, q] : [u * H, q, v * H], N: V3 = f < 2 ? [e, .25, 0] : f < 4 ? [0, .25, e] : [0, e, 0], k = between(r, .74, 1.25), up = Math.abs(N[1]) > .5;
    g.leaf({ at: [x + px, low + H + py, a + pz], long: .165 * between(r, .75, 1.2), kind: 'small', near: 0, yaw: Math.atan2(N[2], N[0]) + between(r, -.9, .9), rise: up ? N[1] * .8 + between(r, -.3, .6) : between(r, -1.35, -.7), droop: between(r, .1, up ? .7 : .4), roll: between(r, -.6, .6), fold: .25, tint: [tint[0] * k, tint[1] * k, tint[2] * k], open: f === 4 ? .3 : .55 + .4 * (py + H) / (2 * H), sway: .1, beat: r(), out: N, round: .7 }); }
}
/** what carries it, from the clinic's wall to the road: two lattices 6 m high, beams from one to the other, and the pipes that go across with it */
function truss(s: Shape): void {
  const bar = (p: V3, q: V3, r: number): void => s.tube([p, q], r, STEEL, 6), parts = [[0, JOIN - .1, 12], [JOIN + .1, 101, 8]] as const;
  s.box([-.4, -.42, -HALF], [END, -.004, HALF], UNDER, { skip: 'Y', bevel: .02 });
  for (const [s0, s1, n] of parts) for (const e of SIDES) { const a = e * 2.82, w = (s1 - s0) / n; s.box([s0, -.95, a - .17], [Math.min(s1, END), -.42, a + .17], STEEL, { bevel: .02 }); s.box([s0, -6, a - .19], [s1, -5.5, a + .19], STEEL, { bevel: .02 }); for (let i = 0; i <= n; i++) { const x = s0 + i * w; if (x < END) s.box([x - .13, -5.6, a - .13], [x + .13, -.6, a + .13], STEEL, { skip: 'yY' }); if (i < n && x + w <= END + 1) bar(i % 2 ? [x, -5.7, a] : [x, -.75, a], i % 2 ? [x + w, -.75, a] : [x + w, -5.7, a], .13); } }
  for (const [s0, s1, n] of parts) for (let i = 0; i <= n; i++) { const x = s0 + (s1 - s0) * i / n; if (x > END) continue; s.box([x - .12, -1, -2.7], [x + .12, -.42, 2.7], STEEL, { skip: 'zZY' }); s.box([x - .1, -5.95, -2.7], [x + .1, -5.65, 2.7], STEEL, { skip: 'zZ' }); }
  for (const [a, y, r] of [[-3.32, -.7, .16], [-3.3, -1.12, .11], [3.3, -.75, .13]] as const) { s.tube([[-.3, y, a], [END - .6, y, a]], r, PIPE, 9); for (let x = 3; x < END; x += 6.2) s.tube([[x - .06, y, a], [x + .06, y, a]], r + .035, STEEL, 9, true); }
  for (const b of BAYS) { const a = b.side * HALF, o = b.side * b.out; s.box([b.from, -.4, Math.min(a, o)], [b.to, -.004, Math.max(a, o)], UNDER, { skip: 'Y', bevel: .02 }); for (const x of [b.from + .5, (b.from + b.to) / 2, b.to - .5]) bar([x, -.4, b.side * (b.out - .3)], [x, -3, b.side * 2.85], .1); }
}
export const shapes: Shapes = () => {
  const s = new Shape(), wet = new Shape(), green = new Green(), at = on(0, 0);
  wet.at(at, TURN, () => { paving(wet); s.at(at, TURN, () => steps(wet, s)); });
  s.at(at, TURN, () => { railings(s); lamps(s); gates(s); roof(s); benches(s); truss(s); green.at(at, TURN, () => TREES.forEach(([x, a], i) => tree(s, green, x, a, i + 3))); });
  return { look: { shapes: { 'east-bridge': s }, green: green as Block['leaves'], wet, lens: [] }, prints: [], lamps: s.lamps, solids: [], ground: { solids: solids() } };
};

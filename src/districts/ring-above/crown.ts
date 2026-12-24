// The crown of the tower as a street: boards over the old stone and out beyond it, a rail on both sides, five steps at every bay; the landing where one comes up; the seven houses on stilts with
// what is sold under them; the clinic in the open air, the linen, and the boilers of the bath house. In a bay's own metres, z below 0 (where.ts).
import { hash2 } from '../../core/rng';
import type { Block } from '../../look/kit/block';
import { line } from '../../look/green/washing';
import { ROOMS } from '../../look/parts/panes';
import { balcony, cooler, neonSign, pipes, signBoard, wallWith, window, type Hole } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { L, W } from '../white-wards/paint';
import { BACK, CRATES, CROWN, FOOT, H, IN, LANDING, LEDGE, LEG, LEGS, STEP, STILTS, TOP, half, on, outOf, turnOf } from './where';

const BOARDS: Paint = { scan: 'wood-planks', tint: [1.35, 1.12, .88], wet: .25, grime: .45 }, BEAM: Paint = { scan: 'wood-dark', tint: [1.3, .95, .7], wet: .2, grime: .5 }, TIN: Paint = { scan: 'roof-tin', tint: [1.1, 1.25, 1.2], wet: .3, grime: .5 }, BRASS: Paint = { scan: 'plain', tint: [.6, .4, .16], metal: 1, wet: .55 }, CANVAS: Paint = { scan: 'plain', tint: [.62, .7, .63] }, UNDER: Paint = { ...CANVAS, glow: .05 };
const COATS: readonly Paint[] = [{ scan: 'plaster-pink', tint: [1.7, 1.25, 1.1], grime: .35 }, { scan: 'plaster-pink', tint: [.75, 1.5, 1.35], grime: .35 }, { scan: 'plaster-pink', tint: [1.6, 1.5, 1.05], grime: .35 }];
/** a rail from a to b on the boards: posts, a wooden hand rail, two wires */
function rail(s: Shape, a: V3, b: V3, y = H, y2 = y): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(long / 1.7)), at = (t: number, h: number): V3 => [a[0] + (b[0] - a[0]) * t, y + (y2 - y) * t + h, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i <= n; i++) { const [x, q, z] = at(i / n, 0); s.box([x - .035, Math.min(y, q) - .12, z - .035], [x + .035, q + 1.08, z + .035], W.frame, { bevel: .01 }); } s.tube([at(0, 1.1), at(1, 1.1)], .045, W.wood, 7); for (const h of [.35, .72]) s.tube([at(0, h), at(1, h)], .012, W.chrome, 4);
}
/** each run of rail in a bay: x, z to x, z, and how high it stands */
export type Run = readonly [ax: number, az: number, bx: number, bz: number, y: number, /** where it goes up with the steps: at its end */ y2?: number];
/** m of a bay, at its upper end, that the steps take */ const FLIGHT = 1.92;
export function runs(bay: number): Run[] {
  const out = outOf(bay) + .1, i = IN + .08, wi = half(i), wo = half(out), up = bay < TOP, all: Run[] = up ? [[-wo, out, wo - FLIGHT, out, H], [wo - FLIGHT, out, wo, out, H, H + STEP]] : [[-wo, out, wo, out, H]];
  if (bay === LANDING) return [...all, [-half(-9.2), -9.2, -wo, out, H], [2.35, i, wi - FLIGHT, i, H], [wi - FLIGHT, i, wi, i, H, H + STEP], [half(4.3) - .05, 4.3, wi, i, 0], [-half(4.3) + .3, 4.3, half(4.3) - .05, 4.3, 0]];
  if (bay === LEDGE) all.push([-wi, i, -2.6, i, H], [-2.6, i, -2.6, BACK, H], [-2.6, BACK, 2.6, BACK, H], [2.6, BACK, 2.6, i, H], [2.6, i, wi, i, H]); else if (up) all.push([-wi, i, wi - FLIGHT, i, H], [wi - FLIGHT, i, wi, i, H, H + STEP]); else all.push([-wi, i, wi, i, H], [wi, i, wo, out, H]);
  // where the next bay is wider or narrower, the piece between
  const next = up ? outOf(bay + 1) + .1 : out; if (next < out) all.push([half(out), out, half(next), next, H + STEP]); else if (next > out) all.push([half(next), next, half(out), out, H]); return all;
}
const inBay = (b: Block, bay: number, draw: () => void): void => { b.at(on(bay, 0, 0, 0), turnOf(bay), draw); };
/** the boards of a bay, laid along the ring, on beams that stand out from the wall */
function boards(s: Shape, bay: number): void {
  const o = outOf(bay), n = 9, at = (z: number, q: number, y = H): V3 => [q * half(z), y, z];
  for (let i = 0; i < n; i++) { const z0 = o + (IN - o) * i / n, z1 = o + (IN - o) * (i + 1) / n - .015, tint = BOARDS.tint!.map((v) => v * (.86 + hash2(bay, i) * .24)) as unknown as V3; s.quad(at(z1, -1), at(z1, 1), at(z0, 1), at(z0, -1), { ...BOARDS, tint }, { normal: [0, 1, 0], uv: [[-half(z1), z1 + bay], [half(z1), z1 + bay], [half(z0), z0 + bay], [-half(z0), z0 + bay]] }); }
  // (the city's cap stones are boxes and not wedges: beside the boards their corners stood out, pale)
  for (const q of [-1, 1]) { const e = half(IN), a: V3 = [q * e, H + .004, IN], c: V3 = [q * 4.04, H + .004, IN], d: V3 = [q * 4.04, H + .004, -9.75]; if (q > 0) s.quad(a, c, d, d, BOARDS, { normal: [0, 1, 0] }); else s.quad(c, a, d, d, BOARDS, { normal: [0, 1, 0] }); }
  s.quad(at(o, 1), at(o, -1), at(o, -1, H - .16), at(o, 1, H - .16), BEAM); s.quad(at(o, 1), at(o, 1, H - .16), at(o, -1, H - .16), at(o, -1), BEAM); s.quad(at(o, -1, H - .16), at(o, 1, H - .16), at(IN, 1, H - .16), at(IN, -1, H - .16), BEAM); s.quad(at(IN, -1, H - .5), at(IN, 1, H - .5), at(IN, 1), at(IN, -1), BEAM);
  // the side that the next one's steps lean on
  if (bay > LANDING) s.quad(at(o, -1, H - STEP - .1), at(IN, -1, H - STEP - .1), at(IN, -1), at(o, -1), BEAM);
  for (const x of [-2.4, 0, 2.4]) { s.box([x - .09, H - .42, o + .15], [x + .09, H - .16, -8.9], BEAM); s.tube([[x, H - .35, o + .5], [x, H - 2.6, -9.15]], .07, W.iron, 6); }
}
/** five steps up to the next bay, as wide as the way */
function steps(s: Shape, bay: number): void { const [x, y, z] = on(bay + .5, 0, 0, 0), o = Math.max(outOf(bay), outOf(bay + 1)); s.at([x, y - STEP / 2, z], turnOf(bay + .5), () => { for (let i = 0; i < 4; i++) { s.box([-1.9 + i * .38, H - .02, o + .05], [.02, H + STEP * (i + 1) / 5, IN], BOARDS, { bevel: .012 }); s.box([-1.91 + i * .38, H + STEP * (i + 1) / 5 - .05, o + .05], [-1.86 + i * .38, H + STEP * (i + 1) / 5 + .004, IN], W.cream); } }); }
/** a lamp on a post at the rail, its arm in over the boards; white with a green hood by the clinic, warm elsewhere */
function post(s: Shape, x: number, z: number, cold: boolean): void {
  s.tube([[x, H, z], [x, H + 3.1, z], [x, H + 3.35, z + .25], [x, H + 3.4, z + .95]], .045, W.frame, 7); s.tube([[x, H + 3.38, z + 1], [x, H + 3.26, z + 1]], .2, W.jade, 12, true); s.tube([[x, H + 3.26, z + 1], [x, H + 3.18, z + 1]], .11, { scan: 'plain', tint: cold ? [.75, 1, .88] : L.home, glow: 1 }, 10, true); s.lamp({ at: [x, H + 2.95, z + 1], colour: cold ? [.7, 1, .86] : L.home, power: 26, reach: 9.5, kind: 'lamp' });
}
/** Where one comes up: a floor over the first home's roof, and eight steps out to the boards of the crown */
export const UP = { x: 2.3, z0: IN, z1: -3.25, many: 8 } as const;
function landing(b: Block): void {
  const s = b.walls, w = (z: number): number => half(z), top = .025, at = (z: number, q: number, y = top): V3 => [q * w(z), y, z];
  for (let i = 0; i < 6; i++) { const z0 = IN + (4.4 - IN) * i / 6, z1 = IN + (4.4 - IN) * (i + 1) / 6; s.quad(at(z1, -1), at(z1, 1), at(z0, 1), at(z0, -1), W.walk, { normal: [0, 1, 0], uv: [[-w(z1), z1], [w(z1), z1], [w(z0), z0], [-w(z0), z0]] }); }
  s.quad(at(4.4, -1, -.3), at(4.4, 1, -.3), at(4.4, 1), at(4.4, -1), W.jade); s.quad(at(IN, -1, -.3), at(IN, 1, -.3), at(4.4, 1, -.3), at(4.4, -1, -.3), W.under); s.quad(at(4.4, 1, -.3), at(IN, 1, -.3), at(IN, 1), at(4.4, 1), W.jade);
  for (const x of [-1.6, 1.2]) s.tube([[x, -.3, 3.6], [x, -3.2, .15]], .1, W.iron, 7);
  for (let i = 0; i < UP.many; i++) { const z = UP.z1 + (UP.z0 - UP.z1) * i / UP.many; s.box([-UP.x, .02, UP.z0], [UP.x, H * (i + 1) / UP.many, z], BOARDS, { bevel: .012 }); }
  s.box([-half(IN) + .5, .02, IN - .02], [-UP.x, H, IN + .5], W.jade); s.box([UP.x, .02, IN - .02], [half(IN) - .02, H, IN + .5], W.jade);
  // over the steps a beam with the board of the place, white and green
  for (const x of [-UP.x - .12, UP.x + .12]) s.box([x - .11, .02, -3.5], [x + .11, 4.1, -3.28], W.frame, { bevel: .02 }); s.box([-UP.x - .4, 4.0, -3.54], [UP.x + .4, 4.25, -3.24], W.enamel, { bevel: .03 }); s.at([0, 4.32, -3.39], 0, () => { neonSign(s, '藥房', { size: .85, colour: [.35, 1, .62], edge: [.8, 1, .95], both: true, power: 16 }); });
  b.draw('pot', [-1.9, .03, 3.6], 0, { seed: 31, high: .9 }); b.draw('pot', [1.7, .03, 3.6], 0, { seed: 34, high: .8 });
}
/** A house on stilts, as one sees it from the boards outside: windows with rooms, a tiled foot, balconies; under it warm lamps, beams and bunches of herbs */
function house(b: Block, bay: number): void {
  const s = b.walls, high = STILTS[bay]!, w = 3.74, out = -10.14, k = (n: number): number => hash2(bay * 7, n), paint = COATS[bay % 3]!, holes: { hole: Hole; n: number }[] = [];
  for (let q = 0; q < Math.floor(high / 3); q++) for (const x of [-2.4, 0, 2.4]) { const n = q * 3 + x, e = .55 + k(n + 5) * .25; holes.push({ n, hole: [x - e, .8 + q * 3, x + e, 2.25 + q * 3] }); }
  s.at([0, FOOT, out], 180, () => {
    wallWith(s, [-w, 0, w, high], holes.map((q) => q.hole), paint, .14); s.box([-w - .1, -.06, -.1], [w + .1, .2, .16], W.jade, { bevel: .02 }); s.box([-w - .3, high - .02, -.4], [w + .3, high + .12, .75], TIN, { bevel: .02 });
    for (const { hole: [x0, y0, x1, y1], n } of holes) { window(s, { at: [x0, y0], wide: x1 - x0, tall: y1 - y0, lit: k(n + 20) < .8 ? .6 + k(n + 21) * .4 : 0, room: [ROOMS.living, ROOMS.bedroom, ROOMS.kitchen, ROOMS.corridor][Math.floor(k(n + 22) * 4)]!, panes: 2, tint: [1.9, 1.8, 1.6] }); const m = (x0 + x1) / 2; if (k(n + 30) < .3 && y0 > 2) s.at([m, y0 - .75, .01], 0, () => { balcony(s, { wide: x1 - x0 + .5, out: .6, kind: 'rail', plants: 2, seed: bay + Math.round(n) }); }); else if (k(n + 31) < .3) s.at([m, y0 - .8, 0], 0, () => { cooler(s); }); }
    s.at([w - .25, 0, 0], 0, () => { pipes(s, { from: .2, to: high, count: 2, radius: .045 }); });
  });
  // its underside, and what hangs there
  s.box([-w, FOOT - .02, -10.1], [w, FOOT, -5.75], BEAM, { skip: 'Y' }); /* (the next bay's boards lie 1.96 m under it: no beam at that end) */ for (const z of [-9.4, -7.6, -6.2]) s.box([-w, FOOT - .22, z - .08], [1.5, FOOT - .02, z + .08], BEAM);
  for (let i = 0; i < 9; i++) { const x = -3.4 + i * .55, z = i % 2 ? -6.2 : -9.4, long = .45 + hash2(bay, i) * .35; if (LEGS.some((l) => Math.abs(l - x) < .3) && z > -8.6) continue; herbs(s, x, FOOT - .32, z, long, i + bay); }
  s.lamp({ at: [-1.2, FOOT - .7, -6.9], colour: L.home, power: 20, reach: 6.5, kind: 'lamp' }); s.lamp({ at: [1.3, FOOT - .7, -9.3], colour: L.home, power: 22, reach: 7.5, kind: 'lamp' });
  for (const [x, z] of [[-1.2, -6.9], [1.3, -9.3]] as const) { s.tube([[x, FOOT - .1, z], [x, FOOT - .5, z]], .008, W.black, 4); s.tube([[x, FOOT - .5, z], [x, FOOT - .62, z]], .15, W.red, 10, true); s.tube([[x, FOOT - .62, z], [x, FOOT - .7, z]], .06, { scan: 'plain', tint: L.home, glow: 1 }, 8, true); }
  // the stilts wear the clinic's tiles to the hip
  for (const x of LEGS) s.box([x - LEG.x - .02, H, LEG.z0 - .02], [x + LEG.x + .02, H + 1.25, LEG.z1 + .02], W.jade, { skip: 'yY' });
}
const HERBS = [[.16, .2, .07], [.3, .2, .07], [.24, .1, .06], [.1, .16, .08]] as const;
/** a bunch hung up by its stalks: a string round them, and below that each stalk goes its own way, with leaves on both sides */
function herbs(s: Shape, x: number, y: number, z: number, long: number, n: number): void {
  const [r, g, b] = HERBS[n % 4]!; s.tube([[x, y + .2, z], [x, y, z]], .006, W.black, 3); s.tube([[x, y - .06, z], [x, y - .1, z]], .03, { scan: 'plain', tint: [.5, .38, .2] }, 6, true);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + n, k = hash2(n * 11, i), far = .07 + k * .11, l = long * (.7 + k * .4), dry: Paint = { scan: 'plain', tint: [r * (.7 + k * .6), g * (.7 + k * .6), b * (.8 + k * .3)], grime: .3 }, at = (q: number): V3 => [x + Math.cos(a) * far * q * q, y - l * q, z + Math.sin(a) * far * q * q]; s.tube([at(0), at(.5), at(1)], .006, dry, 3);
    for (let j = 0; j < 4; j++) for (const side of [-1, 1]) { const p = at(.35 + j * .2), c = a + side * (.8 + k), w = .07 + hash2(i + n, j) * .05, tip: V3 = [p[0] + Math.cos(c) * w, p[1] - w * .9, p[2] + Math.sin(c) * w], e: V3 = [p[0] + Math.cos(c + .5) * w * .5, p[1] - w * .25, p[2] + Math.sin(c + .5) * w * .5], f: V3 = [p[0] + Math.cos(c - .5) * w * .5, p[1] - w * .65, p[2] + Math.sin(c - .5) * w * .5]; s.quad(p, e, tip, f, dry); s.quad(f, tip, e, p, dry); } }
}
/** The clinic in the open air: a floor of tiles, three beds behind a canvas, a table where one is asked what is the matter */
function clinic(b: Block): void {
  const s = b.walls, x0 = -3.2, x1 = 1.7, z1 = -5.8, z0 = -8.7; s.box([x0, H, z0], [x1, H + .03, z1], W.floor); s.box([x0, H, z1 - .08], [x1, H + 2.5, z1], W.tile); s.box([x0, H, z1 - .1], [x1, H + 1.2, z1 - .02], W.jade); s.box([x0, H + 1.2, z1 - .11], [x1, H + 1.25, z1 - .02], W.line);
  for (const x of [x0 + .06, x1 - .06]) for (const z of [z0 + .06, z1 - .1]) s.box([x - .05, H, z - .05], [x + .05, H + (z < -7 ? 2.6 : 3.1), z + .05], W.enamel, { bevel: .01 });
  const n = 12; for (let i = 0; i < n; i++) { const a = x0 - .2 + (x1 - x0 + .4) * i / n, c = x0 - .2 + (x1 - x0 + .4) * (i + 1) / n, p: Paint = i % 2 ? CANVAS : { scan: 'plain', tint: [.2, .5, .4] }, q: V3[] = [[a, H + 2.58, z0 - .5], [c, H + 2.58, z0 - .5], [c, H + 3.12, z1], [a, H + 3.12, z1]]; s.quad(q[1]!, q[0]!, q[3]!, q[2]!, p); s.quad(q[0]!, q[1]!, q[2]!, q[3]!, i % 2 ? UNDER : { ...p, glow: .05 }); s.quad([c, H + 2.36, z0 - .5], [a, H + 2.36, z0 - .5], q[0]!, q[1]!, p); s.quad([a, H + 2.36, z0 - .5], [c, H + 2.36, z0 - .5], q[1]!, q[0]!, p); }
  s.box([-2.6, H + 2.5, -7.3], [1.1, H + 2.56, -7.2], W.frame); s.box([-2.5, H + 2.44, -7.29], [1, H + 2.5, -7.21], { scan: 'plain', tint: [.8, 1, .95], glow: 1 }); s.lamp({ at: [-.8, H + 2.1, -7.2], colour: [.75, 1, .93], power: 30, reach: 8, kind: 'lamp' }); s.lamp({ at: [-.8, H + 2.1, -9.4], colour: [.75, 1, .93], power: 12, reach: 6, kind: 'lamp' });
  s.at([x1 + .1, H + 1.5, z0 + .1], 180, () => { signBoard(s, 'clinic', { wide: .62, tall: 1.24, glow: .7, light: [.7, 1, .9] }); }); s.box([x1 - .02, H, z0 + .02], [x1 + .1, H + 1.5, z0 + .14], W.enamel);
}
/** the ward's linen in the wind, over the inner rail and right across the way over his head */
function linen(b: Block, bay: number): void {
  const s = b.walls, z = IN - .3; for (const x of [-3.1, 1.4]) { s.tube([[x, H, z], [x, H + 3.3, z]], .05, W.frame, 7); s.box([x - .05, H + 3.2, z - .5], [x + .05, H + 3.28, z + .5], W.frame); s.tube([[x, H, outOf(bay) + .35], [x, H + 4.6, outOf(bay) + .35]], .05, W.frame, 7); }
  for (const q of [-.4, .4]) line(b.washing, s, [-3.1, H + 3.2, z + q], [1.4, H + 3.2, z + q], { seed: bay * 3 + q * 10, near: 1, only: ['linen', 'linen', 'sheet'], sag: .02, smooth: .5 }); s.tube([[-3.1, H + 3.2, z], [-3.1, H + 4.55, outOf(bay) + .35]], .006, W.black, 3); line(b.washing, s, [-3.1, H + 4.55, outOf(bay) + .35], [1.4, H + 4.55, outOf(bay) + .35], { seed: bay * 5, near: 1, only: ['blouse', 'towel', 'shirt', 'towel'], sag: .02 });
}
/** a boiler of the bath house: riveted, on three feet, its fire behind a small door, a chimney */
function boiler(b: Block, bay: number): void {
  const s = b.walls, x = -1.4, z = -6.95; for (const a of [0, 2.1, 4.2]) s.box([x + Math.cos(a) * .6 - .08, H, z + Math.sin(a) * .6 - .08], [x + Math.cos(a) * .6 + .08, H + .35, z + Math.sin(a) * .6 + .08], W.iron); s.tube([[x, H + .3, z], [x, H + 2.1, z]], .86, W.jade, 20, true); s.tube([[x, H + 2.1, z], [x, H + 2.35, z]], .55, BRASS, 18, true); for (const y of [.42, 1.2, 2.0]) s.tube([[x, H + y, z], [x, H + y + .07, z]], .885, BRASS, 20, true);
  s.box([x - .27, H + .55, z - .93], [x + .27, H + .98, z - .8], W.iron, { bevel: .02 }); s.box([x - .19, H + .62, z - .945], [x + .19, H + .78, z - .925], { scan: 'plain', tint: [1, .32, .08], glow: 1 }); s.lamp({ at: [x, H + .7, z - 1.4], colour: [1, .45, .16], power: 12, reach: 5, kind: 'lamp' });
  s.tube([[x + .3, H + 2.2, z], [x + .3, H + 4.4, z]], .13, W.iron, 9, true); s.tube([[x + .8, H + 1.6, z], [x + 1.5, H + 1.6, z], [x + 1.5, H + .3, z], [x + 1.5, H + .3, IN - .1], [x + 1.5, H - 1.2, IN + .1]], .08, BRASS, 8); s.tube([[x - .3, H + 1.5, z - .84], [x - .3, H + 1.5, z - .9]], .16, W.enamel, 16, true);
}
/** the timber boxes and the tank by which one gets on to the last house */
function crates(s: Shape): void { for (const [x, e, top, z0, z1] of CRATES) { const paint = top > 4 ? BEAM : BOARDS; s.box([x - e, H, z0], [x + e, H + top, z1], paint, { bevel: .025 }); for (let y = .75; y < top; y += .75) s.box([x - e - .02, H + y - .04, z0 - .02], [x + e + .02, H + y + .04, z1 + .02], W.iron); s.box([x - e, H + top - .03, z0], [x + e, H + top + .006, z1], W.cream); } }
/** Where contracts hang: the board under a small roof */
function notices(s: Shape): void { s.box([.1, H, IN - .32], [.2, H + 2.5, IN - .2], BEAM); s.box([1.9, H, IN - .32], [2, H + 2.5, IN - .2], BEAM); s.box([.02, H + .85, IN - .36], [2.08, H + 2.1, IN - .3], BOARDS); s.at([1.05, H + 2.12, IN - .3], 180, () => { signBoard(s, 'bounty', { wide: 1.5, tall: .42 }); }); for (let i = 0; i < 7; i++) { const x = .32 + (i % 4) * .43, y = H + (i < 4 ? 1.5 : 1.0); s.box([x, y, IN - .372], [x + .3, y + .4, IN - .358], i % 3 ? W.sheet : W.cream); } s.box([-.1, H + 2.6, IN - .9], [2.2, H + 2.68, IN - .05], TIN, { bevel: .02 }); s.lamp({ at: [1.05, H + 2.4, IN - 1.1], colour: L.home, power: 14, reach: 5.5, kind: 'lamp' }); }

/** the bays that have a lamp on a post, and which of them are the clinic's. None within two bays of the ledge */
export const POSTS: readonly (readonly [bay: number, cold: boolean])[] = [[24, true], [26, true], [35, false], [36, true], [38, true], [44, false], [46, true]];
export const LINEN = [36, 37, 38, 39] as const, BOILERS = [43, 45] as const;
export function crown(b: Block): void {
  const s = b.walls; for (const bay of CROWN) {
    inBay(b, bay, () => { boards(s, bay); for (const [ax, az, bx, bz, y, y2] of runs(bay)) rail(s, [ax, 0, az], [bx, 0, bz], y, y2); }); if (bay < TOP) steps(s, bay);
    if (STILTS[bay]) inBay(b, bay, () => { house(b, bay); });
  }
  inBay(b, LANDING, () => { landing(b); }); inBay(b, 25, () => { clinic(b); }); for (const [bay, cold] of POSTS) inBay(b, bay, () => { post(s, -.4, outOf(bay) + .22, cold); }); for (const bay of LINEN) inBay(b, bay, () => { linen(b, bay); }); for (const bay of BOILERS) inBay(b, bay, () => { boiler(b, bay); });
  inBay(b, 34, () => { crates(s); notices(s); });
  // under the houses: stalls against the inner rail, and lanterns between the stilts
  for (const [bay, seed] of [[27, 5], [28, 12], [29, 41], [30, 47], [31, 52], [32, 57], [33, 63]] as const) inBay(b, bay, () => { b.draw('stall', [-.95, H, IN - .12], 180, { seed, wide: 2.3, out: 1.05 }); if (bay === 30) return; /* (the trader stands there) */ if (bay % 2) b.draw('basket', [1.1, H, IN - .5], 0, { seed: seed + 1 }); else b.draw('crates', [1.15, H, IN - .45], 0, { seed: seed + 2 }); });
  inBay(b, 35, () => { s.box([-2.3, H, -7.75], [.1, H + .95, -7.15], W.jade, { bevel: .02 }); s.box([-2.42, H + .95, -7.9], [.22, H + 1.01, -7.05], W.wood, { bevel: .015 }); s.tube([[-1.2, H + 1.01, -7.35], [-1.2, H + 1.3, -7.35]], .23, W.chrome, 16, true); for (const x of [-1.85, -.35]) s.tube([[x, H + 1.01, -7.6], [x, H + 1.1, -7.6]], .1, W.enamel, 12, true); for (const x of [-2.36, .16]) s.box([x - .04, H, -5.95], [x + .04, H + 2.7, -5.87], W.frame); s.box([-2.6, H + 2.66, -8.6], [.4, H + 2.74, -5.8], TIN, { bevel: .02 }); for (const x of [-2.36, .16]) s.box([x - .04, H + 1, -7.85], [x + .04, H + 2.7, -7.77], W.frame); s.at([-1.1, H + 2.8, -8.5], 180, () => { neonSign(s, '麵', { size: .62, colour: [1, .56, .2], edge: [1, .2, .1], power: 14 }); }); s.lamp({ at: [-1.1, H + 2.3, -7.2], colour: L.home, power: 24, reach: 6.5, kind: 'lamp' }); });
  // the last bay: a bench under the boiler men's lamp, and the end of the rail
  for (const [bay, x, seed] of [[26, 1.2, 3], [34, 3, 7], [40, -2.6, 9], [47, 2.6, 12], [47, -2.8, 15]] as const) inBay(b, bay, () => { b.draw('pot', [x, H, outOf(bay) + .5], 0, { seed, high: .85 }); });
}

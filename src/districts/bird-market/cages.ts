// What the bird market has of its own: cages. A hundred of them, over the way on wires from the rail's masts to the ledge, under the ledge over the arcade, and on the bars where the birds sing
// against each other. Those that burn have a paper shade inside, and the bird sits before it: from the way's other end one sees gold, close by the bars and the bird. Under the great ones the
// shade of their bars lies in the paving. And the stair up to the ledge, with the rail up there.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import { rail } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { turned } from '../../look/things/make';
import { GOLD, KERB, RED, STONE } from '../quarter';
import { BRIDGE, CONTEST, LEDGE, over, rim, STAIR, Y } from './where';

type RGB = readonly [number, number, number];
const flat = (r: number, g: number, b: number, glow = 0): Paint => ({ scan: 'plain', tint: [r, g, b], wet: .2, ...(glow && { glow }) }), CANE = flat(.34, .19, .07), DARK = flat(.035, .024, .016), IRON: Paint = { scan: 'metal-flaking', tint: [.55, .46, .4], wet: .7, grime: .9 }, SHADE: Paint = { scan: 'paving-slabs', tint: [.3, .25, .22], wet: .4, grime: .5 };
/** what burns in them: gold over the way, jade in the arcade, here and there a rose one */
const AMBER: RGB = [1, .36, .045], HONEY: RGB = [1, .47, .09], JADE: RGB = [.12, .85, .45], ROSE: RGB = [1, .24, .16], FEATHERS: readonly RGB[] = [[.42, .24, .02], [.09, .2, .03], [.32, .07, .025], [.05, .14, .24]];
/** A round cage under its hook, `r` wide to its bars; `lit`: what burns in it, else one sees its bird. `cord`: how far it hangs down */
function cage(s: Shape, [x, y, z]: V3, r: number, cord: number, lit: RGB | null, seed: number): void {
  const high = r * 2.3, foot = y - cord - high, belly = high * .6, great = r > .4, n = great ? 18 : 11, t = great ? .017 : .008, bar = lit ? DARK : CANE; if (cord > .05) s.tube([[x, y, z], [x, foot + high, z]], .006, DARK, 3);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), at = (q: number, h: number): V3 => [x + c * r * q, foot + h, z + d * r * q]; s.tube([at(1, 0), at(1, belly), at(.86, high * .78), at(.5, high * .92), at(.05, high)], t, bar, 3); }
  for (const h of [0, belly * .5, belly]) turned(s, [x, foot + h, z], [[r * .96, 0], [r * 1.05, 0], [r * 1.05, t * 2.4], [r * .96, t * 2.4]], bar, great ? 20 : 12); turned(s, [x, foot - t * 3, z], [[0, 0], [r * 1.02, 0], [r * 1.08, t * 2], [r * 1.02, t * 4], [0, t * 4]], lit ? RED : CANE, great ? 20 : 12); turned(s, [x, foot + high, z], [[r * .16, 0], [r * .1, r * .12], [0, r * .2]], GOLD, 8);
  const by = seed * 2.4, bx = Math.sin(by), bz = Math.cos(by), bird = lit ? DARK : flat(...FEATHERS[seed % 4]!), k = great ? r * .3 : r * .42, off = lit ? r * .84 : r * .15, up = foot + belly * .42;
  if (lit) turned(s, [x, foot + .02, z], [[r * .3, 0], [r * .7, belly * .1], [r * .72, belly * .9], [r * .5, high * .8], [r * .2, high * .86]], flat(...lit, .1), great ? 18 : 10, { paints: (great ? [.03, .055, .07, .04] : [.045, .085, .085, .05]).map((g) => flat(...lit, g)) });
  // (on its perch: a body that leans, a head, a tail)
  s.tube([[x + bx * off - bz * r * .5, up, z + bz * off + bx * r * .5], [x + bx * off + bz * r * .5, up, z + bz * off - bx * r * .5]], t, bar, 3); const bodyAt = (a: number, h: number): V3 => [x + bx * off + bz * a * k, up + h * k, z + bz * off - bx * a * k];
  s.tube([bodyAt(-.95, -.35), bodyAt(-.4, .15)], k * .12, bird, 4, true); s.tube([bodyAt(-.42, .18), bodyAt(.02, .5), bodyAt(.36, .86)], k * .34, bird, 6, true); s.tube([bodyAt(.36, .98), bodyAt(.62, 1.02)], k * .22, bird, 5, true); s.tube([bodyAt(.7, 1), bodyAt(.95, .96)], k * .06, lit ? DARK : flat(.7, .3, .05), 3, true);
}
/** the wires over the way: z, and the colour of the great one on each */
export const WIRES: readonly (readonly [z: number, lit: RGB])[] = [[192.6, HONEY], [200.9, AMBER], [209.4, HONEY], [217.8, AMBER], [226.2, HONEY], [234.6, AMBER], [243, HONEY]];
const MAST = 6.5;
function wires(s: Shape, wet: Shape): void {
  const r = dice(1747); for (const [i, [z, lit]] of WIRES.entries()) {
    const a: V3 = [rim(z) + .3, Y + MAST, z], b: V3 = [over(z) + .1, LEDGE.under - .1, z], hang = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * .75 * t * (1 - t), z];
    s.tube([[a[0], Y, z], [a[0], Y + MAST + .3, z]], .075, RED, 8); s.box([a[0] - .2, Y, z - .2], [a[0] + .2, Y + .55, z + .2], KERB, { bevel: .03, skip: 'y' }); s.box([a[0] - .1, Y + MAST - .06, z - .1], [a[0] + .1, Y + MAST + .06, z + .1], GOLD); s.tube(Array.from({ length: 13 }, (_, k) => hang(k / 12)), .011, DARK, 4);
    for (const t of [.12, .27, .5, .72, .88]) { const great = t === .5, p = hang(t); cage(s, p, great ? .66 : .2 + r() * .08, great ? .35 : .15 + r() * .85, great ? lit : r() < .2 ? ROSE : r() < .55 ? HONEY : AMBER, i * 7 + Math.round(t * 20)); }
    const m = hang(.5), px = m[0]; s.lamp({ at: [px, m[1] - 1.9, z], colour: [1, .62, .27], power: 150, reach: 10.5, kind: 'lamp' });
    // the shade of its bars in the paving: rays that grow wider, and two rings
    const ray = (q: number, u: number): V3 => [px + Math.sin(q) * u, Y + .012, z + Math.cos(q) * u], N = 18, up = { normal: [0, 1, 0] as V3 };
    for (let k = 0; k < N; k++) { const q = k / N * Math.PI * 2; wet.quad(ray(q - .05, .75), ray(q - .05, 2.7), ray(q + .05, 2.7), ray(q + .05, .75), SHADE, up); for (const [u, v] of [[.62, .75], [2.7, 2.86]] as const) { const e = (k + 1) / N * Math.PI * 2; wet.quad(ray(q, u), ray(q, v), ray(e, v), ray(e, u), SHADE, up); } }
  }
}
/** under the ledge, over the arcade: jade, at many heights, never lower than a hat */
function arcade(s: Shape): void {
  const r = dice(311); for (let i = 0; i < 27; i++) { const z = 190.6 + i * 2.12; if (z > STAIR.end - .6 && z < STAIR.low + .4 && i % 2) continue; const x = over(z) + (i % 3 === 0 ? .5 : i % 3 === 1 ? 1.7 : 2.7), lit = i % 4 === 3 ? null : i % 9 === 4 ? ROSE : i % 3 === 2 ? HONEY : JADE; cage(s, [x, LEDGE.under, z], .2 + r() * .1, .5 + r() * 2.3, lit, i + 60); if (i % 4 === 1) s.lamp({ at: [x, Y + 3.7, z], colour: i % 8 === 1 ? [.35, 1, .6] : [1, .66, .34], power: 62, reach: 8, kind: 'lamp' }); }
}
/** The contest: two bars on red posts, five birds on each, a ribbon in its owner's colour under every cage, and the judges' table before them */
function contest(s: Shape): void {
  const { x: rows, z0, z1, up } = CONTEST, RIBBONS: readonly RGB[] = [[.36, .02, .016], [.025, .08, .22], [.36, .18, .016], [.02, .15, .08], [.22, .03, .14]];
  for (const [k, x] of rows.entries()) {
    for (const z of [z0, (z0 + z1) / 2, z1]) { s.box([x - .06, Y, z - .06], [x + .06, Y + up + .35, z + .06], RED); s.box([x - .3, Y, z - .16], [x + .3, Y + .14, z + .16], KERB, { bevel: .02, skip: 'y' }); s.box([x - .09, Y + up + .35, z - .09], [x + .09, Y + up + .43, z + .09], GOLD); }
    s.box([x - .045, Y + up + .1, z0 - .4], [x + .045, Y + up + .2, z1 + .4], RED);
    for (let i = 0; i < 5; i++) { const z = z0 + (z1 - z0) * (i + .5) / 5, c = RIBBONS[(i + k * 2) % 5]!; cage(s, [x, Y + up + .1, z], .2, .06, null, i + k * 5); for (const e of [-1, 1]) s.quad(...((q: readonly V3[]): [V3, V3, V3, V3] => (e > 0 ? [q[0]!, q[1]!, q[2]!, q[3]!] : [q[1]!, q[0]!, q[3]!, q[2]!]))([[x + e * .004, Y + up - .86, z + e * .05], [x + e * .004, Y + up - .86, z - e * .05], [x + e * .004, Y + up - .46, z - e * .05], [x + e * .004, Y + up - .46, z + e * .05]]), flat(...c)); }
  }
  s.lamp({ at: [(rows[0] + rows[1]) / 2, Y + 3, (z0 + z1) / 2], colour: [1, .74, .42], power: 90, reach: 8, kind: 'lamp' });
  s.box([194.5, Y + .72, 218.3], [196, Y + .78, 219.1], RED, { bevel: .01 }); for (const x of [194.6, 195.9]) s.box([x - .04, Y, 218.4], [x + .04, Y + .72, 219], DARK, { skip: 'yY' }); s.box([194.52, Y + .5, 219.02], [195.98, Y + .72, 219.06], GOLD); turned(s, [195.2, Y + .78, 218.7], [[.05, 0], [.12, .06], [.13, .1], [.1, .1], [0, .07]], GOLD, 12);
}
/** the bridge from the landing: its beams, for its paving is laid with the rest */
function bridge(s: Shape): void { const { x0, x1, z0, z1 } = BRIDGE; s.box([x0, Y - .55, z0], [x1, Y - .02, z1], STONE, { skip: 'Y' }); for (const x of [x0 + .5, (x0 + x1) / 2, x1 - .5]) s.box([x - .18, Y - 1.05, z0 - .3], [x + .18, Y - .55, z1 + .3], IRON); }
/** one flight, north and up: its steps and the rails on both sides */
const FLIGHTS = [{ from: STAIR.foot, to: STAIR.low, y0: Y, y1: (Y + LEDGE.y) / 2 }, { from: STAIR.high, to: STAIR.head, y0: (Y + LEDGE.y) / 2, y1: LEDGE.y }] as const, HALF = (Y + LEDGE.y) / 2;
function stair(s: Shape): void {
  const { x0, x1, low, high, head, end } = STAIR; for (const { from, to, y0, y1 } of FLIGHTS) {
    const n = 20, deep = (from - to) / n, rise = (y1 - y0) / n; for (let i = 1; i <= n; i++) s.box([x0, y0 + rise * i - .06, from - deep * i], [x1, y0 + rise * i, from - deep * (i - 1) + .03], STONE, { bevel: .008 });
    for (const x of [x0, x1]) { s.tube([[x, y0 - .02, from], [x, y1 - .1, to]], .09, IRON, 6); rail(s, [[x, y0, from], [x, y1, to]], { high: 1.05, every: 1.3, paint: IRON }); }
  }
  s.box([x0, HALF - .12, high], [x1, HALF, low], STONE, { bevel: .02 }); rail(s, [[x0, HALF, low], [x0, HALF, high]], { high: 1.05, every: 1.3, paint: IRON }); rail(s, [[x1, HALF, low], [x1, HALF, high]], { high: 1.05, every: 1.3, paint: IRON }); for (const z of [low - .15, high + .15]) for (const x of [x0 + .1, x1 - .1]) s.tube([[x, Y, z], [x, HALF - .1, z]], .06, IRON, 7);
  s.box([x0, LEDGE.y - .14, end], [over(224) + .1, LEDGE.y, head], STONE, { bevel: .02 }); for (const z of [end + .2, head - .2]) s.tube([[x0 + .12, Y, z], [x0 + .12, LEDGE.y - .1, z]], .07, IRON, 7); rail(s, [[x0, LEDGE.y, head], [x0, LEDGE.y, end], [over(end), LEDGE.y, end]], { high: 1.05, every: 1.3, paint: IRON });
  // cages on its outer side, one above the other, and one over its foot
  for (const [i, t] of [.18, .5, .82].entries()) for (const { from, to, y0, y1 } of FLIGHTS) cage(s, [x0 - .28, y0 + (y1 - y0) * t + 1, from + (to - from) * t], .2, .1, i % 2 ? AMBER : HONEY, i + 90); s.lamp({ at: [x0 - .6, HALF + 1.2, 230.6], colour: [1, .62, .27], power: 60, reach: 8, kind: 'lamp' });
}
/** the rail along the ledge's edge, with a gap where the stair comes up */
const UP: readonly (readonly [a: number, b: number])[] = [[247.2, STAIR.head + .1], [STAIR.end, 189.1]];
const edges = (): (readonly [readonly [number, number], readonly [number, number]])[] => UP.flatMap(([a, b]) => { const zs = [a, ...LEDGE.edge.map(([, z]) => z).filter((z) => z < a - .5 && z > b + .5), b]; return zs.slice(1).map((z, i) => [[over(zs[i]!) + .2, zs[i]!], [over(z) + .2, z]] as const); });
export function market(b: Block): void { const s = b.walls; bridge(s); wires(s, s); arcade(s); contest(s); stair(s); for (const [[ax, az], [bx, bz]] of edges()) rail(s, [[ax, LEDGE.y, az], [bx, LEDGE.y, bz]], { high: 1.05, every: 1.6, paint: IRON }); }

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
/** What is solid of all that */
export function posts(): Solid[] {
  const { x0, x1, low, high, head, end } = STAIR, slope = FLIGHTS.map(({ from, to, y0, y1 }): Solid => { const long = from - to, up = y1 - y0, a = Math.atan2(up, long), t = .1; return { tone: 'floor', x: (x0 + x1) / 2, y: (y0 + y1) / 2 - t / Math.cos(a), z: (from + to) / 2, hx: (x1 - x0) / 2, hy: t, hz: Math.hypot(long, up) / 2, rot: { x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) } }; });
  return [
    ...WIRES.map(([z]) => box(rim(z) + .1, rim(z) + .5, Y, Y + MAST, z - .2, z + .2)), ...CONTEST.x.flatMap((x) => [CONTEST.z0, (CONTEST.z0 + CONTEST.z1) / 2, CONTEST.z1].map((z) => box(x - .1, x + .1, Y, Y + 2.6, z - .1, z + .1))), box(194.5, 196, Y, Y + .8, 218.3, 219.1),
    ...slope, box(x0, x1, HALF - .2, HALF, high, low, 'floor'), box(x0, over(224) + .3, LEDGE.y - .2, LEDGE.y, end, head, 'floor'),
    // the rails of the stair, in pieces that climb with it, those of its landing and its head, and the one along the ledge
    ...FLIGHTS.flatMap(({ from, to, y0, y1 }) => [x0, x1].flatMap((x) => Array.from({ length: 6 }, (_, i) => { const a = i / 6, b = (i + 1) / 6; return box(x - .05, x + .05, y0 + (y1 - y0) * a - .1, y0 + (y1 - y0) * b + 1.05, from + (to - from) * b, from + (to - from) * a); }))),
    ...[x0, x1].map((x) => box(x - .05, x + .05, HALF, HALF + 1.05, high, low)), box(x0 - .05, x0 + .05, LEDGE.y, LEDGE.y + 1.05, end, head), box(x0, over(end), LEDGE.y, LEDGE.y + 1.05, end - .05, end + .05),
    ...edges().map(([[ax, az], [bx, bz]]) => box(Math.min(ax, bx) - .04, Math.max(ax, bx) + .04, LEDGE.y, LEDGE.y + 1.05, bz, az)),
  ];
}

// What the swallow walk has of its own: the flock, three hundred swallows folded out of white paper that hang over the way on threads and all fly to the north; every ninth metre a great one burns and
// lights the street below, cool and white. And the steps over the truss bridge, with the beams that carry the street on the rock.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import { rail } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { STONE } from '../quarter';
import { middle, OVER, rim, shops, Y } from './where';

const IRON: Paint = { scan: 'metal-flaking', tint: [.42, .5, .52], wet: .7, grime: .8 }, THREAD: Paint = { scan: 'plain', tint: [.12, .13, .15], wet: .2 }, paper = (glow: number): Paint => ({ scan: 'plain', tint: [.8, .92, 1], ...(glow && { glow }) });
/** One swallow, `r` from its middle to a wing's tip, flying along `yaw`, its wings lifted by `lift`: two bent wings, a keel, a forked tail. Paper has two sides */
function swallow(s: Shape, [x, y, z]: V3, r: number, yaw: number, lift: number, glow: number): void {
  const c = Math.cos(yaw), d = Math.sin(yaw), at = (u: number, v: number, w: number): V3 => [x + (u * c + w * d) * r, y + v * r, z + (w * c - u * d) * r], both = (a: V3, b: V3, e: V3, f: V3, g: number): void => { s.quad(a, b, e, f, paper(g)); s.quad(f, e, b, a, paper(g * .8)); };
  for (const e of [-1, 1]) {
    both(at(0, 0, .42), at(e * .46, lift * .62, .3), at(e * .4, lift * .56, -.06), at(0, 0, -.2), glow); both(at(e * .46, lift * .62, .3), at(e * 1, lift * .8, -.34), at(e * .98, lift * .79, -.37), at(e * .4, lift * .56, -.06), glow * .8);
    both(at(0, 0, -.16), at(e * .06, .02, -.3), at(e * .26, .05, -.86), at(e * .02, .01, -.42), glow * .9);
  }
  both(at(0, 0, .66), at(0, 0, -.4), at(0, -.13, -.1), at(0, -.12, .36), glow * 1.1);
}
/** z of the great ones, each with its light */
export const GREAT = [166, 157.4, 148.6, 140.4, 126.6, 117.6, 108.6, 99.8, 91, 82.2, 75] as const;
const floor = (z: number): number => (z < OVER.foot && z > OVER.end ? OVER.y : Y);
function flock(s: Shape): void {
  const r = dice(1758), N = 300; for (let i = 0; i < N; i++) {
    const z = 169 - 96 * (i + r()) / N, wide = z < OVER.foot && z > OVER.end ? 1.5 : (shops(z) - rim(z)) / 2 - .6, wave = Math.sin(z * .23) * .45, off = Math.max(-1, Math.min(1, wave + (r() - .5) * 1.1)) * wide, ahead = Math.atan2(middle(z - 2) - middle(z) + Math.cos(z * .23) * -.2, -2), high = floor(z) + 3.5 + 1.5 * r() + .5 * Math.sin(z * .31), size = .2 + r() * .17;
    const at: V3 = [middle(z) + off, high, z]; swallow(s, at, size, ahead + (r() - .5) * .5, .2 + r() * .9, .022 + r() * .03); if (i % 3 === 0) s.tube([at, [at[0], high + 1.4 + r(), z]], .003, THREAD, 3);
  }
  for (const [i, z] of GREAT.entries()) {
    const x = middle(z) + (i % 2 ? .5 : -.5), y = floor(z) + 4.7; swallow(s, [x, y, z], 1.15, Math.atan2(middle(z - 2) - middle(z), -2), .55, .085);
    // (its wire from the rail's side to the houses, and two threads down to it)
    const over = z < OVER.foot && z > OVER.end, a: V3 = [over ? OVER.x0 : rim(z) + .1, y + 1.3, z], b: V3 = [over ? OVER.x1 : shops(z), y + 1.5, z]; s.tube([a, [x, y + 1, z], b], .009, THREAD, 4); s.tube([[a[0], floor(z), z], a], .05, IRON, 7); if (over) s.tube([[b[0], floor(z), z], b], .05, IRON, 7); for (const e of [-.4, .4]) s.tube([[x, y + 1, z], [x + e, y + .2, z]], .004, THREAD, 3);
    s.lamp({ at: [x, y - .75, z], colour: [.6, .85, 1], power: 135, reach: 10.5, kind: 'lamp' });
  }
}
const FLIGHTS = [{ from: OVER.foot, to: OVER.a }, { from: OVER.end, to: OVER.b }] as const, STEPS = 21;
function steps(s: Shape): void {
  const { x0, x1, a, b, y } = OVER; for (const { from, to } of FLIGHTS) {
    const deep = (to - from) / STEPS, rise = (y - Y) / STEPS, out = Math.sign(deep); for (let i = 1; i <= STEPS; i++) { const z = from + deep * i, q = from + deep * (i - 1) - .03 * out; s.box([x0, Y + rise * i - .07, Math.min(z, q)], [x1, Y + rise * i, Math.max(z, q)], STONE, { bevel: .008 }); }
    for (const x of [x0, x1]) { s.tube([[x, Y - .05, from], [x, y - .12, to]], .1, IRON, 6); rail(s, [[x, Y, from], [x, y, to]], { high: 1.05, every: 1.4, paint: IRON }); }
  }
  s.box([x0, y - .16, b], [x1, y, a], STONE, { bevel: .02 }); for (const x of [x0, x1]) rail(s, [[x, y, a], [x, y, b]], { high: 1.05, every: 1.4, paint: IRON }); for (const z of [a - .2, b + .2]) for (const x of [x0 + .15, x1 - .15]) s.tube([[x, Y - 1, z], [x, y - .1, z]], .08, IRON, 7);
}
/** what carries it: a deck, a beam under its edge, and a strut to the rock every five metres */
function deck(s: Shape): void {
  for (const [from, to] of [[OVER.foot, 169.8], [73.6, OVER.end]] as const) { const n = Math.round((to - from) / 5); for (let i = 0; i <= n; i++) {
    const z = from + .2 + (to - from - .4) * i / n, a = rim(z), b = shops(z); s.tube([[a + .35, Y - .75, z], [b + 1.6, Y - 6.6, z]], .16, IRON, 7); s.tube([[a + .1, Y - .62, z], [b + 1.6, Y - .62, z]], .14, IRON, 6); if (i < n) { const q = z + (to - from - .4) / n; s.tube([[a + .2, Y - .4, z], [rim(q) + .2, Y - .4, q]], .17, IRON, 7); s.quad([rim(z), Y - .3, z], [shops(z) + .1, Y - .3, z], [shops(q) + .1, Y - .3, q], [rim(q), Y - .3, q], STONE); s.quad([rim(q), Y - .3, q], [rim(q), Y, q], [rim(z), Y, z], [rim(z), Y - .3, z], STONE); }
  } }
}
export function own(b: Block): void { const s = b.walls; flock(s); steps(s); deck(s); }

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: Math.abs(z1 - z0) / 2 });
/** What is solid of that: both flights, the landing between them, their rails in pieces that climb with them, and the posts of the wires */
export function solids(): Solid[] {
  const { x0, x1, a, b, y } = OVER, up = y - Y;
  return [
    ...FLIGHTS.map(({ from, to }): Solid => { const long = Math.abs(to - from), t = Math.atan2(up, long) * Math.sign(from - to), k = .1; return { tone: 'floor', x: (x0 + x1) / 2, y: (y + Y) / 2 - k / Math.cos(t), z: (from + to) / 2, hx: (x1 - x0) / 2, hy: k, hz: Math.hypot(long, up) / 2, rot: { x: Math.sin(t / 2), y: 0, z: 0, w: Math.cos(t / 2) } }; }),
    /* (a hair over both flights: exactly on the seam, z 130, the felt floors had a hole) */ box(x0, x1, y - .2, y, b - .02, a + .02, 'floor'), ...[x0, x1].map((x) => box(x - .05, x + .05, y, y + 1.05, b, a)),
    ...FLIGHTS.flatMap(({ from, to }) => [x0, x1].flatMap((x) => Array.from({ length: 6 }, (_, i) => { const p = from + (to - from) * i / 6, q = from + (to - from) * (i + 1) / 6; return box(x - .05, x + .05, Y + up * i / 6 - .1, Y + up * (i + 1) / 6 + 1.05, Math.min(p, q), Math.max(p, q)); }))),
  ];
}

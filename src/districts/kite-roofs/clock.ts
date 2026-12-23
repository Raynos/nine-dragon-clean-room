// The clock over the first houses, and the broad chimneys behind it. It stands at five. From the travel stop one sees it over the roofs' edge.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { CLOCK, STACK, STACKS } from './where';

const BOARD: Paint = { scan: 'wood-planks', tint: [1.35, .62, .4], wet: .2, grime: .4 }, POST: Paint = { scan: 'wood-dark', tint: [1.1, .8, .6], wet: .25, grime: .4 }, TILE: Paint = { scan: 'roof-tiles', tint: [.8, 1.05, 1.05], wet: .3, grime: .4 }, IRON: Paint = { scan: 'metal-flaking', tint: [.7, .62, .55], wet: .3, grime: .4 };
/* (with a little light of its own: a lamp burns behind it) */ const FACE: Paint = { scan: 'plain', tint: [.5, .43, .29], grime: .45, glow: .015 }, INK: Paint = { scan: 'plain', tint: [.04, .035, .03], grime: .2 }, BRASS: Paint = { scan: 'plain', tint: [.55, .36, .12], metal: 1, wet: .5 }, GLASS: Paint = { scan: 'plain', tint: [.05, .07, .08], wet: .9 };
/** a hand on the dial: from the middle, `turn` of the way round, so long and so wide at its root */
function hand(s: Shape, turn: number, long: number, wide: number, z: number): void { const a = turn * Math.PI * 2, u: V3 = [Math.sin(a), Math.cos(a), 0], p = (q: number, w: number): V3 => [u[0] * q + u[1] * w, u[1] * q - u[0] * w, z]; s.quad(p(-.1, -wide), p(-.1, wide), p(long, wide * .4), p(long, -wide * .4), INK, { normal: [0, 0, 1] }); s.quad(p(-.1, wide), p(-.1, -wide), p(long, -wide * .4), p(long, wide * .4), INK, { normal: [0, 0, 1] }); }
export function clock(s: Shape): void {
  const { half: h, high, face, sill } = CLOCK, R = .7;
  s.at([CLOCK.x, CLOCK.y, CLOCK.z], 0, () => {
    // boards between four posts, a foot of iron, a belt under the dials
    s.box([-h + .05, 0, -h + .05], [h - .05, high, h - .05], BOARD, { skip: 'y' }); for (const x of [-1, 1]) for (const z of [-1, 1]) s.box([x * h - .09, 0, z * h - .09], [x * h + .09, high, z * h + .09], POST, { bevel: .015 });
    s.box([-h - .06, 0, -h - .06], [h + .06, .3, h + .06], IRON, { bevel: .02 }); for (const y of [face - R - .2, high - .08]) s.box([-h - .11, y - .06, -h - .11], [h + .11, y + .06, h + .11], POST, { bevel: .02 });
    // the roof: four slopes, wide eaves, a rod with a ball
    const e = h + .42, y = high - .02, top: V3 = [0, high + 1.35, 0], c: readonly V3[] = [[-e, y, e], [e, y, e], [e, y, -e], [-e, y, -e]]; c.forEach((a, i) => { const b = c[(i + 1) % 4]!; s.quad(a, b, top, top, TILE); s.quad(b, a, [0, y + .14, 0], [0, y + .14, 0], POST); s.tube([a, top], .05, TILE, 6); });
    s.tube([[0, high + 1.3, 0], [0, high + 2, 0]], .022, IRON, 6, true); s.tube([[0, high + 1.62, 0], [0, high + 1.74, 0]], .07, BRASS, 10, true);
  });
  for (const turn of [0, 90, 180, 270]) s.at([CLOCK.x, CLOCK.y, CLOCK.z], turn, () => {
    s.at([0, face, h - .02], 0, () => {
      s.tube([[0, 0, 0], [0, 0, .08]], R + .07, IRON, 32, true); s.tube([[0, 0, .07], [0, 0, .1]], R, FACE, 32, true);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, big = i % 3 === 0, r0 = big ? .5 : .56, w = big ? .032 : .018, u = Math.sin(a), v = Math.cos(a), p = (q: number, k: number): V3 => [u * q + v * k, v * q - u * k, .104]; s.quad(p(r0, w), p(r0, -w), p(.65, -w), p(.65, w), INK, { normal: [0, 0, 1] }); s.quad(p(r0, -w), p(r0, w), p(.65, w), p(.65, -w), INK, { normal: [0, 0, 1] }); }
      // five o'clock
      hand(s, 5 / 12, .38, .035, .108); hand(s, 0, .57, .025, .112); s.tube([[0, 0, .1], [0, 0, .125]], .045, BRASS, 12, true);
    });
    // a small window under it, only to the east; and a door for whoever winds it, on the other side of the street
    if (turn === 90) { s.box([-.36, sill, h - .06], [.36, sill + .66, h + .01], GLASS); for (const x of [-.36, 0, .36]) s.box([x - .025, sill - .03, h - .02], [x + .025, sill + .69, h + .05], POST); s.box([-.4, sill + .64, h - .02], [.4, sill + .7, h + .06], POST); s.box([-.44, sill - .07, h - .02], [.44, sill, h + .17], POST, { bevel: .01 }); }
    if (turn === 0) { s.box([-.36, .3, h - .04], [.36, 1.98, h + .02], POST, { bevel: .01 }); s.box([.22, 1.1, h + .02], [.27, 1.2, h + .06], IRON); }
  });
}
/** brick, with a stone lid, soot over it and three clay pots */
export function chimneys(s: Shape): void {
  const brick: Paint = { scan: 'paving-blocks', tint: [1.2, .72, .55], wet: .2, grime: .5 }, stone: Paint = { scan: 'concrete-cast', tint: [1.1, 1, .88], wet: .2, grime: .6 }, clay: Paint = { scan: 'plain', tint: [.42, .17, .09], grime: .5 }, soot: Paint = { scan: 'plain', tint: [.03, .028, .026] };
  for (const { x, z, hx, hz } of STACKS) s.at([x, STACK.y, z], 0, () => {
    const y = STACK.high; s.box([-hx, 0, -hz], [hx, y - .1, hz], brick, { bevel: .015 }); s.box([-hx - .06, 0, -hz - .06], [hx + .06, .16, hz + .06], stone, { bevel: .02 }); s.box([-hx - .08, y - .12, -hz - .08], [hx + .08, y, hz + .08], stone, { bevel: .025 });
    for (const k of [-.62, 0, .62]) { const a: V3 = hz > hx ? [0, y, k * hz] : [k * hx, y, 0], high = .42 + (k === 0 ? .1 : 0); s.tube([a, [a[0], y + high, a[2]]], .13, clay, 12, true); s.tube([[a[0], y + high - .06, a[2]], [a[0], y + high + .01, a[2]]], .16, clay, 12, true); s.tube([[a[0], y + high, a[2]], [a[0], y + high + .015, a[2]]], .1, soot, 12, true); }
  });
}

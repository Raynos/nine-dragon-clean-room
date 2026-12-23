// Striped cloth over the ring of counters in the hall, lit from below by what burns on them. Its front ends at 14.1 m from the middle, on the counters' outer
// half: the fight's lens looks over the inner one. From the hall's floor one sees each from beneath, so they hang steep and wear their stripes on both sides.
import type { Paint, V3 } from '../../look/parts/shape';
import type { Set4 } from '../../look/hall/build';
import { P } from '../../look/hall/paints';
import { round } from './where';

type RGB = readonly [number, number, number];
const RAD = Math.PI / 180, RED: RGB = [.52, .085, .05], TEAL: RGB = [.035, .24, .25], OCHRE: RGB = [.55, .27, .045], CREAM: RGB = [.72, .56, .34];
/** counter, how wide, how high its back is, how far one side has sunk (degrees), and its colour. No two at one height; the gaps leave the hanging fish to be seen */
const CLOTHS = [[1, 4.4, 3.75, 2, RED], [2, 3.5, 4, -3, TEAL], [4, 4.8, 3.8, 1.5, RED], [5, 3.6, 3.6, -2, TEAL], [7, 4, 3.7, 2, OCHRE], [8, 4.8, 3.95, -1.5, TEAL], [10, 4.4, 3.8, 2.5, RED]] as const;
const OUT = 2.05, DROP = .95, EDGE = .3, STRIPE = .32;
export function cloths({ shape }: Set4): void {
  for (const [k, wide, high, sunk, hue] of CLOTHS) {
    const [x, z] = round(k * 30, 16.2), w = wide / 2, lean = Math.tan(sunk * RAD), n = Math.round(wide / STRIPE), ROWS = 4;
    // (it hangs through between its two sides and from back to front)
    const at = (u: number, t: number): V3 => [u, high + u * lean - DROP * t - Math.sin(t * Math.PI) * .1 - (1 - (u / w) ** 2) * .1 * (1 - t * .4), OUT * t];
    shape.at([x, 0, z], k * 30 + 180, () => {
      for (let i = 0; i < n; i++) {
        const tint = i % 2 ? CREAM : hue, over: Paint = { scan: 'plaster-pink', tint, wet: .6, grime: .75 }, under: Paint = { ...over, wet: 0, grime: .55, glow: .012 }, a = -w + wide * i / n, b = -w + wide * (i + 1) / n;
        for (let j = 0; j < ROWS; j++) {
          const p = at(a, (j + 1) / ROWS), q = at(b, (j + 1) / ROWS), r = at(b, j / ROWS), s = at(a, j / ROWS), low = ([u, y, v]: V3): V3 => [u, y - .012, v];
          shape.quad(p, q, r, s, over, { u0: a, v0: -OUT * (j + 1) / ROWS, top: 9, base: 9 }); shape.quad(low(q), low(p), low(s), low(r), under, { top: 9, base: 9 });
        }
        // the hanging edge: one scallop to a stripe, in three pieces
        const p = at(a, 1), q = at(b, 1); for (let c = 0; c < 3; c++) { const f = c / 3, g = (c + 1) / 3, y = (e: number): number => p[1] + (q[1] - p[1]) * e, u = (e: number): number => a + (b - a) * e, d0 = EDGE * (c === 0 ? .55 : 1), d1 = EDGE * (c === 2 ? .55 : 1);
          shape.quad([u(f), y(f) - d0, OUT + .02], [u(g), y(g) - d1, OUT + .02], [u(g), y(g), OUT], [u(f), y(f), OUT], under); shape.quad([u(g), y(g) - d1, OUT + .01], [u(f), y(f) - d0, OUT + .01], [u(f), y(f), OUT - .01], [u(g), y(g), OUT - .01], over); }
      }
      for (const e of [-1, 1]) { const u = e * (w - .06), top = high + u * lean; shape.tube([[u, 0, 0], [u, top, 0]], .035, P.iron, 5); shape.tube([[u, 1.25, 1.95], [u, top - DROP, 1.95]], .025, P.iron, 5); shape.tube([[u, top + .9, -.1], [u, top - DROP * .9, OUT * .9]], .009, P.cloth, 4); }
      // a warm bulb under it, close over the goods: it reaches the cloth and who stands there, and no wall
      const u = w * .3; shape.tube([[u, high + u * lean - .55, 1], [u, 2.62, 1]], .008, P.black, 4); shape.box([u - .05, 2.5, .95], [u + .05, 2.62, 1.05], { scan: 'plain', tint: [1, .62, .28], glow: .7 }, { bevel: .02 });
      shape.lamp({ at: [u, 2.35, 1.1], colour: [1, .6, .28], power: 13, reach: 4.5, kind: 'room' });
    });
  }
}

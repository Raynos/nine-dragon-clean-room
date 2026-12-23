// What the rich side is made of: pale stone rubbed smooth, dark green stone, bronze, and lamps nobody sees. And what the other side is made of.
import type { Green } from '../../look/green/green';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { between } from '../../look/things/make';
import { hedge } from '../cloud-gardens/plants';

export const /** (no paler: a quarter of the road was plain white in the noon sun) */ PALE: Paint = { scan: 'paving-granite', tint: [1, .96, .88], wet: .85, grime: .04 }, BAND: Paint = { scan: 'plain', tint: [.011, .019, .016], wet: .9, grime: .04 }, WALL: Paint = { scan: 'plain', tint: [.46, .42, .35], wet: .5, grime: .06 };
export const JADE: Paint = { scan: 'paving-granite', tint: [.075, .17, .135], wet: 1, grime: .05 }, BRONZE: Paint = { scan: 'plain', tint: [.42, .29, .14], metal: .9, wet: .65, grime: .12 }, GOLD: Paint = { scan: 'plain', tint: [.72, .5, .2], metal: .95, wet: .7, grime: .06 };
export const COVE: Paint = { scan: 'plain', tint: [1, .72, .42], glow: .2 }, ALABASTER: Paint = { scan: 'plain', tint: [1, .7, .42], glow: .05 }, CRYSTAL: Paint = { scan: 'plain', tint: [1, .84, .6], glow: .3 };
export const GLASS: Paint = { scan: 'plain', tint: [.035, .05, .06], wet: 1, metal: .35, grime: .03 };
/** the servants' side */
export const YARD: Paint = { scan: 'concrete-stained', tint: [.62, .58, .52], wet: .6, grime: .8 }, TILES: Paint = { scan: 'tile-white', tint: [.86, .84, .76], wet: .35, grime: .75 }, PLASTER: Paint = { scan: 'plaster-mossy', tint: [.9, .84, .74], wet: .25, grime: .7 }, DOORGREEN: Paint = { scan: 'metal-green', tint: [.55, .62, .5], wet: .3, grime: .5 };
export const WARM = [1, .7, .4] as const, BULB = [1, .62, .3] as const;
/** The street kit's climbers are a fresh yellow green, which shines against the evening sky here: whatever `draw` adds comes out darker and bluer, like the clipped trees */
export function shaded(g: Green, draw: () => void): void {
  const whole = g.point; g.point = (at, n, u, v, [r, k, b], ...rest) => whole.call(g, at, n, u, v, [r * .42, k * .5, b * .62], ...rest);
  try { draw(); } finally { g.point = whole; }
}
/** A clipped hedge in the same dark leaves, and dark between them too: the garden's own heart is a light green, and in the low sun one would see a painted box with leaves on it */
export function dense(g: Green, s: Shape, seed: number, from: readonly [number, number], to: readonly [number, number], y: number, half: number, high: number): void {
  const [ax, az] = from, [bx, bz] = to, along = Math.hypot(bx - ax, bz - az), turn = Math.atan2(az - bz, bx - ax) * 180 / Math.PI; shaded(g, () => {
    hedge(g, s, seed, from, to, y, half, high);
    // the shears never get all of it: along both upper edges and down the corners young leaves stand out by a finger's or a hand's breadth, so that no edge of it is a line
    const r = dice(seed * 41 + 9), ux = (bx - ax) / along, uz = (bz - az) / along, edge = 2 * along + 4 * high;
    for (let i = 0, n = Math.round(edge * 46); i < n; i++) {
      const q = r() * edge, over = q < 2 * along, side = (over ? q < along : r() < .5) ? 1 : -1, u = over ? q % along : r() < .5 ? 0 : along, up = over ? high - between(r, 0, .07) : r() * high, e = over ? 0 : u ? 1 : -1, wide = half - between(r, 0, .05), tone = between(r, .7, 1.5);
      const out: V3 = [-uz * side + ux * e, over ? between(r, .2, 1.5) : between(r, -.4, .5), ux * side + uz * e], l = Math.hypot(...out);
      g.leaf({ at: [ax + ux * u - uz * side * wide, y + up, az + uz * u + ux * side * wide], long: between(r, .11, .21), kind: 'small', near: 0, yaw: Math.atan2(out[2], out[0]) + between(r, -.9, .9), rise: out[1] * .8 + between(r, -.3, .3), droop: between(r, .1, .6), roll: between(r, -.7, .7), fold: .25, tint: [.7 * tone, .95 * tone, .5 * tone], open: 1, sway: .2, beat: r(), out: [out[0] / l, out[1] / l, out[2] / l], round: .6 });
    }
    // and larger ones over both faces and both ends, each standing off by itself, so that a face has light and shade of its own
    for (let i = 0, face = along * high * 2, n = Math.round(face * 34), all = n + Math.round(half * high * 4 * 60); i < all; i++) {
      const side = r() < .5 ? 1 : -1, end = i >= n, up = .04 + r() * (high - .08), tone = between(r, .5, 1.25), off = between(r, -.03, .03), u = end ? (side > 0 ? along - .03 + off : .03 - off) : r() * along, wide = end ? between(r, 0, half) * (r() < .5 ? -1 : 1) : half + off, N: V3 = end ? [ux * side, between(r, 0, .5), uz * side] : [-uz * side, between(r, 0, .5), ux * side];
      g.leaf({ at: [ax + ux * u - uz * side * wide, y + up, az + uz * u + ux * side * wide], long: between(r, .13, .19), kind: 'small', near: 0, yaw: Math.atan2(N[2], N[0]) + between(r, -1.2, 1.2), rise: between(r, -1.1, -.2), droop: between(r, .1, .5), roll: between(r, -.6, .6), fold: .25, tint: [.7 * tone, .95 * tone, .5 * tone], open: .5 + .4 * up / high, sway: .15, beat: r(), out: N, round: .6 });
    }
  });
  // (as metal, for its colour alone: any other plain paint has a sheen, which the low sun makes brighter than so dark a green, and one saw an olive box)
  s.at([ax, y, az], turn, () => s.box([.03, 0, -half + .045], [along - .03, high - .045, half - .045], { scan: 'plain', tint: [.012, .026, .008], wet: 0, metal: 1 }, { skip: 'y' }));
}

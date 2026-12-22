// The red wine house that closes the sunny street (row L14g). Deep eaves throw their own shade on the front, columns stand free
// before the walls, and the windows behind them are dark. No edge is painted brighter than what it belongs to.
import { ROOMS } from '../parts/panes';
import { signBoard } from '../parts/parts';
import type { Paint, Shape, V3 } from '../parts/shape';
import { patch } from './gorge';
import { dice, type RGB } from './street';

// (lacquer that sixty summers have dried, glaze gone grey, and timber nobody has painted since)
const WALL: Paint = { scan: 'plaster-pink', tint: [.95, .46, .56], grime: .9 }, COLUMN: Paint = { scan: 'plaster-pink', tint: [1.12, .42, .52], grime: .8 }, FRAME: Paint = { scan: 'plaster-pink', tint: [.66, .32, .38], grime: .9 };
const DARK: Paint = { scan: 'wood-dark', tint: [1.1, .85, .8], grime: .9 }, WORN: Paint = { scan: 'concrete-stained', tint: [1.25, 1.15, 1.1], grime: 1 }, RIDGE: Paint = { scan: 'concrete-stained', tint: [.62, .74, .6], grime: 1 };
const GLAZE: readonly RGB[] = [[.85, 1.5, 1.15], [.75, 1.32, 1.05], [.95, 1.55, 1.2], [.8, 1.25, 1.1], [1.05, 1.5, 1.25]];

/** Rows of round tiles down a slope: a rib every 30 cm, each course a little apart in colour. `at(u, t)`: u across 0 to 1, t from the ridge to the eave. */
function tiles(s: Shape, r: () => number, wide: number, at: (u: number, t: number) => V3, rows = 5): void {
  const n = Math.max(4, Math.round(wide / .3));
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const u0 = i / n, u1 = (i + 1) / n, m = u0 + (u1 - u0) * .45, t0 = j / rows, t1 = (j + 1) / rows, k = .82 + r() * .3, g = GLAZE[Math.floor(r() * GLAZE.length)]!, paint: Paint = { scan: 'roof-tiles', tint: [g[0] * k, g[1] * k, g[2] * k], grime: .7 }, up = (p: V3): V3 => [p[0], p[1] + .075, p[2] + .03];
    // one flank and one gutter: from below nobody sees more of a rib than that
    const a = at(u0, t1), b = up(at(m, t1)), c = up(at(m, t0)), d = at(u0, t0), e = at(u1, t1), f = at(u1, t0), o = { u0: u0 * wide, v0: t1 * 2, top: 9, base: 9 };
    s.quad(a, b, c, d, paint, o); s.quad(b, e, f, c, { ...paint, tint: paint.tint!.map((v) => v * .72) as unknown as RGB }, o);
  }
}
/** the edge of a roof seen from below: a dark board, a dark ceiling, and the ends of the rafters */
function eave(s: Shape, a: V3, b: V3, back: number): void {
  const low = (p: V3, y: number, z = 0): V3 => [p[0], p[1] - y, p[2] + z];
  s.quad(low(a, .15), low(b, .15), b, a, DARK, { top: 9, base: 9 }); s.quad(low(b, .15), low(a, .15), low(a, .05, -back), low(b, .05, -back), DARK, { top: 9, base: 9 });
}

/** A roof on four sides with corners that lift. The origin is in its middle, at the height of its eaves. */
function crowned(s: Shape, r: () => number, o: { w: number; d: number; rise: number; ridge: number; lift: number }): void {
  const { w, d, rise, ridge, lift } = o, at = (side: 0 | 1 | -1) => (u: number, t: number): V3 => {
    const q = u * 2 - 1, x = ridge + (w - ridge) * t, z = .12 + (d - .12) * t, y = rise * Math.pow(1 - t, 1.75) + Math.pow(Math.abs(q), 4) * t * t * lift;
    return side === 0 ? [q * x, y, z] : [side * x, y, -side * q * z];
  };
  tiles(s, r, w * 2, at(0)); for (const side of [1, -1] as const) { const f = at(side); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) s.quad(f(i / 4, (j + 1) / 5), f((i + 1) / 4, (j + 1) / 5), f((i + 1) / 4, j / 5), f(i / 4, j / 5), { scan: 'roof-tiles', tint: GLAZE[1], grime: .8 }, { top: 9, base: 9 }); }
  for (let i = 0; i < 12; i++) eave(s, at(0)(i / 12, 1), at(0)((i + 1) / 12, 1), d * .5);
  for (const x of [-1, 1]) {
    s.tube(Array.from({ length: 8 }, (_, i): V3 => { const p = at(0)(x > 0 ? 1 : 0, i / 7); return [p[0], p[1] + .07, p[2]]; }), .085, RIDGE, 6);
    const tip = at(0)(x > 0 ? 1 : 0, 1); s.tube([[tip[0], tip[1] + .07, tip[2]], [tip[0] + x * .12, tip[1] + .2, tip[2] + .08], [tip[0] + x * .14, tip[1] + .4, tip[2] + .08]], .05, RIDGE, 5);
    // the beasts at the ends of the ridge
    s.box([x * ridge - .13, rise, -.1], [x * ridge + .13, rise + .42, .14], RIDGE, { bevel: .04 }); s.box([x * ridge - .28, rise + .36, -.08], [x * ridge + .2, rise + .56, .12], RIDGE, { bevel: .05 });
  }
  s.box([-ridge, rise - .05, -.09], [ridge, rise + .2, .13], RIDGE, { bevel: .03 });
}
/** A roof that leans on a wall: from the height `y0` at `z0` down to `y1` at `z1`. */
function leaning(s: Shape, r: () => number, x0: number, x1: number, y0: number, z0: number, y1: number, z1: number): void {
  const at = (u: number, t: number): V3 => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * (1 - Math.pow(1 - t, 1.35)), z0 + (z1 - z0) * t];
  tiles(s, r, x1 - x0, at, 4); eave(s, at(0, 1), at(1, 1), z1 - z0); s.box([x0, y0 - .08, z0 - .1], [x1, y0 + .12, z0 + .1], RIDGE, { bevel: .03 });
}
/** a dark window behind its lattice */
function dim(s: Shape, x0: number, x1: number, y0: number, y1: number, z: number, lit: number): void {
  s.pane({ at: [x0, y0, z + .012], wide: x1 - x0, tall: y1 - y0, room: ROOMS.living, lit }); const n = Math.max(2, Math.round((x1 - x0) / .5));
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, q = i % n ? .022 : .05; s.box([x - q, y0, z], [x + q, y1, z + .07], FRAME, { skip: 'yYz' }); }
  for (const y of [y0, y0 + (y1 - y0) * .68, y1]) s.box([x0 - .05, y - .035, z], [x1 + .05, y + .035, z + .08], FRAME, { skip: 'xXz' });
}

/** The house itself, 19 m high. The origin is in the middle of its foot; it looks along +z. */
export function palace(s: Shape): void {
  const r = dice(811), W = 8.4, B = 2;
  // two wings of two floors: the wall, a gallery before it, columns at its edge
  for (const side of [-1, 1] as const) {
    const x = (v: number): number => side * v, span = (a: number, b: number): [number, number] => side > 0 ? [a, b] : [-b, -a], [w0, w1] = span(B, W);
    s.box([w0, 0, -4], [w1, 12.6, 3.4], WALL, { skip: 'yz' }); s.box([w0, 12.6, -4], [w1, 14.9, 2.4], WALL, { skip: 'yz' });
    for (const [y, h] of [[5.1, .45], [8, .42], [11.35, .5]] as const) s.box([w0, y, 3.4], [w1, y + h, 4.75], y === 8 ? WORN : WALL, { bevel: .02, skip: 'z' });
    for (let i = 0; i <= 3; i++) s.tube([[x(B + .1 + i * 2.03), 0, 4.55], [x(B + .1 + i * 2.03), 11.4, 4.55]], .17, COLUMN, 9);
    for (let i = 0; i < 3; i++) {
      const [a, b] = span(B + .42 + i * 2.03, B + 1.85 + i * 2.03);
      dim(s, a, b, 6.1, 7.6, 3.4, r() < .3 ? .5 : 0); dim(s, a, b, 9.15, 10.95, 3.4, r() < .3 ? .5 : 0); dim(s, a, b, 13, 13.95, 2.4, 0);
      // a low rail between the columns
      for (const y of [5.62, 8.5]) { for (const q of [.12, .72]) s.box([a - .3, y + q, 4.52], [b + .3, y + q + .06, 4.6], FRAME, { skip: 'xX' }); for (let k = 0; k <= 6; k++) { const v = a - .24 + (b - a + .48) * k / 6; s.box([v - .02, y + .12, 4.54], [v + .02, y + .74, 4.58], FRAME, { skip: 'yY' }); } }
    }
    for (let i = 0; i < 9; i++) patch(s, x(B + .5 + r() * (W - B - 1)), [5.33, 8.2, 11.6][i % 3]! + (r() - .5) * .2, 4.757 + i * .0004, .12 + r() * .4, .04 + r() * .1, i % 2 ? WORN : { scan: 'concrete-stained', tint: [.8, .62, .6], grime: 1 }, r);
    leaning(s, r, w0, w1, 13, 2.5, 11.85, 5.6); leaning(s, r, w0, w1, 16, .8, 14.75, 3.9);
    leaning(s, r, w0, w1, 5.15, 4.7, 4.5, 6.1); // (over the doors on the ground)
    for (let i = 0; i < 3; i++) { const [a, b] = span(B + .42 + i * 2.03, B + 1.85 + i * 2.03); s.pane({ at: [a, .5, 3.412], wide: b - a, tall: 3, room: ROOMS.tea, lit: 1.6 }); for (const v of [a, (a + b) / 2, b]) s.box([v - .05, .1, 3.4], [v + .05, 3.6, 3.5], FRAME, { skip: 'yz' }); }
  }
  // the bay in the middle: it stands out over the steps and wears the board
  s.box([-B, 5.2, -4], [B, 13.4, 4.9], WALL, { skip: 'yz' }); s.box([-B - .1, 12.15, 4.9], [B + .1, 12.9, 5.25], DARK, { bevel: .02, skip: 'z' });
  for (const x of [-B, B]) s.tube([[x, 5, 5.05], [x, 12.9, 5.05]], .2, COLUMN, 10);
  s.at([0, 13.1, 3.3], 0, () => crowned(s, r, { w: 3.3, d: 3.4, rise: 2.3, ridge: 1.5, lift: .55 }));
  s.at([0, 6.15, 5.05], 0, () => { signBoard(s, 'day-restaurant', { wide: 2.7, tall: 5.9 }); const gold: Paint = { scan: 'plaster-pink', tint: [.85, .8, .42], grime: 1 }; for (const x of [-1.42, 1.42]) s.box([x - .06, -.08, -.05], [x + .06, 5.98, .13], gold, { bevel: .015 }); for (const y of [-.1, 5.88]) s.box([-1.42, y, -.05], [1.42, y + .12, .13], gold, { bevel: .015 }); });
  // the small storey on top
  s.box([-2.5, 14, -3], [2.5, 16.9, 1.9], WALL, { skip: 'yz' }); for (const x of [-2.5, -.85, .85, 2.5]) s.tube([[x, 15, 2.35], [x, 16.7, 2.35]], .12, COLUMN, 7); for (const x of [-1.68, 0, 1.68]) dim(s, x - .55, x + .55, 15.75, 16.55, 1.9, 0);
  s.at([0, 16.75, 0], 0, () => crowned(s, r, { w: 3.7, d: 3.7, rise: 1.9, ridge: 1.7, lift: .6 }));
  // the porch, its steps, and a dark hall with a few lamps in it
  for (const x of [-B, B]) s.tube([[x, .5, 7.1], [x, 4.7, 7.1]], .22, COLUMN, 10); s.box([-B - .25, 4.1, 6.95], [B + .25, 4.62, 7.25], WALL, { bevel: .02 });
  s.at([0, 4.75, 5.4], 0, () => crowned(s, r, { w: 2.95, d: 2.7, rise: 1.4, ridge: 1.7, lift: .5 }));
  s.pane({ at: [-B + .2, .5, 4.2], wide: B * 2 - .4, tall: 3.5, room: ROOMS.tea, lit: 2.2 }); for (const x of [-B + .2, -.65, .65, B - .2]) s.box([x - .07, .5, 4.2], [x + .07, 4.2, 4.4], FRAME, { bevel: .01, skip: 'yz' }); s.box([-B, 4, 4.1], [B, 5.2, 4.5], WALL, { skip: 'z' });
  for (const x of [-1.25, 1.25]) { s.tube([[x, 3.25, 6.6], [x, 3.65, 6.6]], .2, { scan: 'plain', tint: [.9, .16, .06], glow: .05 }, 10, true); s.tube([[x, 3.65, 6.6], [x, 4.15, 6.6]], .012, DARK, 4); }
  for (let i = 0; i < 4; i++) s.box([-3.2, 0, 6.6 + i * .32], [3.2, .6 - i * .15, 6.92 + i * .32], WORN, { bevel: .02, skip: 'yz' });
}

// The lanterns that are the pieces of the game over the chess yard: drums of paper with their sign round the side and, for whoever stands under them, on the bottom. Warm light and red signs have the south, cool
// light and blue signs the north. Each is there twice, burning and dark, and one of the two is shown.
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { plain } from '../../look/things/make';
import signs from './signs.json';

/** which sign each piece wears */ export const SIGN: Readonly<Record<string, string>> = { K: '帥', A: '仕', E: '相', H: '傌', R: '俥', C: '炮', P: '兵', k: '將', a: '士', e: '象', h: '馬', r: '車', c: '砲', p: '卒' };
/** half as wide, and as high (m) */ export const DRUM = { r: .56, high: .78 } as const;
const STROKES = signs as unknown as Readonly<Record<string, readonly (readonly (readonly [number, number])[])[]>>;
/** a sign as a brush would write it: flat strokes `thick` wide, put where `on` says, out of the unit square */
export function written(s: Shape, sign: string, thick: number, paint: Paint, on: (x: number, y: number) => V3, normal?: (x: number, y: number) => V3): void {
  for (const line of STROKES[sign] ?? []) for (let i = 0; i + 1 < line.length; i++) {
    const [ax, ay] = line[i]!, [bx, by] = line[i + 1]!, d = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / d, uy = (by - ay) / d, w = thick / 2, e = thick * .3, x0 = ax - ux * e, y0 = ay - uy * e, x1 = bx + ux * e, y1 = by + uy * e;
    s.quad(on(x0 + uy * w, y0 - ux * w), on(x1 + uy * w, y1 - ux * w), on(x1 - uy * w, y1 + ux * w), on(x0 - uy * w, y0 + ux * w), paint, normal ? { normal: normal((ax + bx) / 2, (ay + by) / 2) } : {});
  }
}
const FRAME = plain([.1, .05, .03], { wet: .3 }), CORD = plain([.05, .045, .04]);
/** one lantern, its middle at 0, hung by its cord from `cord` m over it */
export function drum(s: Shape, kind: string, lit: boolean, cord: number): void {
  const south = kind < 'a', { r, high } = DRUM, h = high / 2, n = 20, paper: Paint = lit ? (south ? plain([1, .5, .17], { glow: .15 }) : plain([.42, .74, 1], { glow: .115 })) : plain(south ? [.4, .25, .15] : [.2, .27, .32], { grime: .3 }), ink: Paint = lit ? (south ? plain([.4, .006, .003], { glow: .018 }) : plain([.002, .012, .09], { glow: .006 })) : plain(south ? [.2, .015, .01] : [.01, .025, .07]);
  const p = (i: number, y: number, q: number = r): V3 => { const a = i / n * Math.PI * 2; return [Math.sin(a) * q, y, Math.cos(a) * q]; };
  for (let i = 0; i < n; i++) { s.quad(p(i, -h), p(i + 1, -h), p(i + 1, h), p(i, h), paper); s.quad(p(i, -h, .02), p(i + 1, -h, .02), p(i + 1, -h), p(i, -h), paper, { normal: [0, -1, 0] }); s.quad(p(i, h), p(i + 1, h), p(i + 1, h, .02), p(i, h, .02), paper, { normal: [0, 1, 0] }); }
  for (const y of [-h, h]) s.tube(Array.from({ length: n + 1 }, (_, i) => p(i, y)), .026, FRAME, 5); for (let i = 0; i < 4; i++) s.tube([p(i * 5 + 2.5, -h), p(i * 5 + 2.5, h)], .014, FRAME, 4);
  // round the side four times, and once below: he reads it from under it as from afar, his head towards the river
  const tall = high * .86, sign = SIGN[kind]!, R = r + .012; for (let k = 0; k < 4; k++) { const a0 = k * Math.PI / 2, to = (x: number): number => a0 + (x - .5) * tall / R; written(s, sign, .085, ink, (x, y) => [Math.sin(to(x)) * R, (y - .5) * tall, Math.cos(to(x)) * R], (x) => [Math.sin(to(x)), 0, Math.cos(to(x))]); }
  const flat = r * 1.45, turn = south ? 1 : -1; written(s, sign, .085, ink, (x, y) => [(x - .5) * flat * turn, -h - .012, (y - .5) * flat * turn], () => [0, -1, 0]);
  s.tube([[0, h, 0], [0, h + .18, 0]], .03, FRAME, 6, true); for (let i = 0; i < 3; i++) s.tube([p(i / 3 * n, h), [0, h + .2, 0]], .006, CORD, 3); s.tube([[0, h + .18, 0], [0, cord, 0]], .009, CORD, 4);
}
export function lanternOf(kind: string, lit: boolean, cord: number): Shape { const s = new Shape(); drum(s, kind, lit, cord); s.lamps.length = 0; return s; }

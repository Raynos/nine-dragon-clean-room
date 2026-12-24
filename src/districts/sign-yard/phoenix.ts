// The phoenix's lines, told once: neon.ts bends the glass out of them, phoenix-light.ts the light in it. No three here, for the glass is bent in the worker.
import type { V3 } from '../../look/parts/shape';
import type { RGB } from '../../look/things/make';

export type XY = readonly [x: number, y: number];
/** a smooth line through those points */
export function bent(points: readonly XY[], z: number, every = 5): V3[] {
  const out: V3[] = [], at = (i: number): XY => points[Math.max(0, Math.min(points.length - 1, i))]!; for (let i = 0; i + 1 < points.length; i++) for (let k = 0; k < every; k++) { const t = k / every, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (j: 0 | 1): number => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1), z]); } const l = points[points.length - 1]!; out.push([l[0], l[1], z]); return out;
}
export const RED: RGB = [1, .12, .06], GOLD: RGB = [1, .62, .12], PINK: RGB = [1, .2, .5], TEAL: RGB = [.1, .95, .8], WHITE: RGB = [1, .9, .75];
/** a tube: its line, its colour, how thick; 1 a wing, 0 the body, -1 a tail; and whether it is the feather that waits for a red tube */
export interface Tube { line: V3[]; colour: RGB; r: number; part: -1 | 0 | 1; dark: boolean }
/** which feather of the wing at the lane's side is dark, counted from the lowest */ const DARK = 2;
/** nine metres from wing to wing: two fans of feathers, a neck like an S, and five long tails */
export function phoenix(): Tube[] {
  const all: Tube[] = [], tube = (points: readonly XY[], colour: RGB, z = .2, r = .034, part: Tube['part'] = 0, dark = false): void => { all.push({ line: bent(points, z), colour, r, part, dark }); };
  for (const e of [-1, 1]) {
    for (let i = 0; i < 7; i++) { const a = (186 - i * 13.5) * Math.PI / 180, long = 4 - Math.max(0, i - 2) * .36 - (i ? 0 : .5), x = (r: number): number => e * (.42 - Math.cos(a) * r), y = (r: number): number => 3.1 + Math.sin(a) * r * .8 + .5 * Math.sin(r * .8); const n = .13; tube([[x(.3), y(.3)], [x(long * .5), y(long * .5) + n], [x(long * .86), y(long * .86) + n], [x(long), y(long)], [x(long * .86), y(long * .86) - n], [x(long * .5), y(long * .5) - n], [x(.3), y(.3)]], i % 2 ? GOLD : RED, .2 + i * .012, .034, 1, e > 0 && i === DARK); if (i % 2 === 0) tube([[x(.9), y(.9)], [x(long * .8), y(long * .8)]], PINK, .25, .022, 1); }
    for (let i = 0; i < 2; i++) { const w = 1.1 + i * 1.15; tube([[e * .16, 2], [e * w * .5, 1.35 - i * .1], [e * w, .95 - i * .12], [e * (w + .35), .4], [e * (w + .1), .08], [e * (w - .16), .3]], i ? TEAL : GOLD, .22 + i * .02, .034, -1); }
  }
  tube([[0, 2], [.05, 1.2], [-.08, .6], [.1, .1]], RED, .2, .034, -1); tube([[-.42, 3.1], [-.46, 2.5], [0, 1.86], [.46, 2.5], [.42, 3.1]], RED, .26); for (let k = 0; k < 4; k++) tube([[-.3 + k * .02, 2.4 + k * .25], [0, 2.2 + k * .25], [.3 - k * .02, 2.4 + k * .25]], GOLD, .27, .022);
  tube([[-.4, 3.08], [-.3, 3.6], [.12, 3.95], [.1, 4.4], [-.24, 4.72], [-.6, 4.66], [-.96, 4.44], [-.62, 4.42], [-.4, 4.2], [-.12, 3.86], [-.02, 3.5], [.42, 3.08]], RED, .26); tube([[-.36, 4.6], [-.3, 4.56], [-.34, 4.52]], WHITE, .28, .04); for (let k = 0; k < 3; k++) tube([[-.2 + k * .1, 4.72 - k * .05], [-.1 + k * .22, 5.15 - k * .1], [.12 + k * .26, 5.2 - k * .2]], k === 1 ? TEAL : PINK, .26, .024);
  return all;
}

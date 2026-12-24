// What the mask yard has of its own: the stage on its rim, with bamboo, a red roof of cloth and a painted cloth behind; and the masks, as tall as a man and one twice that, of paper on ribs with a
// light behind it, painted as the players paint their faces: red for who is loyal, white for who schemes, black, gold and blue. One sees them from across the gorge.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { turned } from '../../look/things/make';
import { GOLD, RED } from '../quarter';
import { FRONT, inner, on, rim, STAGE, STEPS, Y } from './where';

type RGB = readonly [number, number, number];
const RAD = Math.PI / 180, BAMBOO: Paint = { scan: 'wood-planks', tint: [.95, .78, .42], wet: .3, grime: .4 }, BOARDS: Paint = { scan: 'wood-planks', tint: [.62, .4, .27], wet: .4, grime: .5 }, DARK: Paint = { scan: 'plain', tint: [.03, .022, .018], wet: .3 }, ink = (c: RGB, glow = 0): Paint => ({ scan: 'plain', tint: [...c], ...(glow && { glow }) });
const SCARLET: RGB = [.78, .03, .015], CHALK: RGB = [1, .9, .74], COAL: RGB = [.018, .014, .016], BRASS: RGB = [1, .52, .06], SEA: RGB = [.03, .22, .5];
/** a face: its ground, its brows and lines, round its eyes, its cheeks and forehead */ interface Face { base: RGB; line: RGB; round: RGB; mark: RGB }
export const FACES: readonly Face[] = [{ base: SCARLET, line: COAL, round: CHALK, mark: BRASS }, { base: CHALK, line: COAL, round: SCARLET, mark: SCARLET }, { base: [.05, .04, .05], line: CHALK, round: CHALK, mark: SCARLET }, { base: BRASS, line: COAL, round: SCARLET, mark: CHALK }, { base: SEA, line: CHALK, round: BRASS, mark: SCARLET }];
/** One mask, `h` metres high, its middle at the origin, looking to +z. The paper is a shell of rings; what is painted on it lies as bands just before it, each between a lower and an upper line, on both halves */
function mask(s: Shape, h: number, f: Face, seed: number): void {
  const H = h / 2, W = H * .78, out = (u: number, v: number): number => H * .42 * Math.sqrt(Math.max(0, 1 - Math.min(1, u * u + v * v) * .96)), wide = (v: number): number => (v > 0 ? 1 : 1 - .22 * v * v), at = (u: number, v: number, more = 0): V3 => [u * W * wide(v), v * H, out(u, v) + more], lit = f.base[0] + f.base[1] + f.base[2] < .3 ? .5 : .07, N = 28, M = 7;
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const p = (k: number, r: number): V3 => at(Math.cos(k / N * Math.PI * 2) * r, Math.sin(k / N * Math.PI * 2) * r), a = j / M, b = (j + 1) / M, q = [p(i, a), p(i, b), p(i + 1, b), p(i + 1, a)] as const, c = ink(f.base, lit * (1.1 - .55 * b * b)); s.quad(q[0], q[1], q[2], q[3], c); s.quad(q[3], q[2], q[1], q[0], ink(f.base, lit * .55)); }
  s.tube(Array.from({ length: N + 1 }, (_, i) => at(Math.cos(i / N * Math.PI * 2), Math.sin(i / N * Math.PI * 2))), H * .022, GOLD, 6);
  const band = (u0: number, u1: number, low: (t: number) => number, high: (t: number) => number, c: RGB, lift: number, glow: number, both = true): void => { const n = 12, paint = ink(c, glow); for (const e of both ? [1, -1] : [1]) for (let i = 0; i < n; i++) { const t = i / n, q = (i + 1) / n, u = u0 + (u1 - u0) * t, w = u0 + (u1 - u0) * q, a = at(e * u, low(t), lift), b = at(e * w, low(q), lift), c1 = at(e * w, high(q), lift), d = at(e * u, high(t), lift); if (e * (u1 - u0) > 0) s.quad(a, b, c1, d, paint); else s.quad(d, c1, b, a, paint); } };
  const arc = (t: number): number => Math.sin(t * Math.PI), L = H * .012, g = (c: RGB): number => (c[0] + c[1] + c[2] < .1 ? 0 : .06);
  // round the eyes, the eyes, brows like flames; a mark on the brow, the nose, cheeks that curl, the mouth
  band(.1, .74, (t) => .1 - .2 * arc(t) + .16 * t, (t) => .16 + .2 * arc(t) + .16 * t, f.round, L, g(f.round)); band(.17, .62, (t) => .15 - .055 * arc(t) + .13 * t, (t) => .15 + .1 * arc(t) + .13 * t, COAL, L * 2, 0); band(.3, .44, (t) => .2 - .03 * arc(t), (t) => .2 + .05 * arc(t), CHALK, L * 3, .09);
  band(.08, .88, (t) => .3 + .34 * t ** 1.4 + .02 * Math.sin(t * 16), (t) => .34 + .16 * arc(t ** .7) + .4 * t ** 1.4, f.line, L * 2, g(f.line));
  band(0, .1, (t) => .44 + .1 * t, (t) => .84 - .3 * t * t, f.mark, L * 2, g(f.mark)); if (seed % 2) band(.18, .34, (t) => .6 + .1 * t, (t) => .62 + .14 * arc(t) + .06 * t, f.mark, L * 2, g(f.mark));
  band(0, .17, (t) => -.2 + .05 * t, (t) => (t < .45 ? .22 - .6 * t : -.05 - .14 * (t - .45)), f.line, L * 2, g(f.line) * .8); band(.26, .8, (t) => -.34 + .36 * t - .1 * arc(t), (t) => -.3 + .36 * t + .08 * arc(t), f.mark, L * 2, g(f.mark)); band(.34, .66, (t) => -.52 + .3 * t - .05 * arc(t), (t) => -.5 + .3 * t + .05 * arc(t), f.line, L * 2, g(f.line));
  band(0, .36, (t) => -.66 + .16 * t, (t) => -.5 + .02 * Math.sin(t * 9), COAL, L * 2, 0); band(0, .3, (t) => -.62 + .13 * t, (t) => -.545 + .04 * t, SCARLET, L * 3, .07);
  // its crown: a band, a row of silk balls, the great ones in the middle, and two tassels
  for (let i = -4; i <= 4; i++) { const u = i / 4.6, r = H * (.13 - .012 * Math.abs(i)), x = u * W, y = H * Math.sqrt(1 - u * u * .92) + r * .7; turned(s, [x, y - r, out(u, .9)], Array.from({ length: 7 }, (_, k) => [Math.max(.004, Math.sin(k / 6 * Math.PI) * r), (1 - Math.cos(k / 6 * Math.PI)) * r] as const), i % 2 ? ink(BRASS, .05) : ink(SCARLET, .06), 10); }
  for (const e of [-1, 1]) { s.tube([[e * W * .99, H * .1, 0], [e * W * 1.03, -H * .5, .02], [e * W * 1.01, -H * .95, .02]], H * .028, ink(SCARLET, .03), 6); turned(s, [e * W * 1.01, -H * 1.1, .02], [[H * .05, 0], [H * .045, H * .14], [.01, H * .18]], GOLD, 8); }
}
const spin = (deg: number): NonNullable<Solid['rot']> => ({ x: 0, y: Math.sin(deg * RAD / 2), z: 0, w: Math.cos(deg * RAD / 2) });
/** on the stage's own measures: x to the audience's right, z to the audience */ const LOCAL = (x: number, z: number): readonly [number, number] => on(x * -1, z);
/** the great masks beside the stage and over it: x, how high, z, size, face, turn in */
const GREAT: readonly (readonly [x: number, y: number, z: number, h: number, face: number, turn: number])[] = [[0, 6.9, 2.3, 3.5, 0, 0], [-6.4, 3.3, 1.6, 2.5, 1, 16], [6.4, 3.3, 1.6, 2.5, 2, -16], [-3.5, 5.75, 2.5, 1.7, 3, 6], [3.5, 5.75, 2.5, 1.7, 4, -6]];
/** the small ones over the way to the ledge, and over the bridge to the tower: z, face */ const SMALL: readonly (readonly [z: number, face: number])[] = [[-8.8, 3], [-5.6, 1], [-2.2, 0], [13.6, 4], [17.6, 0]];
export function masks(b: Block): void {
  const s = b.walls, { half, deep, high } = STAGE, [cx, cz] = on(0, 0); s.at([cx, Y, cz], FRONT, () => {
    // boards on a red front with brass studs, the steps, and a carpet
    s.box([-half, .02, -deep], [half, high, deep], RED, { skip: 'y' }); s.box([-half - .1, high - .1, -deep - .05], [half + .1, high, deep + .12], BOARDS, { bevel: .02 }); s.box([-half + .5, high, -deep + .6], [half - .5, high + .015, deep - .5], { scan: 'plain', tint: [.3, .02, .018], wet: .1 }); for (let i = 0; i <= 14; i++) s.box([-half + .3 + i * (half * 2 - .6) / 14 - .04, high - .3, deep], [-half + .3 + i * (half * 2 - .6) / 14 + .04, high - .22, deep + .03], GOLD);
    for (let i = 0; i < STEPS.n; i++) { const y = high * (STEPS.n - i) / (STEPS.n + 1), z = deep + STEPS.out * (i + 1) / STEPS.n; s.box([-half, 0, deep], [half, y - .04, z - .02], RED); s.box([-half - .02, y - .04, z - STEPS.out / STEPS.n - .02], [half + .02, y, z], BOARDS, { bevel: .01 }); s.box([-1.1, y, z - STEPS.out / STEPS.n], [1.1, y + .008, z + .004], { scan: 'plain', tint: [.3, .02, .018], wet: .1 }); }
    // eight poles of bamboo, tied with rails, and a roof of red cloth in five hung bays with a gold hem
    for (const x of [-half + .15, half - .15]) for (const z of [-deep + .15, 0, deep - .15]) { s.tube([[x, 0, z], [x + .02, 5.1, z]], .06, BAMBOO, 8); for (const y of [1.9, 3.4]) s.tube([[x - .09, y, z], [x + .09, y + .05, z]], .075, DARK, 6); } for (const z of [-deep + .15, deep - .15]) for (const y of [4.6, 5.02]) s.tube([[-half - .7, y, z], [half + .7, y, z]], .05, BAMBOO, 7); for (const x of [-half + .15, half - .15]) s.tube([[x, 5.05, -deep - .5], [x, 5.05, deep + .5]], .05, BAMBOO, 7);
    const roof = (x: number, z: number): V3 => [x, 5.12 + .5 * (1 - (z / (deep + .5)) ** 2) - .12 * Math.abs(Math.sin((x + half + .5) / (half * 2 + 1) * Math.PI * 5)), z], silk = (g: number): Paint => ({ scan: 'plain', tint: [.62, .025, .014], glow: g }); for (let i = 0; i < 30; i++) for (let j = 0; j < 6; j++) { const x = (k: number): number => -half - .5 + (half * 2 + 1) * k / 30, z = (k: number): number => -deep - .5 + (deep * 2 + 1) * k / 6, a = roof(x(i), z(j)), c = roof(x(i + 1), z(j)), d = roof(x(i + 1), z(j + 1)), e = roof(x(i), z(j + 1)); s.quad(e, d, c, a, silk(.006)); s.quad(a, c, d, e, silk(.022)); }
    for (let i = 0; i < 30; i++) { const x = (k: number): number => -half - .5 + (half * 2 + 1) * k / 30, a = roof(x(i), deep + .5), c = roof(x(i + 1), deep + .5), q = .3 + .14 * Math.abs(Math.sin(i * .5236)); s.quad([a[0], a[1] - q, a[2]], [c[0], c[1] - q, c[2]], c, a, ink(BRASS, .03)); }
    // the cloth behind: a night with a red sun, and three rows of hills
    const y0 = high + .05, y1 = 4.9, zb = -deep + .3, cloth = (x0: number, x1: number, low: (x: number) => number, up: (x: number) => number, c: RGB, z: number, glow: number): void => { for (let i = 0; i < 24; i++) { const x = x0 + (x1 - x0) * i / 24, q = x0 + (x1 - x0) * (i + 1) / 24; s.quad([x, low(x), z], [q, low(q), z], [q, up(q), z], [x, up(x), z], ink(c, glow)); } }, W = half - .3;
    cloth(-W, W, () => y0, () => y1, [.02, .07, .16], zb, .02); s.quad([W, y0, zb - .02], [-W, y0, zb - .02], [-W, y1, zb - .02], [W, y1, zb - .02], ink([.09, .07, .06])); cloth(.6, 3, (x) => 3.4 - Math.sqrt(Math.max(0, 1.44 - (x - 1.8) ** 2)), (x) => 3.4 + Math.sqrt(Math.max(0, 1.44 - (x - 1.8) ** 2)), SCARLET, zb + .01, .09);
    for (const [k, c, g] of [[0, [.05, .2, .27], .035], [1, [.03, .3, .24], .03], [2, [.5, .27, .05], .03]] as const) cloth(-W, W, () => y0, (x) => y0 + 1.7 - k * .5 + .42 * Math.sin(x * (.9 + k * .35) + k * 2.1) + .16 * Math.sin(x * 2.7 + k), c, zb + .02 + k * .01, g);
    for (const [x, y, z, h, face, turn] of GREAT) { s.at([x, y, z], turn, () => mask(s, h, FACES[face]!, face)); if (y < 4) for (const e of [-.5, .5]) s.tube([[x + e, 0, z - .25], [x + e, y + h * .4, z - .12]], .055, BAMBOO, 7); else for (const e of [-.4, .4]) s.tube([[x + e, 5, z - .3], [x + e * .6, y + h * .3, z - .1]], .04, BAMBOO, 6); }
    // the lamps along its front, in brass shells
    for (let i = 0; i < 7; i++) { const x = -3 + i; turned(s, [x, high, deep - .08], [[.11, 0], [.13, .06], [.1, .13], [.02, .15]], GOLD, 10); s.box([x - .06, high + .03, deep - .2], [x + .06, high + .11, deep - .19], ink([1, .7, .36], .3)); }
  });
  const lamp = (x: number, y: number, z: number, colour: RGB, power: number, reach: number): void => { const [u, v] = LOCAL(x, z); s.lamp({ at: [u, Y + y, v], colour: [...colour], power, reach, kind: 'lamp' }); };
  for (const x of [-2.6, 0, 2.6]) lamp(x, high + .5, deep - .5, [1, .62, .3], 60, 6.5); lamp(0, 5.6, 4.6, [1, .4, .22], 130, 11); lamp(-6.2, 3, 3.6, [1, .82, .58], 85, 8.5); lamp(6.2, 3, 3.6, [1, .5, .3], 70, 8.5); lamp(0, 4, -.6, [1, .7, .42], 60, 6);
  for (const [z, face] of SMALL) {
    const x0 = rim(z) + .1, x1 = z > 12 ? inner(z) - .1 : inner(z), x = (x0 + x1) / 2, y = Y + 3.7, a: V3 = [x0, y + 1.15, z], c: V3 = [x1, y + 1.2, z]; s.tube([a, [x, y + 1, z], c], .012, DARK, 4); s.tube([[x0, Y, z], [x0, y + 1.25, z]], .055, BAMBOO, 7); if (z > 12) s.tube([[x1, Y, z], [x1, y + 1.25, z]], .055, BAMBOO, 7);
    // (two back to back, so that both who come and who go are looked at)
    for (const e of [0, 180]) s.at([x, y, z], e, () => s.at([0, 0, .03], 0, () => mask(s, 1.25, FACES[(face + (e ? 2 : 0)) % 5]!, face))); s.lamp({ at: [x, y - 1.1, z], colour: [1, .6, .36], power: 62, reach: 7, kind: 'lamp' });
  }
}
/** What is solid of that: the stage and its steps, on which one walks, and the poles */
export function solids(): Solid[] {
  const { half, deep, high } = STAGE, put = (x: number, z: number, hx: number, hz: number, y0: number, y1: number, tone: Solid['tone']): Solid => { const [u, v] = LOCAL(x, z); return { tone, x: u, y: Y + (y0 + y1) / 2, z: v, hx, hy: (y1 - y0) / 2, hz, rot: spin(FRONT) }; };
  return [put(0, 0, half + .1, deep + .08, 0, high, 'floor'), ...Array.from({ length: STEPS.n }, (_, i) => put(0, deep + STEPS.out * (i + 1) / STEPS.n / 2, half, STEPS.out * (i + 1) / STEPS.n / 2, 0, high * (STEPS.n - i) / (STEPS.n + 1), 'floor')),
    put(0, -deep + .2, half, .1, high, 4.9, 'wall'), ...[-1, 1].flatMap((e) => [put(e * (half - .15), deep - .15, .09, .09, high, 5, 'wall'), put(e * 6.4, 1.35, .7, .12, 0, 4.6, 'wall')])];
}

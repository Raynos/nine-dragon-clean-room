// What the theatre has sent down: a sea on the west house's wall, a palace over the way in, a bamboo grove on three boards, a row of waves and a paper moon with a lamp in it. All of it is painted by hand here,
// in flat colours one over the other, as a stage painter does it: each colour lies two centimetres before the last.
import { lantern } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { ball, dyed, plain, turned, type RGB } from '../../look/things/make';
import type { Block } from '../../look/kit/block';
import { GROVE, MOON, PALACE, STAGE, Y } from './where';

type Line = (x: number) => number;
const WOOD: Paint = { scan: 'wood-dark', tint: [1.7, 1.3, 1], wet: .15, grime: .4 }, BOARD: Paint = { scan: 'wood-planks', tint: [1.4, 1.1, .82], wet: .1, grime: .4 }, ROPE: Paint = { scan: 'wood-dark', tint: [2.2, 1.8, 1.2], wet: .05, grime: .3 }, BARE = dyed([.38, .33, .25]);
const flat = (): number => 0, folds: Line = (x) => .05 * Math.sin(x * 2.3) + .025 * Math.sin(x * 5.1 + 1);
/** one colour between two lines, from x0 to x1, on the cloth's front, `n` centimetres before it */
function area(s: Shape, [x0, x1]: readonly [number, number], lo: Line, hi: Line, c: RGB | Paint, n: number, cloth: Line = folds, step = .4): void {
  const N = Math.max(1, Math.ceil((x1 - x0) / step)), paint = 'scan' in c ? c : dyed(c), at = (x: number, y: number): V3 => [x, y, cloth(x) + n * .02];
  for (let i = 0; i < N; i++) { const a = x0 + (x1 - x0) * i / N, b = x0 + (x1 - x0) * (i + 1) / N; if (hi(a) - lo(a) < .004 && hi(b) - lo(b) < .004) continue; s.quad(at(a, lo(a)), at(b, lo(b)), at(b, Math.max(lo(b) + .006, hi(b))), at(a, Math.max(lo(a) + .006, hi(a))), paint); }
}
const level = (y: number): Line => () => y;
function disc(s: Shape, x: number, y: number, r: number, c: RGB, n: number, cloth: Line = folds, wide = 1): void { const h: Line = (q) => Math.sqrt(Math.max(0, r * r - ((q - x) / wide) ** 2)); area(s, [x - r * wide, x + r * wide], (q) => y - h(q), (q) => y + h(q), c, n, cloth, r * wide / 7); }
/** its bare back, and the battens it hangs between */
function back(s: Shape, w: number, h: number, cloth: Line = folds): void {
  const N = Math.ceil(w / .6); for (let i = 0; i < N; i++) { const a = -w / 2 + w * i / N, b = a + w / N; s.quad([b, 0, cloth(b) - .012], [a, 0, cloth(a) - .012], [a, h, cloth(a) - .012], [b, h, cloth(b) - .012], BARE); }
  for (const y of [.02, h]) s.tube([[-w / 2 - .18, y, 0], [w / 2 + .18, y, 0]], .045, WOOD, 7, true);
}
function sky(s: Shape, w: number, from: number, h: number, bands: readonly RGB[]): void { bands.forEach((c, i) => { const edge = (k: number): Line => (x) => (k <= 0 ? from : k >= bands.length ? h : from + (h - from) * k / bands.length + .07 * Math.sin(x * 1.3 + k * 2)); area(s, [-w / 2, w / 2], edge(i), edge(i + 1), c, 0); }); }

/** the sea: a red sun half behind two rows of hills, and three rows of waves with white combs */
function sea(s: Shape): void {
  const w = 7.5, h = 6.7, all = [-w / 2, w / 2] as const; back(s, w, h); area(s, all, flat, level(2.1), [.05, .2, .27], 0);
  sky(s, w, 2.1, h, [[.95, .6, .25], [.86, .4, .16], [.6, .2, .14], [.3, .13, .2], [.1, .1, .22]]); disc(s, 1.15, 3.35, 1.25, [.86, .1, .05], 1);
  for (const [x, y, r, wide] of [[-2.2, 5.2, .24, 4.2], [-1.4, 5.42, .2, 3.4], [2.4, 4.9, .2, 3.6], [-.4, 4.3, .15, 4]] as const) disc(s, x, y, r, [.93, .74, .5], 2, folds, wide);
  const hill = (base: number, high: number, k: number, p: number): Line => (x) => base + high * Math.abs(Math.sin(x * k + p)) ** 1.6 + .1 * Math.sin(x * 4.1 + p); area(s, all, level(2), hill(2.35, 1.15, .72, 1.9), [.36, .2, .27], 3); area(s, all, level(2), hill(2.15, .72, 1.05, .5), [.13, .16, .23], 4);
  ([[1.95, [.1, .4, .46], 0], [1.25, [.06, .28, .38], 1.1], [.6, [.03, .17, .27], 2.3]] as const).forEach(([y, c, p], i) => { const top: Line = (x) => y + .3 * Math.abs(Math.sin(x * 1.75 + p)) ** .65; area(s, all, flat, top, c, 5 + i * 2, folds, .16); area(s, all, (x) => top(x) - .075, top, [.8, .84, .76], 6 + i * 2, folds, .16); });
}
/** the palace: two green roofs, one over the other, over red columns, with the clouds of a painted heaven at its foot */
function palace(s: Shape): void {
  const w = 7.2, h = 4.9, all = [-w / 2, w / 2] as const; for (const y of [.02, h]) s.tube([[-w / 2 - .18, y, -.09], [w / 2 + .18, y, -.09]], .045, WOOD, 7, true); sky(s, w, 0, h, [[.12, .3, .44], [.08, .2, .38], [.05, .12, .28], [.04, .07, .18]]);
  area(s, [-2.6, 2.6], level(.5), level(1.95), [.5, .07, .04], 1); for (let i = 0; i < 6; i++) { const x = -2.4 + i * .96; if (i < 5) area(s, [x + .2, x + .76], level(.62), level(1.75), i === 2 ? [.95, .72, .3] : [.62, .36, .12], 2); area(s, [x - .09, x + .09], level(.5), level(1.95), [.82, .13, .07], 3); }
  const roof = (y: number, half: number, up: number, k: number): void => { const eave: Line = (x) => y + .42 * Math.abs(x / half) ** 3.2, ridge: Line = (x) => Math.max(eave(x) + .1, y + up - .16 * Math.abs(x / half) ** 1.2 * up * 4); area(s, [-half, half], eave, ridge, [.07, .34, .23], k, folds, .2); area(s, [-half, half], (x) => eave(x) - .07, (x) => eave(x) + .03, [.92, .66, .22], k + 1, folds, .2); };
  roof(1.9, 3.15, .85, 4); area(s, [-1.5, 1.5], level(2.6), level(3.1), [.56, .09, .05], 3); roof(3.05, 2.1, .8, 4); area(s, [-.75, .75], level(3.78), level(3.9), [.92, .66, .22], 6);
  for (const [x, y, r, wide] of [[-2.9, .42, .34, 2], [-1.6, .2, .36, 2], [0, .1, .3, 3], [1.5, .22, .36, 2], [2.8, .4, .36, 1.9]] as const) { disc(s, x, y, r, [.82, .84, .8], 7, folds, wide); disc(s, x - r * .3, y + .05, r * .5, [.62, .7, .7], 8, folds, wide); disc(s, x - r * .3, y + .09, r * .38, [.82, .84, .8], 9, folds, wide); } area(s, all, flat, level(.12), [.82, .84, .8], 7);
}
/** the grove: bamboo on three boards, with their battens and struts behind */
function grove(s: Shape): void {
  const W = 1.9, H = 3.5; for (const k of [-1, 0, 1]) { const t = k * 28 * Math.PI / 180, x = k * (W / 2 + W / 2 * Math.cos(t)), z = k ? W / 2 * Math.abs(Math.sin(t)) : 0; s.at([x, 0, z], -k * 28, () => {
    s.box([-W / 2 + .01, .06, -.03], [W / 2 - .01, H, 0], BOARD, { bevel: .008 }); const none = flat; area(s, [-W / 2 + .02, W / 2 - .02], level(.08), level(H - .02), [.78, .66, .38], .4, none, 2); area(s, [-W / 2 + .02, W / 2 - .02], level(.08), (q) => .5 + .12 * Math.sin(q * 3 + k), [.3, .32, .12], .8, none, .2);
    for (let i = 0; i < 6; i++) { const q = -W / 2 + .2 + i * .3 + .05 * Math.sin(i * 9 + k), wide = .045 + .02 * (i % 3), c: RGB = i % 2 ? [.13, .36, .12] : [.24, .46, .14]; area(s, [q - wide, q + wide], level(.3 + .06 * (i % 3)), level(H - .03), c, 1.2 + (i % 2) * .4, none, 1); for (let n = 1; n < 6; n++) area(s, [q - wide - .012, q + wide + .012], level(.3 + n * .58 + .1 * (i % 3)), level(.335 + n * .58 + .1 * (i % 3)), [.07, .2, .08], 2, none, 1);
      for (let n = 0; n < 5; n++) { const y = 1.5 + .4 * n + .1 * ((i * 3 + n) % 4), side = (i + n) % 2 ? 1 : -1, a = q, b = Math.max(-W / 2 + .03, Math.min(W / 2 - .03, q + side * (.3 + .06 * (n % 3)))), lo = Math.min(a, b), hi = Math.max(a, b); if (hi - lo > .08) { const mid = (lo + hi) / 2, h: Line = (x) => .05 * Math.max(0, 1 - Math.abs((x - mid) / (hi - lo) * 2)), drop: Line = (x) => y - .5 * Math.abs(x - a); area(s, [lo, hi], (x) => drop(x) - h(x), (x) => drop(x) + h(x), n % 2 ? [.1, .3, .1] : [.32, .5, .16], 2.4, none, (hi - lo) / 4); } } }
    for (const e of [-1, 1]) s.box([e * (W / 2 - .06) - .035, 0, -.09], [e * (W / 2 - .06) + .035, H, -.03], WOOD); s.tube([[0, 2.6, -.06], [0, .04, -1.1]], .035, WOOD, 6); s.box([-.3, 0, -1.25], [.3, .16, -.95], { scan: 'concrete-stained', tint: [.8, .75, .7], grime: .6 }, { bevel: .02 });
  }); }
}
/** a row of waves sawn out of boards, taller than a child, with a strut behind each */
function combs(s: Shape, x0: number, x1: number, seed: number): void {
  const top: Line = (x) => .5 + .34 * Math.abs(Math.sin(x * 1.9 + seed)) ** .7, n = flat, all = [x0, x1] as const; area(s, all, level(.02), top, [.06, .3, .4], 0, n, .12); area(s, all, (x) => top(x) - .09, top, [.84, .87, .8], 1, n, .12); area(s, all, (x) => top(x) * .5, (x) => top(x) * .5 + .05, [.3, .58, .62], 1, n, .12);
  const N = Math.ceil((x1 - x0) / .24); for (let i = 0; i < N; i++) { const a = x0 + (x1 - x0) * i / N, b = x0 + (x1 - x0) * (i + 1) / N; s.quad([b, .02, -.025], [a, .02, -.025], [a, top(a), -.025], [b, top(b), -.025], BOARD); s.quad([a, top(a), 0], [b, top(b), 0], [b, top(b), -.025], [a, top(a), -.025], BOARD); }
}
const POTS: readonly (readonly [x: number, z: number, c: RGB])[] = [[94.1, 23.2, [.82, .1, .05]], [94.5, 22.8, [.16, .42, .14]], [93.8, 23.7, [.9, .66, .2]], [93.9, 25.2, [.07, .3, .42]], [81.3, 21.7, [.84, .1, .05]], [81.6, 22.1, [.93, .74, .5]]];

export function scenery(b: Block): void {
  const s = b.walls, { half, deep, high } = STAGE;
  s.at([STAGE.x, Y, STAGE.z], STAGE.turn, () => {
    // the stage: boards on trestles, a red skirt before them, a step in the middle
    for (let i = 0; i < 26; i++) { const x = -half + i * half / 13; s.box([x + .004, high - .05, .16], [x + half / 13 - .004, high + .004 * (i % 3), deep], BOARD, { shift: i * .7 }); } for (const x of [-half, half - .08]) s.box([x, 0, .16], [x + .08, high - .05, deep - .02], WOOD);
    const N = 44; for (let i = 0; i < N; i++) { const x = (k: number): number => -half + 2 * half * k / N, z = (k: number): number => deep - .03 + (k % 2 ? .035 : 0); s.quad([x(i), .02, z(i)], [x(i + 1), .02, z(i + 1)], [x(i + 1), high - .04, z(i + 1)], [x(i), high - .04, z(i)], dyed([.5, .05, .03])); }
    s.box([-.7, 0, deep], [.7, high / 2, deep + .34], BOARD, { bevel: .012 });
    s.at([0, high + .12, .1], 0, () => { sea(s); }); for (const x of [-3.2, 0, 3.2]) s.tube([[x, high + 6.8, .1], [x, high + 7.6, .02]], .014, ROPE, 5);
    s.at([-2.1, high, 1.05], 0, () => { combs(s, -1.7, 1.5, .4); }); s.at([1.7, high, 1.5], 0, () => { combs(s, -1.5, 2, 2); });
    for (const x of [-half + .3, half - .3]) { turned(s, [x, high, deep - .25], [[.09, 0], [.09, .03], [.03, .05], [.03, .16], [.1, .2], [.12, .3], [0, .31]], WOOD, 10); s.lamp({ at: [x * .8, high + .5, deep - .2], colour: [1, .72, .42], power: 16, reach: 7, kind: 'lamp' }); }
  });
  /* (painted on both sides: from the north one comes in under it) */ for (const e of [0, 1]) s.at([PALACE.x, Y + PALACE.low, PALACE.z + (e ? -.1 : .1)], e * 180, () => { palace(s); }); s.tube([[81.3, Y + 9, 7.4], [83.4, Y + 8.3, 8.6], [90.6, Y + 8.3, 8.6], [92.15, Y + 9, 8.4]], .02, ROPE, 5); for (const x of [83.5, 87, 90.5]) s.tube([[x, Y + PALACE.low + 4.9, 8.6], [x, Y + 8.32, 8.6]], .014, ROPE, 5);
  s.at([GROVE.x, Y, GROVE.z], GROVE.turn, () => { grove(s); });
  // the moon: paper on canes, a lamp in it, and the darker patches everybody knows
  const { x, y, z, r, deck } = MOON; ball(s, [x, y, z], r, plain([1, .74, .4], { glow: .13 }), 26); for (let k = 0; k < 5; k++) { const t = k * Math.PI / 5; s.tube(Array.from({ length: 17 }, (_, i): V3 => { const a = i * Math.PI / 8; return [x + Math.cos(t) * Math.cos(a) * (r + .012), y + Math.sin(a) * (r + .012), z + Math.sin(t) * Math.cos(a) * (r + .012)]; }), .011, WOOD, 4); }
  s.tube([[x, y + r, z], [x, deck, z]], .022, ROPE, 6); for (const e of [-1, 1]) s.tube([[x, y + r + .02, z], [x + e * 1.6, deck, z + e * .7]], .012, ROPE, 4); s.lamp({ at: [x, y - r - .25, z], colour: [1, .84, .58], power: 74, reach: 19, kind: 'lamp' });
  // a lantern over each stall and at the lane's corner, on an iron out of the wall
  for (const [lx, lz, wx, wz] of [[92.8, 13.2, 92.8, 11.4], [97.2, 13.2, 97.2, 11.4], [79.2, 33.4, 77.6, 33.4]] as const) { s.tube([[wx, Y + 1.9, wz], [(wx + lx) / 2, Y + 2.9, (wz + lz) / 2], [lx, Y + 3, lz]], .02, { scan: 'metal-flaking', tint: [.5, .45, .42], grime: .5 }, 5); s.at([lx, Y + 2.55, lz], 0, () => { lantern(s, { size: .2, colour: [.9, .4, .12] }); }); s.lamp({ at: [lx, Y + 2.3, lz + .1], colour: [1, .7, .4], power: 20, reach: 7.5, kind: 'lamp' }); }
  for (const [px, pz, c] of POTS) { turned(s, [px, Y + .02, pz], [[.12, 0], [.15, .02], [.16, .27], [.145, .27], [.14, .22]], { scan: 'metal-sheet', tint: [.8, .8, .78], wet: .4, grime: .6 }, 11); turned(s, [px, Y + .02, pz], [[.142, .225], [0, .226]], dyed(c, { wet: .8 }), 11); s.box([px - .16, Y + .021, pz + .16], [px + .05, Y + .023, pz + .3], dyed(c)); }
}

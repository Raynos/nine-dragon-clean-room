// What moves on the lunch line: the tins and steamers on the rope, the wheel with its shaft and pulley, and the water that drips from it. Nothing of it is solid: the rope runs over everybody's head.
import * as THREE from 'three/webgpu';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { BRASS, DARK, IRON, luck, OLD, SUDS } from './made';
import { LINE, WHEEL, Y } from './where';

const TIN: Paint = { scan: 'metal-sheet', tint: [1.25, 1.2, 1.1], wet: .7, grime: .3 }, RED: Paint = { scan: 'metal-sheet', tint: [1.5, .3, .2], wet: .7, grime: .3 }, GREEN: Paint = { scan: 'metal-sheet', tint: [.4, 1.1, .75], wet: .7, grime: .3 }, STRAW: Paint = { scan: 'wood-planks', tint: [1.7, 1.25, .7], wet: .3, grime: .3 }, CLOTH: Paint = { scan: 'plain', tint: [.72, .2, .14], grime: .4 };
/** the tins hang beside the rope, on the houses' side, so that they pass the pulley */ const OUT = -.42, KINDS = 3, STEP = LINE.every * KINDS;
/** how many of a kind hang there at once: each goes on by `STEP` and is then the one before it; the first and the last are inside the sheds */ const MANY = Math.round((LINE.from - LINE.to + 1) / STEP);
/** the hook on the rope, and the wire down to a handle `low` under it */
function hook(s: Shape, low: number): void { s.box([-.05, -.05, -.06], [.05, .06, .06], IRON, { bevel: .01 }); s.tube([[0, 0, 0], [OUT, -.06, 0], [OUT, -low, 0]], .014, IRON, 5); }
/** four round tins one on the other in a frame with a handle, as every worker's lunch comes; its number hangs on a tag */
function stack(s: Shape, paints: readonly Paint[], seed: number): void {
  hook(s, .42); const top = -.62; for (const [i, paint] of paints.entries()) { const y = top - i * .155; s.tube([[OUT, y - .15, 0], [OUT, y - .012, 0]], .15, paint, 14, true); s.tube([[OUT, y - .012, 0], [OUT, y, 0]], .157, BRASS, 14, true); }
  const foot = top - paints.length * .155; for (const e of [-1, 1]) s.tube([[OUT, -.42, 0], [OUT, top + .02, e * .16], [OUT, foot, e * .17], [OUT, foot - .02, 0]], .011, IRON, 4); s.box([OUT - .03, -.56, -.2 - luck(seed) * .02], [OUT + .03, -.48, -.17], BRASS);
}
/** steamers of bamboo under a cloth */
function steamers(s: Shape): void {
  hook(s, .34); for (let i = 0; i < 3; i++) { const y = -.62 - i * .13; s.tube([[OUT, y - .115, 0], [OUT, y, 0]], .23, STRAW, 16, true); s.tube([[OUT, y - .03, 0], [OUT, y - .01, 0]], .237, OLD, 16); } s.tube([[OUT, -.62, 0], [OUT, -.56, 0]], .2, CLOTH, 12, true);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.2832 + .4; s.tube([[OUT, -.34, 0], [OUT + Math.cos(a) * .235, -.62, Math.sin(a) * .235], [OUT + Math.cos(a) * .24, -1, Math.sin(a) * .24]], .009, IRON, 4); }
}
function tins(kind: number): Shape {
  const s = new Shape(); for (let i = 0; i < MANY; i++) s.at([0, 0, -i * STEP], 0, () => { if (kind === 0) stack(s, [RED, TIN, TIN], i); else if (kind === 1) steamers(s); else stack(s, i % 2 ? [GREEN, TIN, GREEN, TIN] : [TIN, GREEN, TIN], i + 9); }); return s;
}
/** the wheel about its axle, which is x: two rims, spokes, and a bucket of planks at each; and on the same shaft the pulley that drives the rope */
function wheel(): Shape {
  const s = new Shape(), { r, half: h } = WHEEL, N = 20, at = (x: number, a: number, q: number): V3 => [x, Math.cos(a) * q, Math.sin(a) * q], ring = (x: number, q: number, thick: number, paint: Paint, n = 40): void => { s.tube(Array.from({ length: n + 1 }, (_, i) => at(x, i / n * Math.PI * 2, q)), thick, paint, 6); };
  for (const x of [-h, h]) { ring(x, r, .07, OLD); ring(x, r - .55, .05, OLD); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; s.tube([at(x, a, .2), at(x, a, r)], .055, OLD, 5); } s.tube([[x - .04, 0, 0], [x + .04, 0, 0]], .34, IRON, 14, true); }
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = a + .16, k = .7 + luck(i) * .5, paint: Paint = { ...OLD, tint: [1.1 * k, .78 * k, .52 * k] }; const p = [at(-h, a, r - .55), at(h, a, r - .55), at(h, b, r + .12), at(-h, b, r + .12)] as const; s.quad(p[0], p[1], p[2], p[3], paint); s.quad(p[1], p[0], p[3], p[2], paint); if (i % 3 === 0) s.box([-.2, Math.cos(b) * r - .05, Math.sin(b) * r - .05], [.2, Math.cos(b) * r + .05, Math.sin(b) * r + .05], SUDS, { bevel: .04 }); }
  const far = LINE.x - WHEEL.x; s.tube([[h + .5, 0, 0], [0, 0, 0], [far + .1, 0, 0]], .09, IRON, 10, true); for (const x of [far - .07, far + .07]) ring(x, .52, .04, BRASS, 22); s.tube([[far - .06, 0, 0], [far + .06, 0, 0]], .47, DARK, 20, true); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; s.tube([at(far + .075, a, .1), at(far + .075, a, .46)], .03, BRASS, 5); } return s;
}
/** drops on their way from the buckets into the basin, in rows so far apart */ const FALL = .8;
function drops(): Shape {
  const s = new Shape(); for (let i = 0; i < 46; i++) { const x = (luck(i) - .5) * WHEEL.half * 1.9, z = -.6 + luck(i + 50) * 2.9, y = .5 + luck(i + 90) * 1.5, q = .012 + luck(i + 130) * .018; s.tube([[x, y, z], [x, y - .1 - q * 5, z]], q, SUDS, 4, true); } return s;
}
export function movers(wind: () => number = () => 0): { shape: Shape; at(s: number, m: THREE.Matrix4): void }[] {
  return [
    // All eight hooks in a draw lie on its local z axis. Keep their centres
    // on the moving cable. The load swings out, away from the brass pulley.
    ...Array.from({ length: KINDS }, (_, k) => ({ shape: tins(k), at: (t: number, m: THREE.Matrix4) => {
      const wave=wind(), angle=-.112*Math.abs(wave)+.037*wave*Math.sin(t*3.1-k*.62);
      m.makeRotationZ(angle).setPosition(LINE.x, Y + LINE.up, LINE.from + .5 - (t * LINE.pace + k * LINE.every) % STEP);
    } })),
    { shape: wheel(), at: (t, m) => { m.makeRotationX(-t / WHEEL.turn * Math.PI * 2).setPosition(WHEEL.x, Y + WHEEL.up, WHEEL.z); } }, { shape: drops(), at: (t, m) => { m.makeTranslation(WHEEL.x, Y - (t * 3.2) % FALL, WHEEL.z); } },
  ];
}

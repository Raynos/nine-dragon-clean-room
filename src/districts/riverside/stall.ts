// A stall of the quay: the kit's table and goods, bamboo poles, and a cloth of our own that hangs deep between them, stained and mended. The kit's cloth is so
// dirty that by lamplight it looked like fur, and stretched flat and clean it looked like a lit sign: this one is broad red and cream, or blue and cream, with the weather in it.
import type { Block } from '../../look/kit/block';
import { WARM } from '../../look/parts/parts';
import type { Paint, V3 } from '../../look/parts/shape';
import { ball } from '../../look/things/make';

type RGB = readonly [number, number, number];
const CLOTHS = { crimson: [[0.29, 0.043, 0.035], [0.6, 0.35, 0.145]], petrol: [[0.03, 0.14, 0.15], [0.58, 0.42, 0.2]] } as const satisfies Record<string, readonly [RGB, RGB]>;
export type Cloth = keyof typeof CLOTHS;
const POLE: Paint = { scan: 'wood-dark', tint: [0.8, 0.68, 0.5], grime: 0.5 }, IRON: Paint = { scan: 'plain', tint: [0.03, 0.03, 0.03] };
/** its back is the origin, and it sells to +z. `ground`: the block's own height */
export function stall(b: Block, o: { seed: number; wide: number; cloth: Cloth; high?: number; reach?: number }): void {
  const s = b.walls, h = o.high ?? 2.86, out = o.reach ?? 2.1, W = o.wide / 2 + 0.2, drop = 0.36, n = Math.round((o.wide + 0.4) / 0.42) | 1, rows = 16, two = CLOTHS[o.cloth], q = o.seed;
  b.draw('stall', [0, 0, 0.06], 0, { seed: o.seed, wide: o.wide });
  // (it hangs from the poles at its corners: deepest in the middle, in folds that run down to the hem)
  const at = (u: number, v: number): V3 => [-W + 2 * W * u, h - drop * v - 0.42 * Math.sin(v * Math.PI) ** 0.8 * (0.3 + 0.7 * Math.sin(u * Math.PI)) - 0.1 * Math.sin(u * Math.PI) - 0.012 * Math.sin(u * 15 + q) * Math.sin(v * Math.PI * 0.6 + 0.3), 0.02 + out * v];
  // (rain has run down it and stood where it hangs lowest; every stripe has faded otherwise)
  const dirt = (u: number, v: number): number => { const run = 0.5 + 0.5 * Math.sin(u * 31 + q + Math.sin(v * 5 + u * 11)), pool = Math.sin(v * Math.PI) ** 2 * Math.sin(u * Math.PI), spot = Math.sin(u * 17 + q * 2.1) * Math.sin(v * 13 + q) > 0.7 ? 0.94 : 1; return (1 - 0.2 * run * (0.4 + 0.6 * v)) * (1 - 0.24 * pool) * (1 - 0.35 * Math.max(0, v - 0.72) / 0.28) * spot; };
  const dye = (i: number, u: number, v: number, under: boolean): Paint => { const c = two[i % 2]!, k = (0.86 + 0.16 * Math.sin(i * 5.3 + q)) * dirt(u, v) * (under ? 0.27 : 1); return { scan: 'plain', tint: [c[0] * k, c[1] * k, c[2] * k], wet: 0.25, grime: 0.6 }; };
  const both = (a: V3, c: V3, d: V3, e: V3, top: Paint, under: Paint): void => { const low = (p: V3): V3 => [p[0], p[1] - 0.012, p[2] - 0.004]; s.quad(a, c, d, e, top); s.quad(low(c), low(a), low(e), low(d), under); };
  for (let i = 0; i < n * 2; i++) { const u0 = i / n / 2, u1 = (i + 1) / n / 2, k = i >> 1, um = (u0 + u1) / 2;
    for (let j = 0; j < rows; j++) { const v0 = j / rows, v1 = (j + 1) / rows, vm = (v0 + v1) / 2; both(at(u0, v1), at(u1, v1), at(u1, v0), at(u0, v0), dye(k, um, vm, false), dye(k, um, vm, true)); }
    // the hem hangs down in one scallop to a stripe, a hand deep between them and a foot in their middle
    const a = at(u0, 1), c = at(u1, 1), seam: V3 = [a[0], a[1] - 0.05, a[2] + 0.008], seam2: V3 = [c[0], c[1] - 0.05, c[2] + 0.008], old = (p: Paint): Paint => ({ ...p, tint: [p.tint![0] * 0.4, p.tint![1] * 0.4, p.tint![2] * 0.4] });
    both(seam, seam2, c, a, old(dye(k, um, 1, false)), old(dye(k, um, 1, true))); for (let m = 0; m < 3; m++) { const mix = (p: V3, w: V3, t: number): V3 => [p[0] + (w[0] - p[0]) * t, p[1] + (w[1] - p[1]) * t, p[2] + (w[2] - p[2]) * t], low = (t: number): V3 => { const p = mix(a, c, t); return [p[0], p[1] - 0.17 - 0.19 * Math.sin(((i % 2 + t) / 2) * Math.PI) ** 0.7, p[2] + 0.03]; }; both(low(m / 3), low((m + 1) / 3), mix(seam, seam2, (m + 1) / 3), mix(seam, seam2, m / 3), dye(k, um, 0.9, false), dye(k, um, 0.9, true)); } }
  // (a patch somebody has sewn on)
  { const u = 0.3 + 0.4 * ((q * 0.37) % 1), p = (du: number, dv: number): V3 => { const [x, y, z] = at(u + du, 0.62 + dv); return [x, y + 0.012, z]; }; s.quad(p(0, 0.16), p(0.1, 0.17), p(0.11, 0), p(0.005, 0), { scan: 'plain', tint: [0.12, 0.1, 0.08], wet: 0.2, grime: 0.8 }); }
  for (const x of [-W, W]) { s.tube([[x, 0, 0.02], [x, h + 0.06, 0.02]], 0.04, POLE, 7); s.tube([[x, 0, out - 0.02], [x, h - drop + 0.04, out - 0.02]], 0.034, POLE, 7); s.tube([[x, h + 0.01, 0.02], [x, h - drop + 0.01, out]], 0.022, POLE, 6); }
  for (const [y, z] of [[h + 0.01, 0.02], [h - drop + 0.01, out]] as const) s.tube([[-W - 0.1, y, z], [W + 0.1, y, z]], 0.026, POLE, 6);
  // A bare bulb on its wire, high under the cloth's front: over the table it hung before the seller's face, and behind the goods it threw their outline on the paving as one hard dark wave
  const hung = 1.74, top = at(0.5 + 0.1 / W, hung / out)[1]; s.tube([[0.2, top, hung], [0.2, 2.05, hung]], 0.007, IRON, 4); s.tube([[0.2, 1.99, hung], [0.2, 2.07, hung]], 0.024, IRON, 7); ball(s, [0.2, 1.94, hung], 0.055, { scan: 'plain', tint: [1, 0.6, 0.24], glow: 1 }, 9, 1.15); s.lamp({ at: [0.2, 1.85, hung + 0.02], colour: WARM, power: 9.5, reach: 5, kind: 'lamp' });
}

// A stall of the quay: the kit's table and goods, bamboo poles, and a cloth of our own. The kit's cloth is so dirty that by lamplight it looked like fur: this one is
// clean stripes, paler where the sun has been on them and darker at the hem.
import type { Block } from '../../look/kit/block';
import { WARM } from '../../look/parts/parts';
import type { Paint, V3 } from '../../look/parts/shape';

type RGB = readonly [number, number, number];
const CLOTHS = { crimson: [[0.36, 0.036, 0.05], [0.66, 0.5, 0.29]], petrol: [[0.018, 0.17, 0.18], [0.7, 0.62, 0.42]] } as const satisfies Record<string, readonly [RGB, RGB]>;
export type Cloth = keyof typeof CLOTHS;
const POLE: Paint = { scan: 'wood-dark', tint: [0.8, 0.68, 0.5], grime: 0.5 }, IRON: Paint = { scan: 'plain', tint: [0.03, 0.03, 0.03] };
/** its back is the origin, and it sells to +z. `ground`: the block's own height */
export function stall(b: Block, o: { seed: number; wide: number; cloth: Cloth; high?: number; reach?: number }): void {
  const s = b.walls, h = o.high ?? 2.7, out = o.reach ?? 1.9, W = o.wide / 2 + 0.15, drop = 0.42, n = Math.round((o.wide + 0.3) / 0.3) | 1, rows = 5, two = CLOTHS[o.cloth];
  b.draw('stall', [0, 0, 0.06], 0, { seed: o.seed, wide: o.wide });
  const at = (u: number, v: number): V3 => [-W + 2 * W * u, h - drop * v - 0.09 * Math.sin(v * Math.PI) * (0.6 + 0.4 * Math.cos(u * 9 + o.seed)), 0.02 + out * v];
  const dye = (i: number, v: number, under: boolean): Paint => { const c = two[i % 2]!, pale = 0.16 * (1 - v), k = (0.92 + 0.08 * Math.sin(i * 5.3 + o.seed)) * (v > 0.95 ? 0.72 : 1) * (under ? 0.8 : 1); return { scan: 'plain', tint: [(c[0] + (0.5 - c[0]) * pale) * k, (c[1] + (0.46 - c[1]) * pale) * k, (c[2] + (0.38 - c[2]) * pale) * k], wet: 0.15 }; };
  for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n;
    for (let j = 0; j < rows; j++) { const v0 = j / rows, v1 = (j + 1) / rows, a = at(u0, v1), c = at(u1, v1), d = at(u1, v0), e = at(u0, v0), low = (p: V3): V3 => [p[0], p[1] - 0.012, p[2]]; s.quad(a, c, d, e, dye(i, v0, false)); s.quad(low(c), low(a), low(e), low(d), dye(i, v0, true)); }
    // the hem hangs down in one scallop to a stripe
    const a = at(u0, 1), c = at(u1, 1), m: V3 = [(a[0] + c[0]) / 2, a[1] - 0.27, a[2] + 0.02], l: V3 = [a[0], a[1] - 0.17, a[2] + 0.01], r: V3 = [c[0], c[1] - 0.17, c[2] + 0.01], back = (p: V3): V3 => [p[0], p[1], p[2] - 0.012];
    s.quad(l, r, c, a, dye(i, 0.7, false)); s.quad(back(r), back(l), back(a), back(c), dye(i, 0.7, true)); s.quad(m, m, r, l, dye(i, 1, false)); s.quad(back(m), back(m), back(l), back(r), dye(i, 1, true)); }
  for (const x of [-W, W]) { s.tube([[x, 0, 0.02], [x, h + 0.06, 0.02]], 0.04, POLE, 7); s.tube([[x, 0, out - 0.02], [x, h - drop - 0.02, out - 0.02]], 0.034, POLE, 7); s.tube([[x, h - 0.03, 0.02], [x, h - drop - 0.03, out]], 0.022, POLE, 6); }
  for (const [y, z] of [[h - 0.03, 0.02], [h - drop - 0.03, out]] as const) s.tube([[-W - 0.1, y, z], [W + 0.1, y, z]], 0.026, POLE, 6);
  // a bulb on its wire over the goods, low enough not to burn out the cloth
  s.tube([[0.2, h - 0.12, 0.7], [0.2, 1.72, 0.75]], 0.006, IRON, 4); s.tube([[0.2, 1.62, 0.75], [0.2, 1.72, 0.75]], 0.035, { scan: 'plain', tint: [1, 0.72, 0.4], glow: 0.7 }, 8, true); s.lamp({ at: [0.2, 1.55, 0.8], colour: WARM, power: 11, reach: 6, kind: 'lamp' });
}

// Cloth round a head, on the two skulls a body can have (lin-body.ts, CAPS): `built`, the one it brings, and `head`, her finished one, which is smaller.
import * as THREE from 'three/webgpu';
import type { RGB, Wardrobe } from '../../hero/garments';
import { MAT, Skin } from '../../hero/geo';
import { cord } from '../../hero/guard';
import { gauss, lerp, ss } from '../../hero/rng';
import { CAPS, capAt } from './lin-body';

export type Fit = keyof typeof CAPS;
const PI = Math.PI, V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z), round = (a: number): number => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));

/** A square of cotton folded to a triangle, laid over the crown and tied at the nape, its point hanging behind below the knot. Brow, temples and ears are free: the edge runs
 *  over the hairline, above the ears and down behind them. `off`: so far it lies outside the cap's shape (m), for the hair under it */
export function kerchief(W: Wardrobe, fit: Fit, col: RGB, edge: RGB, off = 0.005): void {
  const { B, gear: g } = W, M = B.rig.m, k = M.hk, head = B.rig.id.head, F = CAPS[fit], skn = new Skin().one(head), one = (_p: THREE.Vector3, o: Skin): void => { o.one(head); }, nu = 28, nv = 9, m = g.mark(), p = V();
  const at = (y: number, a: number, d: number, o = V()): THREE.Vector3 => { const [x, z] = capAt(fit, y, a, d); return o.set(x * k, M.headY + y * k, z * k); }, rim = (a: number): number => F.rim(round(a)) + 0.004;
  g.grid(nu, nv + 1, (i, j) => {
    // (the folds run back from the brow and gather at the knot)
    const a = (j / nu) * PI * 2, f = round(a), y0 = rim(a), t = Math.max(0, i - 1) / nv, y = i === 0 ? y0 + 0.01 : lerp(y0, F.top, 1 - (1 - t) ** 1.5), pull = ss(1.2, 2.7, f) * (1 - t), fold = Math.sin(f * 11 + y * 26) * (0.25 + 0.75 * pull), hem = i === 1;
    at(y, a, i === 0 ? off - 0.008 : off + 0.0024 * fold, p); const c = hem ? edge : col, d = i === 0 ? 0.35 : 0.93 + 0.09 * fold; return g.vert(p, skn, a * 0.09, y, MAT.cloth, [c[0] * d, c[1] * d, c[2] * d, i === 0 ? 0.4 : 1]);
  });
  g.smooth(m);
  cord(g, Array.from({ length: nu + 1 }, (_, j) => { const a = (j / nu) * PI * 2; return at(rim(a) + 0.001, a, off + 0.0005); }), 0.0026 * k, MAT.cloth, edge, one, 5);
  // the knot, its two ends, and between them the point of the cloth, flat
  const nape = at(F.nape, PI, off + 0.002); cord(g, [V(-0.015 * k, 0.002 * k, 0), V(0, 0.003 * k, -0.007 * k), V(0.015 * k, 0.002 * k, 0)].map((d) => d.add(nape)), 0.0088 * k, MAT.cloth, col, one, 7);
  for (const sx of [-1, 1]) cord(g, [0, 0.35, 0.7, 1].map((u) => V(sx * (0.012 + 0.03 * u) * k, (-0.05 * u + 0.012 * gauss(u, 0.3, 0.25)) * k, -(0.004 + 0.009 * Math.sin(u * 3)) * k).add(nape)), 0.0052 * k, MAT.cloth, col, one, 5);
  for (const side of [0, 1]) { const n = g.mark(); g.grid(4, 4, (i, j) => { const u = i / 4, x = (side ? -1 : 1) * (j / 2 - 1) * 0.034 * (1 - u) ** 0.8; p.set(x, -0.004 - 0.068 * u, -0.002 - 0.006 * Math.sin(u * 2.6) - side * 0.0012 + 0.002 * Math.cos(x * 120)).multiplyScalar(k).add(nape); const c = u > 0.8 ? edge : col, d = side ? 1 : 0.7; return g.vert(p, skn, x, u * 0.07, MAT.cloth, [c[0] * d, c[1] * d, c[2] * d, 1]); }); g.smooth(n); }
}
/** A rag folded to a band, round the head over the brow and above the ears, knotted behind. `off` as above: more for hair that stands */
export function rag(W: Wardrobe, fit: Fit, col: RGB, off = 0.008): void {
  const { B, gear: g } = W, M = B.rig.m, k = M.hk, head = B.rig.id.head, skn = new Skin().one(head), one = (_p: THREE.Vector3, o: Skin): void => { o.one(head); }, nu = 26, p = V(), m = g.mark(), high = fit === 'built' ? 0.09 : 0.078;
  const mid = (a: number): number => high + 0.008 * Math.cos(a) - 0.012 * ss(1.8, 3, round(a)), at = (y: number, a: number, d: number, o = V()): THREE.Vector3 => { const [x, z] = capAt(fit, y, a, d); return o.set(x * k, M.headY + y * k, z * k); };
  const rows = [[-0.02, -0.006, 0.4], [-0.021, 0.001, 0.9], [-0.007, 0.0035, 1], [0, 0.001, 0.72], [0.008, 0.0035, 1], [0.02, 0.001, 0.9], [0.019, -0.006, 0.4]] as const;
  g.grid(nu, rows.length - 1, (i, j) => { const a = (j / nu) * PI * 2, [h, d, c] = rows[i], thin = 1 - 0.45 * ss(2.2, 3.1, round(a)); at(mid(a) + h * thin + 0.0015 * Math.sin(a * 5 + i), a, off + d, p); return g.vert(p, skn, a * 0.09, h, MAT.cloth, [col[0] * c, col[1] * c, col[2] * c, 1]); }); g.smooth(m);
  const knot = at(mid(PI), PI, off + 0.004); cord(g, [V(-0.013 * k), V(0, 0.002 * k, -0.007 * k), V(0.013 * k)].map((d) => d.add(knot)), 0.0092 * k, MAT.cloth, col, one, 7);
  for (const sx of [-1, 1]) cord(g, [0, 0.35, 0.7, 1].map((u) => V(sx * (0.008 + 0.018 * u) * k, -(0.004 + (sx > 0 ? 0.075 : 0.055) * u) * k, -(0.006 + 0.007 * Math.sin(u * 3)) * k).add(knot)), 0.0058 * k, MAT.cloth, col, one, 5);
}

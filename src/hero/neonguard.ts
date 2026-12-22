// What the Neon Visors wear over their clothes, laid on the body like the guards' gear (guard.ts): thin dark lames over the shoulder that
// step down the arm, a breastplate in two pieces that follows the ribs, a forearm guard. Their light stays on the coat's own lines.
import type { Vector3 } from 'three/webgpu';
import { beltY, type RGB, type Wardrobe } from './garments';
import { MAT, type Skin } from './geo';
import { laid, pad, type On } from './guard';
import { ss } from './rng';

const IRON: RGB = [0.06, 0.066, 0.078], EDGE: RGB = [0.3, 0.33, 0.37], PALE: RGB = [0.42, 0.46, 0.48], BRASS: RGB = [0.42, 0.24, 0.07];
export function neonGuard(W: Wardrobe): void {
  const { B, gear: g, out } = W, s = B.s, M = B.rig.m, chief = !!out.fins, white = !!out.hood, { chest, waist, cap } = laid(W), over = out.vest ? 0.023 : 0.009;
  const col = white ? PALE : IRON, edge: RGB = white ? [0.75, 0.78, 0.8] : EDGE, trunk = (p: Vector3, o: Skin): void => { B.torsoSkin(p, o); };
  const dim = (k: number): RGB => [col[0] * k, col[1] * k, col[2] * k];
  for (const side of ['L', 'R'] as const) {
    const sx = side === 'L' ? 1 : -1, stiff = (t: number) => (_p: Vector3, o: Skin): void => { B.limbSkin('arm', side, t, o); };
    // the lames from below upward, each lying over the next; the leader has one more, and longer
    const lames = chief ? [[0.6, 0.06, 0.036, 0], [0.42, 0.07, 0.04, 0.005], [0.17, 0.084, 0.066, 0.011]] : white ? [[0.17, 0.066, 0.054, 0.004]] : [[0.4, 0.058, 0.034, 0], [0.165, 0.071, 0.06, 0.005]];
    lames.forEach(([t, w, h, off], i) => pad(g, cap(side, t, off), { w: w * s, h: h * s, n: 3, thick: 0.008 * s, crown: 0.004 * s, bevel: 0.005 * s, mat: MAT.shell, col: i % 2 ? col : dim(0.75), edge, scuff: 1.1, skin: stiff(Math.max(0.2, t - 0.03)), seg: 20,
      // (drawn to a low point on the outer side, so the step reads as armour and not as a pad)
      cut: (x, y) => [x * (1 + 0.12 * y / (h * s)), y - 0.012 * s * ss(0.6, 0, Math.abs(x) / (w * s)) * ss(0, -1, y / (h * s))] }));
    if (chief) pad(g, cap(side, 0.2, 0.025), { w: 0.014 * s, h: 0.014 * s, n: 2, thick: 0.006 * s, mat: MAT.metal, col: BRASS, skin: stiff(0.2), seg: 10 });
    const fore: On = (x, y, lift, o) => { const t = 1.45 - y / M.fore, r = B.limbRing('arm', side, t, 0.02 * s + lift); return g.ringPoint(r, sx * 1.1 + x / (B.limbRadius('arm', 1.45) + 0.02 * s), 0, o); };
    if (!white) pad(g, fore, { w: 0.034 * s, h: 0.078 * s, n: 4, thick: 0.009 * s, crown: 0.004 * s, mat: MAT.shell, col, edge, scuff: 1.1, skin: stiff(1.5), cut: (x, y) => [x * (1 + 0.2 * y / (0.078 * s)), y] });
  }
  const yb = beltY(B), top = M.shY - 0.012 * s, wide = 0.13 * s * (1 + 0.1 * B.p.build);
  if (!chief) {
    // the breastplate, and two bands under it that let him bend
    const hang = white ? 0.05 : 0.068, y0 = top - hang * s;
    for (let i = white ? 0 : 2; i > 0; i--) pad(g, chest(0, y0 - (hang + 0.004 + 0.034 * (i - 0.5)) * s, over * s, false, 0.4), { w: wide * (0.9 - 0.06 * i), h: 0.021 * s, n: 6, thick: 0.008 * s, crown: 0.002 * s, mat: MAT.shell, col: dim(0.8), edge, skin: trunk, seg: 20 });
    pad(g, chest(0, y0, (over + 0.004) * s, false, 0.5), { w: wide, h: hang * s, n: 5, thick: 0.01 * s, crown: 0.007 * s, bevel: 0.006 * s, mat: MAT.shell, col, edge, scuff: 1.1, skin: trunk, seg: 24, cut: (x, y) => [x * (1 - 0.3 * ss(0.2, 1, y / (hang * s))), y] });
    if (out.visor) pad(g, chest(0.055 * s, y0 + 0.018 * s, (over + 0.0185) * s, false, 0.5), { w: 0.024 * s, h: 0.004 * s, n: 5, thick: 0.002 * s, mat: MAT.glow, col: out.visor.glow, skin: trunk, seg: 8 });
  } else {
    for (const a of [0.62, -0.62]) {
      pad(g, waist(a, yb - 0.035 * s, 0.024 * s), { w: 0.042 * s, h: 0.056 * s, n: 6, thick: 0.028 * s, crown: 0.003 * s, mat: MAT.leather, col: dim(0.8), edge, skin: trunk, seg: 14 });
      pad(g, waist(a, yb - 0.006 * s, 0.05 * s), { w: 0.044 * s, h: 0.025 * s, n: 6, thick: 0.007 * s, mat: MAT.leather, col, edge, skin: trunk, seg: 14 });
    }
    // where the fins are held: a flat bed on each shoulder blade
    for (const sx of [-1, 1]) pad(g, chest(sx * 0.082 * s, top - 0.06 * s, over * s, true, 0.35), { w: 0.056 * s, h: 0.085 * s, n: 5, thick: 0.02 * s, crown: 0.012 * s, bevel: 0.008 * s, mat: MAT.shell, col, edge, scuff: 1.1, skin: trunk, seg: 20, cut: (x, y) => [x * (1 + 0.15 * y / (0.085 * s)), y] });
  }
}

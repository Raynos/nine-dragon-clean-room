// What the Golden Carp's men wear over coat and sash: an old leather belt, a shoulder of three leather lames held by a strap across
// the chest, a brass coin; the runners a soft bag on the back instead. Laid on the body's surface with the guards' pieces
// (guard.ts), so it sits on him and moves with him.
import { Vector3 } from 'three/webgpu';
import { MAT, Skin, type Ring } from './geo';
import { beltY, coatRing, dressRing, overlap, type RGB, type Wardrobe } from './garments';
import { laid, pad } from './guard';
import { basis } from './skeleton';

const OX: RGB = [0.115, 0.032, 0.014], HIDE: RGB = [0.05, 0.022, 0.011], RUBBED: RGB = [0.34, 0.2, 0.1], BRASS: RGB = [0.56, 0.33, 0.1], GOLD: RGB = [0.8, 0.5, 0.14], WINE: RGB = [0.13, 0.012, 0.014], CANVAS: RGB = [0.2, 0.13, 0.066];

export function boys(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, yb = beltY(B), runner = !!W.out.band, k = B.q < 0.45 ? 0.7 : 1, n_ = (n: number): number => Math.max(6, Math.round(n * k)), { chest, waist, cap } = laid(W);
  const trunk = (p: Vector3, o: Skin): void => { B.torsoSkin(p, o); };
  // the belt, slung low over the sash, its studs and its buckle
  { const m = g.mark(), y = yb - 0.034 * s, rows = [[-0.021, 0.02], [-0.021, 0.029], [-0.016, 0.0315], [0.016, 0.0315], [0.021, 0.029], [0.021, 0.02]];
    g.tube(rows.map(([dy, ex]) => ({ ...coatRing(B, y + dy * s, ex * s), s: dy })), n_(18), { mat: MAT.leather, skin: (_r, _i, _a, p, o) => trunk(p, o), col: (r, _i, a, o) => { const k = 0.85 + 0.35 * Math.abs(Math.sin(a * 2 + 1)); for (let n = 0; n < 3; n++) o[n] = HIDE[n] * k * (Math.abs(r.s!) > 0.019 ? 1.9 : 1); } });
    g.smooth(m);
    pad(g, waist(0.04, y, 0.032 * s), { w: 0.03 * s, h: 0.027 * s, n: 5, thick: 0.008 * s, crown: 0.002 * s, mat: MAT.metal, col: BRASS, edge: GOLD, skin: trunk, seg: n_(10) });
    pad(g, waist(0.04, y, 0.039 * s), { w: 0.016 * s, h: 0.013 * s, n: 5, thick: 0.004 * s, mat: MAT.leather, col: HIDE, skin: trunk, seg: n_(8) });
    for (const a of [-1.05, -0.72, -0.4, 0.44, 0.76]) pad(g, waist(a, y, 0.03 * s), { w: 0.0085 * s, h: 0.0085 * s, n: 2, thick: 0.005 * s, mat: MAT.metal, col: BRASS, skin: trunk, seg: n_(6) });
    pad(g, waist(-1.75, y - 0.02 * s, 0.03 * s), { w: 0.036 * s, h: 0.042 * s, n: 4, thick: 0.026 * s, crown: 0.005 * s, mat: MAT.leather, col: OX, edge: RUBBED, skin: trunk, seg: n_(10) });
    pad(g, waist(-1.75, y + 0.004 * s, 0.054 * s), { w: 0.037 * s, h: 0.021 * s, n: 4, thick: 0.006 * s, mat: MAT.leather, col: HIDE, edge: RUBBED, skin: trunk, seg: n_(10) }); }

  /** a strap from over one shoulder (-1 his right) down across the chest and the back to the other side */
  const strap = (from: number, wide: number, col: RGB): void => {
    const pts: Vector3[] = [], n = k < 1 ? 4 : 6, low = yb + 0.055 * s, x0 = from * 0.1 * s, x1 = -from * 0.13 * s; let top = M.shY;
    for (let y = M.shY; y < M.neckY + 0.03 * s; y += 0.002 * s) if (dressRing(W, y).rx > Math.abs(x0) * 1.04) top = y;
    const at = (t: number, back: boolean): Vector3 => { const y = top + (low - top) * t, r = dressRing(W, y), a = overlap(r, 0, 0, x0 + (x1 - x0) * t); return g.ringPoint(r, back ? Math.PI - a : a, (0.009 + 0.006 * Math.sin(Math.PI * t)) * s, new Vector3()); };
    for (let i = n; i >= 0; i--) pts.push(at((i / n) ** 1.35, false)); for (let i = 0; i <= n; i++) pts.push(at((i / n) ** 1.35, true));
    pts.splice(n + 1, 0, pts[n].clone().lerp(pts[n + 1], 0.5).add(new Vector3(0, 0.005 * s, 0)));
    const m = g.mark(), t = new Vector3(); let v = 0;
    g.tube(pts.map((p, i): Ring => {
      t.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); if (i) v += p.distanceTo(pts[i - 1]);
      // (flat on him: it faces away from the middle of the body)
      const out = new Vector3(p.x * 0.35, i > n - 1 && i < n + 4 ? 0.2 * s : 0, p.z + 0.012 * s).normalize();
      return { c: p, q: basis(t, out), rx: wide * s, rz: 0.0055 * s, n: 5, v };
    }), 6, { mat: MAT.leather, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => trunk(p, o), col: (_r, _i, a, o) => { const k = Math.abs(Math.sin(a)) > 0.93 ? 1.9 : 1; for (let i = 0; i < 3; i++) o[i] = col[i] * k; } });
    g.smooth(m);
  };
  if (runner) {
    strap(-1, 0.019, HIDE);
    // the bag: soft, full, its flap down and buckled twice
    const y = M.shY - 0.13 * s;
    pad(g, chest(0, y, 0.012 * s, true, 0.6), { w: 0.128 * s, h: 0.118 * s, n: 4.5, thick: 0.066 * s, crown: 0.022 * s, bevel: 0.024 * s, mat: MAT.wool, col: CANVAS, edge: [0.3, 0.2, 0.11], skin: trunk, cut: (x, v) => [x * (1 - 0.1 * v / (0.118 * s)), v], seg: n_(18) });
    pad(g, chest(0, y + 0.056 * s, 0.078 * s, true, 0.6), { w: 0.116 * s, h: 0.06 * s, n: 5, thick: 0.013 * s, crown: 0.02 * s, bevel: 0.006 * s, mat: MAT.leather, col: OX, edge: RUBBED, skin: trunk, seg: n_(16) });
    for (const x of [-0.055, 0.055]) {
      pad(g, chest(x * s, y - 0.012 * s, 0.092 * s, true, 0.6), { w: 0.009 * s, h: 0.036 * s, n: 5, thick: 0.007 * s, mat: MAT.leather, col: HIDE, edge: RUBBED, skin: trunk, seg: n_(8) });
      pad(g, chest(x * s, y - 0.026 * s, 0.098 * s, true, 0.6), { w: 0.013 * s, h: 0.01 * s, n: 5, thick: 0.004 * s, mat: MAT.metal, col: BRASS, skin: trunk, seg: n_(8) });
    }
    return;
  }
  // a brass coin over his heart; on who wears a strap it is the strap's buckle
  const cx = W.out.cap ? 0.082 * s : 0.012 * s, cy = W.out.cap ? 0.09 * s : 0.115 * s, co = W.out.cap ? 0.006 * s : 0.019 * s;
  pad(g, chest(cx, M.shY - cy, co), { w: 0.031 * s, h: 0.031 * s, n: 2, thick: 0.007 * s, crown: 0.002 * s, mat: MAT.metal, col: GOLD, skin: trunk, seg: n_(14) });
  pad(g, chest(cx, M.shY - cy, co + 0.008 * s), { w: 0.01 * s, h: 0.01 * s, n: 6, thick: 0.002 * s, mat: MAT.leather, col: WINE, skin: trunk, seg: n_(6) });
  if (W.out.cap) return;
  // three lames of thick leather over his right shoulder, the upper over the lower, riveted, and the strap that holds them
  strap(-1, 0.016, HIDE);
  const stiff = (t: number) => (_p: Vector3, o: Skin): void => { B.limbSkin('arm', 'R', t, o); };
  for (const [t0, off, w, h, sit] of [[0.52, 0.0, 0.062, 0.036, 0.45], [0.34, 0.006, 0.07, 0.037, 0.32], [0.13, 0.012, 0.079, 0.049, 0.2]]) {
    pad(g, cap('R', t0, off), { w: w * s, h: h * s, n: 3.6, thick: 0.009 * s, crown: 0.003 * s, bevel: 0.005 * s, mat: MAT.leather, col: OX, edge: RUBBED, scuff: 1.5, skin: stiff(sit), cut: (x, y) => [x * (1 + 0.08 * y / (h * s)), y - 0.012 * s * (1 - (x / (w * s)) ** 2)], seg: n_(14) });
    if (t0 < 0.3) for (const x of [-0.75, 0.75]) pad(g, cap('R', t0 + (0.2 * h * s) / M.upper, off + 0.009), { w: 0.006 * s, h: 0.006 * s, n: 2, thick: 0.005 * s, mat: MAT.metal, col: BRASS, skin: stiff(sit), seg: n_(6), cut: (px, py) => [px + x * w * s, py] });
  }
}

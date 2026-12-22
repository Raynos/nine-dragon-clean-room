// Trousers as people wear them down here: loose, creased behind the knee, and too long, so that they pile up on the shoe. They go over the
// hero kit's own, which are cut close for running on roofs. Cut in the worker (cut.ts), in the colour of the ones under them.
import { Vector3 } from 'three';
import { MAT, type Ring } from '../hero/geo';
import { beltY, coatRing, type Wardrobe } from '../hero/garments';

const bump = (t: number, at: number, wide: number): number => Math.exp(-(((t - at) / wide) ** 2));
/** `under`: they are free from this height down, or from the coat's hem. `seed`: no two people's creases are the same. `full`: how loose, 1 is a hand's width over the shin */
export function looseTrousers(W: Wardrobe, seed: number, full = 1, under?: number): void {
  const { B, gear: g } = W, s = B.s, c = W.out.trousers, n = 26, hem = under ?? W.out.coat.hem * s;
  // (under the coat they lie close, or they come through it as he walks)
  const free = (r: Ring): number => { const k = Math.min(1, Math.max(0, (hem + 0.03 * s - r.c.y) / (0.1 * s))); return k * k * (3 - 2 * k); };
  for (const sd of ['L', 'R'] as const) {
    const m = g.mark(), own = seed * 1.7 + (sd === 'L' ? 0 : 2.3), rings: Ring[] = [];
    for (let i = 0; i <= n; i++) {
      // (along the leg: 0 the hip, 1 the knee, 2 the ankle; closer rings where the cloth piles up)
      const t = 0.1 + 1.78 * (i / n) ** 0.86, out = free(B.limbRing('leg', sd, t)), r = B.limbRing('leg', sd, t, (0.01 + full * out * (0.02 + 0.016 * Math.min(1, Math.max(0, (t - 1) / 0.7))) - (i === n ? 0.02 : 0)) * s);
      rings.push({ ...r, s: t });
    }
    g.tube(rings, 16, {
      mat: MAT.cloth, skin: (r, _i, _a, _p, o) => B.limbSkin('leg', sd, r.s!, o),
      col: (r, i, _a, o) => { const k = (0.96 - 0.14 * bump(r.s!, 1.85, 0.12)) * (i === n ? 0.5 : 1); o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; },
      disp: (r, _i, a) => {
        const t = r.s!, knee = bump(t, 1.02, 0.2) * (0.4 + 0.6 * Math.max(0, -Math.cos(a))), pile = bump(t, 1.72, 0.2), crotch = bump(t, 0.2, 0.16) * Math.max(0, Math.cos(a));
        // long folds that hang, pulls behind the knee and from the crotch, rolls over the shoe; and a crease in front
        return s * full * free(r) * (0.007 * Math.sin(a * 3 + own + t * 2.2) * Math.min(1, t) + 0.011 * knee * Math.sin(t * 34 + 1.6 * Math.sin(a + own)) + 0.008 * crotch * Math.sin(t * 40 - a * 2) + 0.013 * pile * Math.sin(t * 37 + 1.9 * Math.sin(a * 1.5 + own)));
      },
    });
    g.smooth(m);
  }
}

/** What lies under the coat is drawn in, from vertex `from` on: trousers bend with the back and the skirt hangs from the hips, so as he moves they
 * would come through. Nobody sees them there */
export function drawIn(W: Wardrobe, from: number): void {
  const { B, gear: g } = W, s = B.s, hem = W.out.coat.hem * s, high = B.rig.m.hipY + 0.2 * s;
  for (let v = from; v < g.verts; v++) {
    const y = g.pos[v * 3 + 1], k = Math.min(1, Math.max(0, (y - hem - 0.05 * s) / (0.09 * s)));
    if (!k || y > high) continue;
    const mid = B.torso(Math.max(y, B.crotchY)).cz, by = 1 - 0.24 * k * k * (3 - 2 * k);
    g.pos[v * 3] *= by; g.pos[v * 3 + 2] = mid + (g.pos[v * 3 + 2] - mid) * by;
  }
}
/** With no sash there is a gap between the shirt's two halves: a hand's width of the same cloth over the seam, a little fuller below */
export function overSeam(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, yb = beltY(B), c = W.out.coat.col, rings: Ring[] = [], n = 7, m = g.mark();
  for (let i = 0; i <= n; i++) { const t = 1 - i / n, y = yb + (0.055 - 0.15 * t) * s; rings.push({ ...coatRing(B, y, (0.003 + 0.013 * Math.sin(Math.PI * Math.min(1, t * 1.25) * 0.5) + (i === 0 ? -0.004 : 0)) * s), v: y }); }
  g.tube(rings, 26, {
    mat: MAT.cloth, skin: (_r, _i, _a, p, o) => B.torsoSkin(p, o), col: (_r, _i, _a, o) => { o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; },
    disp: (r, i, a) => 0.004 * s * Math.sin(a * 7 + 1.7 * Math.sin(a * 2)) * Math.sin((Math.PI * i) / n) + 0.002 * s * Math.sin(a * 3 + r.v! * 40),
  });
  g.smooth(m);
}

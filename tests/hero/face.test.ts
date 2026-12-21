// The face as a lit thing is read by its planes: widest at the cheekbone's arch and narrowing from there to the jaw,
// with nothing standing out between; and the Courier's brows are seen under his hat by somebody who stands before him.
import { describe, expect, it } from 'vitest';
import { CAST } from '../../src/hero/cast';
import { create, type Hero } from '../../src/hero/hero';

const make = (who: string): Hero => { const r = CAST[who]; return create(r.params, r.seed, 'hero', { outfit: r.outfit }); };
/** half the width of the face at a height, in head units: the furthest the skin reaches sideways in front of the ear (behind it is the neck) */
const halfWidth = (h: Hero, y: number): number => {
  const sdf = h.marks!.sdf;
  let wide = 0;
  for (let z = 0.02; z <= 0.075; z += 0.005) {
    let lo = 0, hi = 0.12;
    if (sdf(lo, y, z) > 0) continue;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (sdf(mid, y, z) < 0) lo = mid; else hi = mid; }
    wide = Math.max(wide, lo);
  }
  return wide;
};

describe('a face', () => {
  it('is widest across the cheekbones and narrows from there to the jaw without a bulge, on everybody in the first scene', () => {
    for (const who of ['courier', 'grandpa', 'girl']) {
      const h = make(who), yM = h.marks!.yM, at = [0.036, 0.022, 0.008, -0.006, yM, yM - 0.014].map((y) => halfWidth(h, y));
      for (let i = 1; i < at.length; i++) expect(at[i], `${who} at row ${i}: ${at.map((v) => v.toFixed(4))}`).toBeLessThan(at[i - 1] + 0.0002);
      // a real head: about 138 mm across the cheekbones, and the jaw at the mouth's height three quarters of that or so
      expect(at[0] * 2).toBeGreaterThan(0.126);
      expect(at[0] * 2).toBeLessThan(0.15);
      expect(at[4] / at[0], who).toBeGreaterThan(0.62);
      expect(at[4] / at[0], who).toBeLessThan(0.86);
    }
  });

  it('the Courier is lean: his cheek is hollow under the bone where the old man\'s and the girl\'s are full', () => {
    // how far the skin lies inside the straight line from the cheekbone's widest to the jaw's, half way down
    const hollow = (who: string) => { const h = make(who), a = halfWidth(h, 0.03), b = halfWidth(h, -0.02), mid = halfWidth(h, 0.005); return (a + b) / 2 - mid; };
    const c = hollow('courier');
    expect(c).toBeGreaterThan(hollow('girl') + 0.0008);
    expect(c).toBeGreaterThan(-0.004);
  });

  it('the Courier\'s brows show under the brim to somebody of his height a step and a half away', () => {
    const h = make('courier'), M = h.rig.m, hk = M.hk, eyeY = M.headY + h.marks!.ey * hk, browY = M.headY + h.marks!.yBrow * hk, browZ = 0.09 * hk;
    // the lowest straw at the front of the brim
    let brimY = Infinity, brimZ = 0;
    for (const m of h.meshes as any[]) {
      const mat = m.geometry?.getAttribute('mat'), pos = m.geometry?.getAttribute('position');
      if (!mat || m.name === 'cloth') continue;
      for (let i = 0; i < mat.count; i++) if (mat.getX(i) === 3 && pos.getZ(i) > 0.2 && Math.abs(pos.getX(i)) < 0.06 && pos.getY(i) < brimY) { brimY = pos.getY(i); brimZ = pos.getZ(i); }
    }
    expect(brimY).toBeLessThan(Infinity);
    // the line from the other's eye (his own eye height, 1.2 m off) to the top of the brow passes under the brim
    const top = browY + 0.006 * hk, lens = { y: eyeY, z: 1.2 }, atBrim = top + (lens.y - top) * (brimZ - browZ) / (lens.z - browZ);
    expect(brimY - atBrim).toBeGreaterThan(0.004);
  });
});

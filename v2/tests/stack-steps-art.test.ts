import { expect, it } from 'vitest';
import { cobbler } from '../src/cityscape/cobbler';
import { Geo } from '../src/look/geo';

for (const phone of [true, false]) {
  const tier = phone ? 'phone' : 'desktop';
  it('looks back through Fei’s workshop to the trolley on ' + tier, () => {
    const g = new Geo();
    cobbler(g, phone);
    // Standing just north of the bench facing away, the desktop eye is
    // (-85.38, 1.99, 90.90), phone (-86, 2.30, 91.72). The old backboard
    // spanned both sight lines with all four corners outside this region.
    const min = [-86.28, 1.44, 88.42], max = [-85.17, 2.36, 91.85];
    for (let i = 0; i < g.idx.length; i += 3) {
      const a = 3 * g.idx[i], b = 3 * g.idx[i + 1], c = 3 * g.idx[i + 2];
      const clear = min.some((lo, k) =>
        Math.max(g.pos[a+k], g.pos[b+k], g.pos[c+k]) < lo ||
        Math.min(g.pos[a+k], g.pos[b+k], g.pos[c+k]) > max[k]);
      if (!clear) throw new Error('Workshop blocks reverse view at ' + g.pos.slice(a, a + 3));
    }
    // The working surface should still meet the real top of the
    // existing bench. No display stock out in Fei's aisle.
    let front = Infinity, surface = -Infinity;
    for (let i = 0; i < g.pos.length; i += 3) {
      const x = g.pos[i], y = g.pos[i + 1], z = g.pos[i + 2];
      front = Math.min(front, z);
      if (x > -88.29 && x < -83.59 && z < 87.14) surface = Math.max(surface, y);
    }
    expect(front).toBeGreaterThanOrEqual(87.13 - .04); // brass pulls
    expect(surface).toBeCloseTo(.961, 2);
    expect(g.triangleCount).toBeLessThan(phone ? 10000 : 18000);
  });
}

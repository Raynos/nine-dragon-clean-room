import { expect, it } from 'vitest';
import { cityRoster } from '../../src/crowd/wardrobe';
import { MAT } from '../../src/hero/geo';
import { tailor } from '../../src/town/tailor';

it('lets scalp colour show between the roots while the dense hair keeps its own pigment', () => {
  for (const o of cityRoster().filter(a => ['porter 0', 'shop 1', 'bun 4'].includes(a.key))) {
    const samples = (skin: number) => {
      const { geo: g, marks } = tailor({ ...o, params: { ...o.params, skin }, figure: undefined }, { street: true }).head;
      const roots: number[] = [], mass: number[] = [];
      for (let v = 0; v < g.mat.length; v++) {
        if (g.mat[v] !== MAT.hair || g.uv1[2 * v] !== -1 || g.pos[3 * v + 2] < marks.origin!.z) continue;
        const y = g.uv1[2 * v + 1];
        if (y < .001) roots.push(g.col[4 * v]);
        if (y > .035) mass.push(g.col[4 * v]);
      }
      expect(roots.length).toBeGreaterThan(10);
      const mean = (a: number[]) => a.reduce((sum, v) => sum + v, 0) / a.length;
      return { root: mean(roots), body: mean(mass) };
    };
    const light = samples(.12), dark = samples(.85);
    expect(light.root - dark.root, o.key).toBeGreaterThan(.025);
    expect(light.body).toBeCloseTo(dark.body, 3);
  }
});

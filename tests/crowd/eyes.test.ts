import { expect, it } from 'vitest';
import { make, MOST, wanted } from '../../src/crowd/cut';
import { cityRoster } from '../../src/crowd/wardrobe';
import { MAT } from '../../src/hero/geo';
import { tailor } from '../../src/town/tailor';

it('keeps upper lashes on the turning lids and a moving brow even on a single-draw resident', async () => {
  const { body: b } = await make({ ...wanted(8), figure: undefined });
  const seen = new Set(b.idx), left = new Set<number>(), right = new Set<number>();
  let responds = 0;
  for (const v of seen) {
    if (Math.floor(b.mat[v]) !== MAT.hair) continue;
    const strand = b.uv1[v * 2];
    if (strand >= 1 && strand < 13) (b.pos[v * 3] > 0 ? left : right).add(v);
    if (strand >= 13 && strand < 64 && (Math.round(b.mat[v] * 1048576) & 0xf00)) responds++;
  }
  expect(left.size).toBeGreaterThan(7);
  expect(right.size).toBeGreaterThan(7);
  expect(responds).toBeGreaterThan(12);
  expect(b.idx.length / 3).toBeLessThanOrEqual(MOST.near);
});

it('starts locks of hair in narrow tufts around the forehead', () => {
  const cast = cityRoster();
  for (const resident of [wanted(0), wanted(2), wanted(8), ...cast.filter(o => ['porter 0', 'granny 2', 'porter 8'].includes(o.key))]) {
    const { head: { geo: g, marks: { origin, hk } } } = tailor({ ...resident, figure: undefined }, { street: true });
    const widths: number[] = [];
    for (let v = 0; v + 1 < g.mat.length; v++) {
      if (g.mat[v] !== MAT.hair || g.uv1[v * 2] < 64 || g.uv1[v * 2 + 1] !== 0 || g.uv1[v * 2 + 3] !== 0) continue;
      if (g.pos[v * 3 + 2] < origin!.z + .03 * hk!) continue;
      widths.push(Math.abs(g.uv[v * 2 + 2] - g.uv[v * 2]) / hk!);
    }
    expect(widths.length).toBeGreaterThan(4);
    expect(Math.max(...widths)).toBeLessThan(.0025);
    const roots = g.mat.flatMap((mat, i) => mat === MAT.hair && g.uv1[i * 2] >= 64 && g.uv1[i * 2 + 1] === 0 ? [g.col[4 * i + 3]] : []);
    expect(Math.max(...roots)).toBeLessThan(.12);
  }
});

it('only spends the extra eyelid and hair triangles on heads destined for the street mesh cut', () => {
  const who = { ...wanted(8), figure: undefined };
  const plain = tailor(who).head.geo, street = tailor(who, { street: true }).head.geo;
  expect((street.idx.length - plain.idx.length) / 3).toBeGreaterThan(55);
});

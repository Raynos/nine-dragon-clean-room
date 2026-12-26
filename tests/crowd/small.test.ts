// A crowd's body as a phone keeps it: smaller lists, and the same body.
import { expect, it } from 'vitest';
import { small } from '../../src/crowd/body';

const body = (n: number) => {
  const nrm = new Float32Array(n * 3), weights = new Float32Array(n * 4), bones = new Uint16Array(n * 4), mat = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const a = v * 1.7, b = v * 0.31; nrm.set([Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], v * 3);
    const w = [1 + Math.sin(v), 1 + Math.cos(v * 2), (v % 3) * 0.4, (v % 5) * 0.1], all = w.reduce((x, y) => x + y, 0); weights.set(w.map((x) => x / all), v * 4); bones.set([v % 60, (v * 7) % 60, 3, 0], v * 4);
  }
  return { nrm, weights, bones, mat, idx: Uint32Array.from([0, 1, n - 1]), far: new Uint32Array(3), small: new Uint32Array(3) };
};
it('looks the same way, hangs on the same bones, and its weights still come to one', () => {
  const b = body(900), { normal, aWeights, aBones, tris } = small(b);
  for (let v = 0; v < 900; v++) {
    let all = 0; for (let k = 0; k < 4; k++) { all += (aWeights.array as Uint8Array)[v * 4 + k]!; expect(Math.abs(aWeights.getComponent(v, k) - b.weights[v * 4 + k]!)).toBeLessThan(0.0085); expect(aBones.getComponent(v, k)).toBe(b.bones[v * 4 + k]); }
    expect(all).toBe(255); for (let k = 0; k < 3; k++) expect(Math.abs(normal.getComponent(v, k) - b.nrm[v * 3 + k]!)).toBeLessThan(0.005);
  }
  expect(tris(b.idx).array).toEqual(Uint16Array.from([0, 1, 899]));
});
it('keeps long numbers for the triangles of a body with more points than two bytes count', () => { const b = body(65536 + 4), { tris } = small(b); expect(tris(b.idx).array).toBe(b.idx); expect(tris(b.idx).getX(2)).toBe(65539); });

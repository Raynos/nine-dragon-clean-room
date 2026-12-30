import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { make } from '../../src/crowd/cut';
import { SMILE } from '../../src/crowd/feeling';
import { cityRoster } from '../../src/crowd/wardrobe';
import { MAT } from '../../src/hero/geo';

it.each(['skewer 5', 'porter 8', 'granny 2'])('carries both corners of %s back and rolls the cheek forward without folding the smile', async key => {
  const resident = cityRoster().find(o => o.key === key)!;
  const { body: { pos, idx, mat } } = await make({ ...resident, figure: undefined });
  const base = new Map<number, Vector3>(), wide = new Map<number, Vector3>();
  let left = 0, right = 0, raised = 0;
  for (const i of new Set(idx)) {
    if (Math.floor(mat[i]) !== MAT.face) continue;
    const word = (mat[i] - MAT.face) * 1048576;
    const corner = (word & 15) / 2250, cheek = ((word >> 4) & 15) / 4750;
    const p = new Vector3().fromArray(pos, 3 * i);
    const d = new Vector3(...SMILE.corner).multiplyScalar(corner).addScaledVector(new Vector3(...SMILE.cheek), cheek);
    d.x *= Math.sign(p.x);
    base.set(i, p);
    wide.set(i, p.clone().addScaledVector(d, .82)); // the laugh in Feeling.at
    if (d.y > .007 && d.z < -.004) {
      if (d.x > 0) left = Math.max(left, d.length());
      else right = Math.max(right, d.length());
    }
    if (d.z > .0018) raised = Math.max(raised, d.y);
  }
  expect(Math.min(left, right)).toBeGreaterThan(.012);
  expect(Math.max(left, right)).toBeLessThan(.0175);
  expect(raised).toBeGreaterThan(.0035);
  const a = new Vector3(), b = new Vector3(), n = new Vector3();
  function area(p: Map<number, Vector3>, v: number, w: number, u: number): Vector3 {
    return a.subVectors(p.get(w)!, p.get(v)!).cross(b.subVectors(p.get(u)!, p.get(v)!));
  }
  let reversed = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const v = idx[i], w = idx[i + 1], u = idx[i + 2];
    if (!(base.has(v) && base.has(w) && base.has(u))) continue;
    n.copy(area(base, v, w, u));
    if (n.lengthSq() > 1e-12 && n.dot(area(wide, v, w, u)) < 0) reversed++;
  }
  expect(reversed).toBe(0);
});

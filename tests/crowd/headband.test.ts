import { Ray, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { make, MOST } from '../../src/crowd/cut';
import { cityRoster } from '../../src/crowd/wardrobe';
import { MAT } from '../../src/hero/geo';
import { resolveParams } from '../../src/hero/params';
import { buildRig } from '../../src/hero/skeleton';

it.each(['bun 4', 'skewer 5'])('wraps the forehead of %s without piercing the skin over the brows', async key => {
  const o = cityRoster().find(w => w.key === key)!;
  expect(o.outfit.band).toBeTruthy();
  const { body: b } = await make({ ...o, figure: undefined });
  const { headY, hk } = buildRig(resolveParams(o.params, o.seed), o.outfit.boots.sole, false).m;
  const pt = (v: number) => new Vector3().fromArray(b.pos, 3 * v).sub(new Vector3(0, headY, 0)).multiplyScalar(1000 / hk);
  const face: Vector3[][] = [], band: Vector3[][] = [], hair: Vector3[][] = [];
  const crown = new Set<number>();
  for (let t = 0; t < b.idx.length; t += 3) {
    const v = b.idx[t], kind = Math.floor(b.mat[v]);
    if (kind !== MAT.cloth && kind !== MAT.face && kind !== MAT.hair) continue;
    const one = pt(v);
    if (kind === MAT.hair && one.y > 128 && b.uv1[v * 2] >= 64) crown.add(v);
    if (one.y < 38 || one.z < -12) continue;
    (kind === MAT.cloth ? band : kind === MAT.hair ? hair : face).push([one, pt(b.idx[t + 1]), pt(b.idx[t + 2])]);
  }
  const hit = new Vector3(), ray = new Ray(new Vector3(), new Vector3(0, 0, -1));
  const front = (triangles: Vector3[][]) => {
    let z = 0;
    for (const [a, b, c] of triangles) if (ray.intersectTriangle(a, b, c, false, hit)) z = Math.max(z, hit.z);
    return z;
  };
  const gap: number[] = [];
  for (let y = 70; y < 109; y += 2) for (let x = -44; x <= 44; x += 2) {
    ray.origin.set(x, y, 200);
    const fabric = front(band), skin = front(face);
    if (fabric > 0 && skin > 0) {
      gap.push(fabric - skin);
      expect(front(hair)).toBeLessThan(fabric);
    }
  }
  // Linen holds the sides down. The top of the head is uncovered.
  expect(crown.size).toBeGreaterThan(80);
  expect(gap.length).toBeGreaterThan(500);
  expect(Math.min(...gap)).toBeGreaterThan(.5);
  expect(Math.max(...gap)).toBeLessThan(17);
  expect(b.idx.length / 3).toBeLessThanOrEqual(MOST.near);
});

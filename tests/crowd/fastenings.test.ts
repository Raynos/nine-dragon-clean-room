import { expect, it } from 'vitest';
import { Ray, Vector3 } from 'three/webgpu';
import { make, MOST } from '../../src/crowd/cut';
import { nightRoster } from '../../src/crowd/wardrobe';
import { MAT } from '../../src/hero/geo';

it.each(['granny 2', 'shop 12'])('seats the clasps and turns of silk on the folded coat of %s', async key => {
  const resident = nightRoster(24).find(o => o.key === key)!;
  const { body: b } = await make(resident);
  const pt = (v: number) => new Vector3().fromArray(b.pos, 3 * v);
  const face: Vector3[][] = [], hardware = new Set<number>(), thread = new Set<number>();
  let collar = 0;
  for (let v = 0; v < b.head[0]; v++) {
    if (b.mat[v] === MAT.cloth && b.uv1[v * 2 + 1] > 50) collar = Math.max(collar, b.pos[v * 3 + 1]);
  }
  for (let t = 0; t < b.idx.length; t += 3) {
    const v = b.idx[t];
    if (b.mat[v] === MAT.cloth) face.push([pt(v), pt(b.idx[t + 1]), pt(b.idx[t + 2])]);
    if (b.mat[v] !== MAT.metal && b.mat[v] !== MAT.silk) continue;
    const p = pt(v);
    if (Math.abs(p.x) < .08 && p.y > collar - .31 && p.y < collar && p.z > .05) {
      for (let j = 0; j < 3; j++) (b.mat[v] === MAT.silk ? thread : hardware).add(b.idx[t + j]);
    }
  }
  const clearance = (v: number) => {
    const p = pt(v), ray = new Ray(new Vector3(p.x, p.y, 1), new Vector3(0, 0, -1)), hit = new Vector3();
    let front = 0;
    for (const [a, b, c] of face) if (ray.intersectTriangle(a, b, c, false, hit)) front = Math.max(front, hit.z);
    return p.z - front;
  };
  const gap = Array.from(hardware, clearance), turns = Array.from(thread, clearance);
  expect(gap.length).toBeGreaterThan(20);
  expect(Math.min(...gap)).toBeGreaterThan(-.003);
  expect(Math.max(...gap)).toBeLessThan(.019);
  expect(gap.filter(g => g > .0025).length).toBeGreaterThan(gap.length / 2);
  expect(turns.length).toBeGreaterThan(80);
  expect(Math.min(...turns)).toBeGreaterThan(-.003);
  expect(Math.max(...turns)).toBeLessThan(.009);
  expect(turns.filter(g => g > .0008).length).toBeGreaterThan(turns.length * .75);
  expect(b.idx.length / 3).toBeLessThanOrEqual(MOST.near);
});

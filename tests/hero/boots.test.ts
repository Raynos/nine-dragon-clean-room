import { expect, it } from 'vitest';
import type { Mesh } from 'three/webgpu';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { MAT } from '../../src/hero/geo';

it.each(['hero', 'heroPhone'] as const)('the %s pair carries the actual wet tread from heel to toe in the skinned boots', tier => {
  const wearer = create(HIM.params, HIM.seed, tier);
  const sole = (wearer.meshes.find(m => m.name === 'gear') as Mesh).geometry;
  const mat = sole.getAttribute('mat'), print = sole.getAttribute('uv1');
  const edges: number[] = [], length: number[] = [];
  for (let i = 0; i < mat.count; i++) {
    if (mat.getX(i) !== MAT.sole || print.getY(i) < 3) continue;
    const u = (print.getX(i) - 1) / .75;
    const v = print.getY(i) - 4;
    edges.push(u); length.push(v);
    expect(Math.abs(u)).toBeLessThan(1.11);
    expect(Math.abs(v)).toBeLessThan(1);
  }
  expect(wearer.triangles).toBeLessThanOrEqual(tier === 'hero' ? 60000 : 25000);
  expect(edges.length).toBeGreaterThan(160);
  expect(Math.min(...edges)).toBeLessThan(-.94);
  expect(Math.max(...edges)).toBeGreaterThan(.94);
  expect(Math.min(...length)).toBeLessThan(-.86);
  expect(Math.max(...length)).toBeGreaterThan(.9);
});

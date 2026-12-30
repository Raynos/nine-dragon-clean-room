import type { Mesh } from 'three/webgpu';
import { expect, it } from 'vitest';
import { SERGEANT } from '../../src/foes/clips/crew';
import { create } from '../../src/hero/hero';
import { MAT } from '../../src/hero/geo';

it.each(['npc', 'npcPhone'] as const)('keeps the bound peak clear of the eyes and the crown higher at the front on %s', tier => {
  const { params, seed, outfit } = SERGEANT;
  const body = create(params, seed, tier, { outfit });
  const { hk, headY } = body.rig.m, head = body.rig.id.head;
  const g = (body.meshes.find(m => m.name === 'gear') as Mesh).geometry;
  const mat = g.getAttribute('mat'), skin = g.getAttribute('skinIndex');
  const p = g.getAttribute('position'), normal = g.getAttribute('normal');
  let front = 0, back = 0, brass = 0, top = 0, below = 0;
  for (let i = 0; i < mat.count; i++) {
    const y = (p.getY(i) - headY) / hk, z = p.getZ(i) / hk;
    if (skin.getX(i) !== head || y < .06) continue;
    if (mat.getX(i) === MAT.cloth) {
      if (z > .08) front = Math.max(front, y);
      if (z < -.08) back = Math.max(back, y);
    }
    if (mat.getX(i) === MAT.metal && z > .105) brass++;
    if (mat.getX(i) === MAT.leather && z > .13) {
      expect(y).toBeGreaterThan(.074);
      if (normal.getY(i) > .5) top++;
      if (normal.getY(i) < -.5) below++;
    }
  }
  expect(front).toBeGreaterThan(back + .011);
  expect(back).toBeGreaterThan(.155);
  expect(brass).toBeGreaterThan(50);
  expect(top).toBeGreaterThan(3);
  expect(below).toBeGreaterThan(1);
});

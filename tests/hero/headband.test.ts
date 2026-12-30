import { type BufferGeometry, type Mesh, Ray, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { nightRoster } from '../../src/crowd/wardrobe';
import { create } from '../../src/hero/hero';

// Compare the cloth and the head where the same ray from inside the skull meets each.
function radius(ray: Ray, mesh: BufferGeometry) {
  const p = mesh.getAttribute('position'), idx = mesh.index!;
  const a = new Vector3(), b = a.clone(), c = a.clone(), hit = a.clone();
  let far = 0;
  for (let i = 0; i < idx.count; i += 3) {
    a.fromBufferAttribute(p, idx.getX(i));
    b.fromBufferAttribute(p, idx.getX(i + 1));
    c.fromBufferAttribute(p, idx.getX(i + 2));
    if (ray.intersectTriangle(a, b, c, false, hit)) far = Math.max(far, hit.distanceTo(ray.origin));
  }
  expect(far).toBeGreaterThan(.05);
  return far;
}

it.each(['npc', 'npcPhone'] as const)('wraps both cooks’ linen tight over the brow and temples on %s', tier => {
  const cooks = nightRoster(24).filter(o => o.outfit.band && o.outfit.apron);
  expect(cooks).toHaveLength(2);
  for (const { params, seed, outfit } of cooks) {
    const actor = create(params, seed, tier, { outfit });
    const { hk, headY } = actor.rig.m;
    const gear = (actor.meshes.find(m => m.name === 'gear') as Mesh).geometry;
    for (const y of [.079, .086, .091, .102, .106]) for (const angle of [-.94, -.82, -.53, -.27, .01, .27, .53, .82, .94]) {
      const ray = new Ray(new Vector3(0, headY + y * hk, -.006 * hk), new Vector3(Math.sin(angle), 0, Math.cos(angle)));
      const gap = (radius(ray, gear) - radius(ray, actor.head!.geometry)) / hk;
      expect(gap, `${seed} at ${y} m, ${angle} radians`).toBeGreaterThan(0);
      expect(gap, `${seed} at ${y} m, ${angle} radians`).toBeLessThan(.01);
    }
  }
});

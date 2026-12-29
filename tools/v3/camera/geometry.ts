// The camera can hit a painted shutter or fabric which has no body in the game.
// Build a separate query world from the district's actual drawing, preserving its
// local origin. It never participates in play or stands in for walking collision.
import RAPIER from '@dimforge/rapier3d-compat';
import type { Vec } from '../../../src/core/hook';
import { Physics } from '../../../src/core/physics';
import type { Drawn } from '../../../src/zone/city/shapes';

export async function sightLines({ look, at = { x: 0, y: 0, z: 0 } }: Drawn) {
  const phys = await Physics.create();
  const names = new Map<number, string>();
  let triangles = 0;
  try {
    const layers = ['awnings', 'sails', 'cloth', 'goods', 'green', 'near', 'rock', 'wet'] as const;
    for (const [name, shape] of [...Object.entries(look.shapes), ...layers.map(k => [k, look[k]] as const)]) {
      if (!shape?.triangles) continue;
      const mesh = shape.build();
      const position = mesh.getAttribute('position').array, indices = mesh.index!.array;
      const collider = phys.world.createCollider(RAPIER.ColliderDesc.trimesh(
        new Float32Array(position), new Uint32Array(indices),
      ).setTranslation(at.x, at.y, at.z));
      names.set(collider.handle, name);
      triangles += indices.length / 3;
      mesh.dispose();
    }
    phys.refreshQueries();
    const hit = (eye: Vec, to: Vec, margin = 0) => {
      const x = to.x - eye.x, y = to.y - eye.y, z = to.z - eye.z, d = Math.hypot(x, y, z);
      if (d <= margin) return null;
      const h = phys.cast(eye.x, eye.y, eye.z, x / d, y / d, z / d, d - margin);
      if (!h) return null;
      const u = h.t / d;
      return { name: names.get(h.collider.handle), distance: h.t, x: eye.x + u * x, y: eye.y + u * y, z: eye.z + u * z };
    };
    return { hit, triangles, touches: (eye: Vec, radius: number) => phys.holds(radius, eye), free: () => phys.world.free() };
  } catch (e) {
    phys.world.free();
    throw e;
  }
}

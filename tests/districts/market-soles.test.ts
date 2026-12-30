import { expect, it } from 'vitest';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { Block } from '../../src/look/kit/block';
import { stairHouse } from '../../src/night/stair-house';

// Survey of the eight real flights in city 878defec. Each has 18 risers,
// 17 stone treads and an east landing starting at world x=17.68. Check
// the triangles in the player's view, independently of the foot solver.
it.each([false, true])('the stair skin meets each footfall, lower well open %s', open => {
  const b = new Block();
  stairHouse(b, open);
  const mesh = new Mesh(b.walls.build(), new MeshBasicMaterial());
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, .59);
  function check(x: number, y: number, z: number) {
    ray.ray.origin.set(x + 3.5, y + .3, z - 89);
    const stone = ray.intersectObject(mesh, false)[0];
    expect(stone?.point.y, `floor at ${[x, 226 + y, z]}`).toBeCloseTo(y, 1);
  }
  for (let k = 0; k < 8; k++) {
    const z = k % 2 ? 90.57 : 87.43;
    for (let i = 0; i < 17; i++) {
      const rise = (k % 2 ? 17 - i : i + 1) / 6;
      check(13.72 + i * .24, k * 3 + rise, z);
    }
    check(17.8, k * 3 + (k % 2 ? 0 : 3), z);
  }
  mesh.geometry.dispose();
  mesh.material.dispose();
});

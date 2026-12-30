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

it('wears through the paint on the walking lines while leaving the edge readable by the handrails', () => {
  const b = new Block();
  stairHouse(b);
  const g = b.walls.build(), points = g.getAttribute('position'), surface = g.getAttribute('aSurf'), tint = g.getAttribute('aTint');
  const tracks: number[] = [], sides: number[] = [];
  const y = 24 - 1 / 6;
  for (let i = 0; i < points.count; i++) {
    if (Math.abs(points.getX(i) - 17.34) > .06 || points.getY(i) < y + .001 || points.getY(i) > y + .009) continue;
    const distance = Math.abs(points.getZ(i) - 1.575);
    if (distance > 1.37) continue;
    if (distance > 1.3) sides.push(tint.getX(i));
    if (distance > .3 && distance < .9) {
      expect(surface.getX(i)).toBeLessThan(1); // real surface scan
      tracks.push(tint.getX(i));
    }
  }
  expect(sides.length).toBeGreaterThanOrEqual(2);
  expect(tracks.length).toBeGreaterThanOrEqual(2);
  expect(Math.min(...tracks)).toBeLessThan(.88 * Math.max(...sides));
  g.dispose();
});

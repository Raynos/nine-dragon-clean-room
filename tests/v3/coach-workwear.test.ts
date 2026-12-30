import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { bucketIn, HO, lidOn, strawIn } from '../../src/foes/clips/crew';
import { hardHat } from '../../src/foes/clips/inspection';
import { helmetMark } from '../../src/foes/clips/helmet-mark';
import { create } from '../../src/hero/hero';

it('forms Ho’s pail and helmet in the mesh and shares one close material while keeping the rim separate', () => {
  const ho = create(HO.params, HO.seed, 'npc', { outfit: HO.outfit }), pail = bucketIn(ho), hat = lidOn(ho);
  const wall = pail.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardNodeMaterial>;
  const shell = hat.children[0] as typeof wall;
  expect(shell.material).toBe(wall.material);
  expect(wall.material.normalNode).toBeTruthy();
  expect(wall.material.roughnessNode).toBeTruthy();
  expect(wall.material.metalnessNode).toBeTruthy();
  expect(pail.children.find(c => (c as THREE.Mesh).geometry.type === 'TorusGeometry')?.position.y).toBeCloseTo(-.175 * ho.body.s);
  const shape = new THREE.Box3().setFromBufferAttribute(wall.geometry.getAttribute('position') as THREE.BufferAttribute);
  expect(shape.getSize(new THREE.Vector3()).y / ho.body.s).toBeCloseTo(.25, 2);
  const visor = new THREE.Box3().setFromBufferAttribute(shell.geometry.getAttribute('position') as THREE.BufferAttribute);
  expect(visor.max.z + visor.min.z).toBeGreaterThan(.012 * ho.rig.m.hk);
  let triangles = 0, draws = 0;
  for (const o of [hat, pail]) o.traverse(child => {
    const g = (child as THREE.Mesh).geometry;
    if (!g) return;
    draws++; triangles += (g.index?.count ?? g.attributes.position.count) / 3;
    expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
    expect(g.attributes.normal.array.every(Number.isFinite)).toBe(true);
  });
  expect(draws).toBeLessThanOrEqual(6);
  expect(triangles).toBeLessThan(11000);
});

it('fits the band inside the tilted shell without hiding the later reveal', () => {
  const ho = create(HO.params, HO.seed, 'npc', { outfit: HO.outfit }), hat = lidOn(ho);
  const ring = hat.getObjectByName('suspension') as THREE.Mesh;
  const k = ho.rig.m.hk, p = ring.geometry.getAttribute('position');
  expect(ring.visible).toBe(true);
  const sockets = (hat.children[0] as THREE.Mesh).geometry;
  const wall = sockets.attributes.position, triangles = sockets.index!.array;
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let lugs = 0;
  const v = new THREE.Vector3(), edge = (x: number, z: number) => Math.hypot(x / .93, z / 1.1);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).divideScalar(k);
    expect(edge(v.x, v.z)).toBeLessThan(.135);
    if (edge(v.x, v.z) > .128) {
      lugs++;
      // Each outer end seats in one of the six raised sockets. A
      // protruding corner left a black dash on the outside of the hat.
      ray.origin.set(0, v.y * k, 0);
      ray.direction.set(v.x, 0, v.z).normalize();
      let gap = Infinity;
      for (let j = 0; j < triangles.length; j += 3) {
        a.fromBufferAttribute(wall, triangles[j]); b.fromBufferAttribute(wall, triangles[j + 1]); c.fromBufferAttribute(wall, triangles[j + 2]);
        if (ray.intersectTriangle(a, b, c, false, hit)) gap = Math.min(gap, ray.origin.distanceTo(hit) / k - Math.hypot(v.x, v.z));
      }
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeLessThan(.005);
    }
    const y = v.applyQuaternion(hat.quaternion).y + hat.parent!.position.y / k;
    if (v.z > .05) expect(y).toBeGreaterThan(.052 + .018);
  }
  expect(lugs).toBeGreaterThanOrEqual(6 * 4);
  const straw = strawIn(ho, hat);
  expect(ring.visible).toBe(false);
  expect(straw.parent).toBe(hat);
});

it('keeps Ho’s handwritten label above the brim, off the crown ribs and out of the pail texture', () => {
  const paint = new Uint8ClampedArray(512 * 256 * 4), normal = paint.slice();
  helmetMark(paint, normal);
  expect(paint.subarray(0, 512 * 128 * 4).some(Boolean)).toBe(false);
  const colour = (x: number, y: number) => paint[4 * ((128 + y) * 512 + x)]!;
  expect(colour(247, 43)).toBeGreaterThan(130);
  expect(colour(253, 43)).toBeLessThan(35);
  const { position, uv } = hardHat(1).geometry.attributes;
  let patch = 0;
  for (let i = 0; i < uv.count; i++) {
    const row = uv.getY(i) * 256 - 128;
    if (Math.abs(uv.getX(i) * 512 - 259) >= 18 || Math.abs(row - 43) >= 10) continue;
    expect(position.getZ(i)).toBeGreaterThan(.108);
    expect(position.getY(i)).toBeGreaterThan(.012);
    expect(position.getY(i)).toBeLessThan(.059);
    patch++;
  }
  expect(patch).toBeGreaterThan(10);
});

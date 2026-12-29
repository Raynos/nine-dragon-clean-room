import * as THREE from 'three/webgpu';
import { test, expect } from 'vitest';
import { Near } from '../../src/things/near';
import { Things } from '../../src/zone/city/painters/things';

const bytes = (g: THREE.BufferGeometry) => Object.values(g.attributes)
  .reduce((sum, a) => sum + a.array.byteLength, g.index!.array.byteLength);
const plain = () => new THREE.MeshBasicMaterial();

test('a phone warms all three near materials before reaching a stall with only an empty triangle per mesh', () => {
  const scene = new THREE.Scene();
  const things = new Things({ scene, phone: true }, {
    cloth: plain(), solid: plain(), nearCloth: plain(), nearSolid: plain(), papers: plain(),
  });
  try {
    let total = 0;
    for (const name of ['stalls right beside him', 'tin and poles right beside him', 'papers on the walls']) {
      const m = scene.getObjectByName(name) as Near;
      expect(m.visible).toBe(true);
      expect(m.geometry.drawRange.count).toBe(3);
      expect(m.triangles).toBe(0);
      total += bytes(m.geometry);
    }
    expect(total).toBeLessThan(1024);
  } finally { things.end(); }
  expect(scene.children).toHaveLength(0);
});

test('growing near geometry keeps live colours, transforms, holes and the full number of stalls', () => {
  const box = new THREE.BoxGeometry(), size = { vertices: 24000, indices: 36000, warm: true };
  box.setAttribute('col', new THREE.BufferAttribute(new Uint8Array(24 * 4), 4, true));
  const near = new Near(plain(), size, box, (g, start, count) => {
    (g.attributes.col as THREE.BufferAttribute).array.fill(215, start * 4, (start + count) * 4);
  });
  const at = new THREE.Matrix4(), retired = new Set<THREE.BufferGeometry>();
  const put = (n: number) => {
    const old = near.geometry;
    let disposed = false;
    const onDispose = () => { disposed = true; };
    old.addEventListener('dispose', onDispose);
    const ok = near.puts(n, box, at.makeTranslation(n, 25, -61), []);
    old.removeEventListener('dispose', onDispose);
    if (old !== near.geometry) {
      expect(disposed).toBe(true); retired.add(old);
      expect(near.geometry.attributes.col!.normalized).toBe(true);
    } else expect(disposed).toBe(false);
    return ok;
  };
  const warm = bytes(near.geometry);
  for (let i = 0; i < 1000; i++) {
    expect(put(i)).toBe(true);
    if (i === 0) {
      expect(bytes(near.geometry)).toBeGreaterThan(warm);
      expect(near.geometry.attributes.position!.count).toBeLessThan(size.vertices);
    }
    if (i === 5) near.drops(1);
    expect(near.geometry.drawRange.count).toBeLessThanOrEqual(near.geometry.index!.count);
  }
  expect(near.has(1)).toBe(false);
  expect(retired.size).toBeGreaterThan(1); expect(retired.size).toBeLessThan(9);
  expect(put(1000)).toBe(true); expect(put(1001)).toBe(false);
  const pos = near.geometry.attributes.position!, col = near.geometry.attributes.col!;
  expect(pos.count).toBe(size.vertices); expect(near.geometry.drawRange.count).toBe(size.indices);
  expect([pos.getX(0), pos.getY(0), pos.getZ(0)]).toEqual([.5, 25.5, -60.5]);
  expect(col.array[0]).toBe(215); expect(col.array.at(-1)).toBe(215);
  expect(near.triangles).toBe(12000);
  for (let n = 0; n <= 1000; n++) near.drops(n);
  expect(near.geometry.drawRange.count).toBe(3);
  expect(near.triangles).toBe(0);
  box.dispose(); near.material.dispose(); near.geometry.dispose();
});

import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { falseBeard } from '../../src/faces/false-beard';
import { paperCap } from '../../src/faces/paper-cap';

it('hangs from under the nose to the chest in one piece, with gauze along its upper edge', () => {
  const beard = falseBeard(), { position, color } = beard.geometry.attributes, box = new THREE.Box3().setFromBufferAttribute(position as THREE.BufferAttribute);
  expect(beard.geometry.index!.count / 3).toBeLessThan(5000);
  expect(box.min.y).toBeLessThan(-0.3); expect(box.max.y).toBeLessThan(0.01); expect(box.max.x).toBeCloseTo(-box.min.x, 2);
  // the band is darker and warmer than the hair, and lies on top of it
  let band = 0; for (let i = 0; i < color.count; i++) if (color.getX(i) > color.getZ(i) * 1.3) { band++; expect(position.getY(i)).toBeGreaterThan(-0.063); } expect(band).toBeGreaterThan(200);
  for (const v of position.array) expect(Number.isFinite(v)).toBe(true);
});

it('folds a paper cap that covers the crown and leaves brow and ears free', () => {
  const box = new THREE.Box3().setFromBufferAttribute(paperCap().geometry.attributes.position as THREE.BufferAttribute);
  expect(box.max.y).toBeGreaterThan(0.11); expect(box.min.y).toBeGreaterThan(0.03); expect(box.max.x).toBeLessThan(0.1);
});

// Many meshes as one draw: what is in is there, whole or in part, and what has gone leaves nothing behind.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { Pool } from '../../src/fronts/pool';

const quad = (x: number, n = 1): THREE.BufferGeometry => { const g = new THREE.BufferGeometry(), p: number[] = [], i: number[] = []; for (let k = 0; k < n; k++) { p.push(x, k, 0, x + 1, k, 0, x + 1, k + 1, 0, x, k + 1, 0); i.push(...[0, 1, 2, 0, 2, 3].map((q) => q + k * 4)); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); return g; };
const seen = (p: Pool): number[] => { const g = p.mesh.geometry, i = g.index, at = g.attributes['position'], out: number[] = []; if (!i || !at) return out; for (let k = 0; k < Math.min(i.count, g.drawRange.count); k += 3) { const [a, b, c] = [i.getX(k), i.getX(k + 1), i.getX(k + 2)]; if (a !== b && b !== c) out.push(Math.min(at.getX(a), at.getX(b), at.getX(c))); } return out.sort((x, y) => x - y); };

test('pieces come and go, and a hundred walks leave it as it was', () => {
  const p = new Pool(new THREE.MeshBasicMaterial(), 'test', 64, 32), a = p.add(quad(1))!, b = p.add(quad(2, 2))!; expect(seen(p)).toEqual([1, 1, 2, 2, 2, 2]); p.shows(b, 0, 6, false); expect(seen(p)).toEqual([1, 1, 2, 2]); p.shows(b, 0, 6, true); p.remove(a); expect(seen(p)).toEqual([2, 2, 2, 2]);
  for (let k = 0; k < 100; k++) { const l = [p.add(quad(3, 1 + k % 3))!, p.add(quad(4, 2))!, p.add(quad(5, 1 + k % 2))!]; for (const q of k % 2 ? l : l.reverse()) p.remove(q); } expect(seen(p)).toEqual([2, 2, 2, 2]); p.remove(b); expect(p.mesh.visible).toBe(false); expect(p.triangles).toBe(0); expect(p.add(quad(6, 16))).not.toBeNull();
});
test('sends only what has changed, and says no when it is full', () => {
  const p = new Pool(new THREE.MeshBasicMaterial(), 'test', 12, 6), a = p.add(quad(1))!, pos = p.mesh.geometry.attributes['position'] as THREE.BufferAttribute; pos.clearUpdateRanges(); p.add(quad(2)); expect(pos.updateRanges).toEqual([{ start: 12, count: 12 }]);
  p.add(quad(3)); const was = console.warn; console.warn = () => undefined; expect(p.add(quad(4))).toBeNull(); console.warn = was; expect(seen(p)).toEqual([1, 1, 2, 2, 3, 3]); p.remove(a); expect(p.add(quad(4))).not.toBeNull(); expect(seen(p)).toEqual([2, 2, 3, 3, 4, 4]);
});

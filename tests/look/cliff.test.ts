import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { Rock, cliff, standsOut, type Cliff } from '../../src/look/green/cliff';
import { Green } from '../../src/look/green/green';

const faces: Cliff[] = [{ seed: 3, wide: 18, high: 16, near: 1 }, { seed: 4, wide: 22, high: 20, near: 1 }, { seed: 5, wide: 30, high: 42, near: 0 }, { seed: 6, wide: 12, high: 30, near: 1, cut: true }];
const of = (o: Cliff, g: Green | null = null): Rock => { const rock = new Rock(); cliff(rock, g, o); return rock; };
/** how many rays from the front go through the face, of 1,200 */
const holes = (g: THREE.BufferGeometry, o: Cliff): number => { const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(); let n = 0; for (let j = 0; j < 100; j++) for (let i = 0; i < 12; i++) { ray.set(new THREE.Vector3((((i * 7 + j) % 12 + .5) / 12 - .5) * o.wide * .94, .2 + (o.high - 1.4) * j / 100, 12), new THREE.Vector3(0, 0, -1)); if (!ray.intersectObject(mesh).length) n++; } return n; };

describe('the gorge’s rock', () => {
  it('has no hole, also where its sheet begins again', () => {
    for (const o of faces) expect(holes(of(o).build(), o), `${o.high} m`).toBe(0);
    // (one row of triangles gone, as when the row before a new beginning was left out)
    const o = faces[1]!, g = of(o).build(), i = Array.from(g.index!.array), cols = Math.round(o.wide / .4); i.splice(cols * 6 * 46, cols * 6); g.setIndex(i); expect(holes(g, o)).toBeGreaterThan(5);
  });
  it('stands out unevenly, but never past its place', () => { for (const o of faces) { const b = of(o).build().boundingBox!, z = standsOut(o), all = Array.from({ length: 400 }, (_, k) => z((k % 20 / 19 - .5) * o.wide, Math.floor(k / 20) / 19 * o.high)); expect(b.max.z).toBeLessThan(3.6); expect(b.min.z).toBeGreaterThan(-1.3); expect(Math.max(...all) - Math.min(...all), `${o.high} m`).toBeGreaterThan(1.2); expect(b.max.y).toBeLessThan(o.high + .6); } });
  it('shows its front outwards', () => { for (const o of faces) { const g = of(o).build(), p = g.getAttribute('position'), n = g.getAttribute('normal'), i = g.index!; let wrong = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3(); for (let t = 0; t < i.count; t += 3) { a.fromBufferAttribute(p, i.getX(t)); b.fromBufferAttribute(p, i.getX(t + 1)); c.fromBufferAttribute(p, i.getX(t + 2)); q.fromBufferAttribute(n, i.getX(t)); if (b.sub(a).cross(c.sub(a)).dot(q) < -1e-6) wrong++; } expect(wrong / (i.count / 3), `${o.high} m`).toBeLessThan(.02); } });
  it('costs little: 5,700 triangles for 20 x 20 m close by, 500 far away, leaves apart', () => { const near = of({ seed: 1, wide: 20, high: 20, near: 1 }).triangles, far = of({ seed: 1, wide: 20, high: 20, near: 0 }).triangles; expect(near).toBeLessThan(5700); expect(far).toBeLessThan(500); expect(near).toBeGreaterThan(4000); });
  it('has leaves over its top, but not where it is cut', () => { const a = new Green(), b = new Green(); of(faces[1]!, a); of(faces[3]!, b); expect(a.triangles).toBeGreaterThan(1000); expect(a.triangles).toBeLessThan(12000); expect(b.triangles).toBe(0); });
});

import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { M } from '../../src/metrics';
import { HookCable } from '../../src/move/hook-cable';

const wrist = new THREE.Vector3(10, 250, -4), lamp = new THREE.Vector3(10, 250, -20);
/** Read the actual uploaded rings. A line could follow the travel curve perfectly and still draw from his chest. */
function point(line: HookCable, where: number): THREE.Vector3 {
  const { mesh } = line, a = mesh.geometry.getAttribute('position'), v = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < 8; i++) v.add(p.fromBufferAttribute(a, Math.floor((a.count / 8 - 1) * where) * 8 + i));
  mesh.updateMatrixWorld();
  return v.multiplyScalar(1 / 8).applyMatrix4(mesh.matrixWorld);
}

it('flies from the moving launcher and is already fast to a moving lamp when the haul begins', () => {
  const line = new HookCable(), a = lamp.clone(), hand = wrist.clone();
  line.update(hand, { a, t: M.grappleWindup / 2 });
  expect(line.mesh.visible).toBe(true);
  expect(point(line, 0).distanceTo(hand)).toBeLessThan(.001);
  expect(point(line, 1).z).toBeCloseTo(-12, 2);
  expect(point(line, 1).y).toBeGreaterThan(hand.y);
  expect(point(line, .5).y).toBeLessThan(hand.y);
  const positions = line.mesh.geometry.getAttribute('position');
  for (const t of [M.grappleWindup, .17, .29, .38]) {
    hand.x -= .15; hand.z -= 2; a.z -= .3;
    line.update(hand, { a, t });
    expect(point(line, 0).distanceTo(hand)).toBeLessThan(.001);
    expect(point(line, 1).distanceTo(a)).toBeLessThan(.001);
    expect(point(line, .5).distanceTo(hand.clone().lerp(a, .5))).toBeLessThan(.25);
    expect(line.mesh.geometry.getAttribute('position')).toBe(positions);
  }
  line.update(hand, null);
  expect(line.mesh.visible).toBe(false);
});

it('rings briefly under load, remains lit in vertical throws and coils away inside the wrist distance', () => {
  const line = new HookCable(), a = lamp.clone();
  line.update(wrist, { a, t: M.grappleWindup });
  const first = point(line, .5);
  line.update(wrist, { a, t: .56 });
  expect(point(line, .5).distanceTo(first)).toBeGreaterThan(.04);
  expect(point(line, .5).distanceTo(wrist.clone().lerp(a, .5))).toBeLessThan(.03);
  a.copy(wrist).setY(260);
  line.update(wrist, { a, t: .28 });
  const g = line.mesh.geometry, normal = g.getAttribute('normal'), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    expect(new THREE.Vector3().fromBufferAttribute(normal, i).length()).toBeCloseTo(1, 3);
    expect(new THREE.Vector3().fromBufferAttribute(p, i).length()).toBeLessThan(10.02);
  }
  const firstEdge = new THREE.Vector3().fromBufferAttribute(p, g.index!.getX(0));
  const n = new THREE.Vector3().fromBufferAttribute(p, g.index!.getX(1)).sub(firstEdge).cross(new THREE.Vector3().fromBufferAttribute(p, g.index!.getX(2)).sub(firstEdge));
  expect(n.dot(new THREE.Vector3().fromBufferAttribute(normal, g.index!.getX(0)))).toBeGreaterThan(0);
  line.update(wrist, { a: wrist, t: .32 });
  expect(line.mesh.visible).toBe(false);
});

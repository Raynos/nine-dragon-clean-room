// Use the same binary and placements as the scene. A cheaper silhouette
// at the lip must never cost the full size dragon over the work tables.
import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as THREE from 'three/webgpu';
import { afterAll, expect, test, vi } from 'vitest';
import { THINGS } from '../../src/districts/kite-makers/hall';
import { catalogueLots } from '../../src/districts/kite-makers/look';
import { Y } from '../../src/districts/kite-makers/plan';
import { Props } from '../../src/look/catalogue/catalogue';
import type { Forms } from '../../src/look/catalogue/forms';
import { KITE_ROOFS } from '../../src/look/catalogue/kite-roofs';
import { Green } from '../../src/look/green/green';

vi.mock('../../src/look/noise', () => ({ bakeNoise: () => new THREE.Texture() }));
await MeshoptDecoder.ready;
const bin = new URL('../../src/look/catalogue/kite-roofs.bin', import.meta.url);
const props = new Props(KITE_ROOFS, new Uint8Array(readFileSync(bin)), new THREE.Texture());
const one = new Green();
for (const [name, x, z, turn, up = 0] of THINGS)
  one.at([x, Y + .012 + up, z], turn, () => props.put(one, name));
const original = props.mesh(one), [court, hall] = catalogueLots(props);
const meshes = [original, court, hall];
afterAll(() => {
  for (const mesh of meshes) mesh.geometry.dispose();
  props.material().dispose();
  props.picture.dispose();
});

test('both sides keep all their catalogue attributes, both forms and their shadows', () => {
  const whole = original.geometry, parts = [hall.geometry, court.geometry];
  for (const mesh of [hall, court]) {
    expect(mesh.material).toBe(original.material);
    expect(mesh.castShadow && mesh.receiveShadow).toBe(true);
    expect(mesh.geometry.boundingBox).toBeTruthy();
    expect(mesh.geometry.drawRange.count).toBe(mesh.geometry.userData.forms.full);
  }
  for (const [key, attr] of Object.entries(whole.attributes)) {
    let p = 0;
    for (const g of parts) {
      const a = g.getAttribute(key).array;
      expect(a.every((x, i) => attr.array[p + i] === x), key).toBe(true);
      p += a.length;
    }
    expect(p).toBe(attr.array.length);
  }
  let next = 0;
  for (const level of ['full', 'light'] as const) {
    let base = 0;
    for (const g of parts) {
      const forms = g.userData.forms as Forms;
      const start = level === 'full' ? 0 : forms.full;
      const indices = g.index!.array.subarray(start, start + forms[level]);
      expect(indices.every((x, i) => whole.index!.array[next + i] === base + x), level).toBe(true);
      base += g.getAttribute('position').count;
      next += indices.length;
    }
  }
  expect(next).toBe(whole.index!.count);
});

test('a turn past the edge sheds only the hall, including from beneath the deck', () => {
  // 1440 × 900 live approaches in sail-court.mjs, rounded to centimetres.
  const camera = new THREE.PerspectiveCamera(52, 1.6, .1, 1600);
  function see(x: number, y: number, z: number, yaw: number, pitch = -.1) {
    camera.position.set(x, y, z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    const planes = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    return meshes.map(m => planes.intersectsObject(m) ? m.geometry.userData.forms.full / 3 : 0);
  }
  const both = [84025, 8735, 75290], flying = [84025, 8735, 0];
  expect(see(197.62, 397.10, -231.10, 6.28)).toEqual(flying); // arrival
  expect(see(205.61, 396.97, -245.54, 7.78)).toEqual(flying); // west
  expect(see(182.16, 396.97, -244.49, 11.08)).toEqual(flying); // east
  expect(see(191.66, 396.97, -248.96, 9.43)).toEqual(both); // back to the hall
  expect(see(199.74, 396.97, -249.43, 8.61)).toEqual(both); // diagonally across
  expect(see(173.87, 389.98, -245.02, 4.71, .39)).toEqual(flying); // gliding in
});

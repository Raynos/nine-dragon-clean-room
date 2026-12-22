// The people on the company's lift: each a body within the budget of everybody who is no guard, and thirty-eight passengers for the crowd.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { create } from '../../src/hero/hero';
import { beard, birdcage, CAMERA_MAN, filmCamera, GAO, GAO_OPEN, PASSENGERS, SLATE_MAN, slate, WOMAN_IN_GREEN, type Rider } from '../../src/hero/lift';

const tris = (o: THREE.Object3D): number => { let n = 0; o.traverse((m) => { const g = (m as THREE.Mesh).geometry; if (g) n += (g.index?.count ?? g.attributes.position.count) / 3; }); return n; };
const make = (r: Rider) => create(r.params, r.seed, 'npc', { outfit: r.outfit, fittings: r.fittings });

test.each<[string, Rider]>([['Mr Gao', GAO], ['Mr Gao, his collar open', GAO_OPEN], ['the woman in green', WOMAN_IN_GREEN], ['the man with the slate', SLATE_MAN], ['the man with the camera', CAMERA_MAN]])('%s keeps the budget', (_, r) => { expect(make(r).triangles).toBeLessThan(15_000); });
test('what they carry is light, and his beard hangs from his chin', () => {
  const b = make(GAO), on = beard(b, true); b.group.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(on), eye = b.rig.restPos[b.rig.id.eyeL].y;
  expect(box.max.y).toBeLessThan(eye - 0.03); expect(box.max.y - box.min.y).toBeGreaterThan(0.12); expect(box.max.z).toBeGreaterThan(0.05);
  for (const thing of [on, birdcage(b), slate(b), filmCamera(b)]) expect(tris(thing), thing.name).toBeLessThan(4_000);
});
test('thirty-eight passengers, few alike', () => {
  expect(PASSENGERS).toHaveLength(38); expect(new Set(PASSENGERS.map((p) => JSON.stringify(p))).size).toBeGreaterThan(30);
});

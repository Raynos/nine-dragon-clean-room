import * as THREE from 'three/webgpu';
import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { SharedMeshes } from '../../src/draw/shared';
// @ts-expect-error The passive CDP observer is plain JavaScript.
import { auditGallery } from '../../tools/v3/pocket-gallery.mjs';
// @ts-expect-error Original strings, checked by the campaign handoff reader.
import { record } from '../../tools/v3/journey-save.mjs';

type Batch = THREE.BatchedMesh & {
  _indirectTexture: THREE.DataTexture;
  _matricesTexture: THREE.DataTexture;
  _multiDrawCount: number;
  _updateDrawParameters(c: THREE.Camera, g: THREE.BufferGeometry, m: THREE.Material, format: 'merged'): void;
};

// During M6 a directional shadow can be requested after the floor has been
// encoded, before its picture has been submitted. Both commands then see
// the last upload to a shared table. Use real Three culling for both views.
function gallery(webgpu = true) {
  const m = new THREE.MeshBasicMaterial(), scene = new THREE.Scene();
  const set = new SharedMeshes(m, { pieces: 4, vertices: 256, indices: 512, shadow: true });
  const cube = new THREE.BoxGeometry(), item = new THREE.Matrix4();
  for (const x of [20, -20, 0, 35]) set.add(String(x), cube, item.makeTranslation(x, 0, 0));
  cube.dispose();
  const batch = set.group.children[0] as Batch;
  const lens = new THREE.PerspectiveCamera(45, 1, .1, 30);
  const light = new THREE.OrthographicCamera(-50, 50, 50, -50, .1, 30);
  for (const c of [lens, light]) { c.position.z = 8; c.updateMatrixWorld(); }
  const gpu = { isWebGPURenderer: webgpu } as unknown as Parameters<Batch['onBeforeShadow']>[0];
  const frame = (shadow: boolean) => {
    const c = shadow ? light : lens;
    if (shadow) batch.onBeforeShadow(gpu, scene, c, light, batch.geometry, m, set.group);
    batch.onBeforeRender(gpu, scene, c, batch.geometry, m, set.group);
    batch._updateDrawParameters(c, batch.geometry, m, 'merged');
    const t = batch._indirectTexture, count = batch._multiDrawCount, matrices = batch._matricesTexture;
    if (shadow) batch.onAfterShadow(gpu, scene, c, light, batch.geometry, m, set.group);
    return { t, matrices, ids: () => Array.from(t.image.data!).slice(0, count) };
  };
  return { frame, set, item, stop() { set.dispose(); m.dispose(); } };
}

for (const sunFirst of [false, true]) test('the landing survives the shadow drawn ' + (sunFirst ? 'first' : 'last'), () => {
  const { frame, set, item, stop } = gallery();
  const first = frame(sunFirst), second = frame(!sunFirst);
  const [sun, eye] = sunFirst ? [first, second] : [second, first];
  expect(eye.ids()).toEqual([2]);
  expect(sun.ids()).toEqual([0, 1, 2, 3]);
  expect(eye.matrices).toBe(sun.matrices);
  expect(eye.t).not.toBe(sun.t);
  expect(eye.t.image.data!.byteLength).toBe(16);
  set.move('20', item.makeTranslation(.5, 0, 0));
  expect(frame(false).t).toBe(eye.t);
  expect(frame(true).t).toBe(sun.t);
  expect(frame(false).ids()).toEqual([0, 2]);
  const released = vi.fn();
  for (const t of [eye.t, sun.t, sun.matrices]) t.addEventListener('dispose', released);
  stop();
  expect(released).toHaveBeenCalledTimes(3);
});

test('WebGL keeps its original direct draw table', () => {
  const { frame, stop } = gallery(false);
  const eye = frame(false);
  expect(frame(true).t).toBe(eye.t);
  expect(frame(false).ids()).toEqual([2]);
  stop();
});

test('the gallery opens from an earned normal M6 save without machine settings', () => {
  const snapshot = JSON.parse(readFileSync(new URL('./gallery/old-floors.json', import.meta.url), 'utf8'));
  const filtered = record(snapshot.kept, 6, 'old-floors');
  expect(filtered).not.toBeNull();
  expect({ ...filtered, source: snapshot.source }).toEqual(snapshot);
});

test('a shadow that rewrites the landing after a camera draw is reported even if the mesh is visible', () => {
  const eye = { main: true, table: 427, ids: [80, 88, 89, 90], on: 'g-6' };
  const sun = { main: false, table: 427, ids: [0, 1, 2, 3, 4] };
  const missed = auditGallery([[sun, eye], [eye, sun]]);
  expect(missed.both).toBe(2);
  expect(missed.sunLast).toBe(1);
  expect(missed.rewritten).toEqual([0, 1]);
  expect(missed.shared).toBe(2);
  const other = { ...sun, table: 725 };
  const clear = auditGallery([[other, eye], [eye, other], [eye]]);
  expect(clear.both).toBe(2);
  expect(clear.sunLast).toBe(1);
  expect(clear.shared).toBe(0);
  expect(clear.rewritten).toEqual([]);
});

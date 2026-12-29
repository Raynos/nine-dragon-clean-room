import * as THREE from 'three/webgpu';
import { afterEach, expect, test, vi } from 'vitest';
import { inBackground } from '../../src/look/ready';

afterEach(() => { vi.restoreAllMocks(); });
function crossing() {
  const scene = new THREE.Scene(), actor = new THREE.Group(), coat = new THREE.Group();
  const skin = new THREE.SkinnedMesh(), patch = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicNodeMaterial());
  scene.add(actor); actor.add(skin, coat); coat.add(patch);
  const lines = { isReady: (_: { object: THREE.Object3D }) => true };
  const backend = { isWebGPUBackend: true, createRenderPipeline() {} };
  const { gate } = inBackground({ backend, _pipelines: lines } as unknown as THREE.WebGPURenderer);
  gate.mode = 'first';
  let now = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const picture = async (elapsed: number, shown: boolean) => {
    now += elapsed;
    if (shown) expect(gate.lets(patch, patch.material)).toBe(false);
    const seen = lines.isReady({ object: skin });
    await Promise.resolve();
    return seen;
  };
  return { actor, coat, patch, gate, picture, warned, elapse(ms: number) { now += ms; } };
}

test('an unrequested piece stops holding its owner back on the same deadline as the street', async () => {
  const { picture, gate, actor, warned } = crossing();
  expect(await picture(0, true)).toBe(false);
  expect(await picture(999, false)).toBe(false);
  expect(gate.held).toBe(1); expect(gate.lacks(actor)).toBe(true);
  expect(await picture(1, false)).toBe(true);
  expect(gate.held).toBe(0); expect(gate.lacks(actor)).toBe(false);
  expect(await picture(3000, false)).toBe(true);
  expect(warned).not.toHaveBeenCalled();
});

test('an active queue refreshed each picture still holds a whole figure, including a second request after a gap', async () => {
  const { picture, gate, actor, warned } = crossing();
  expect(await picture(0, true)).toBe(false);
  expect(await picture(1200, true)).toBe(false);
  for (let i = 0; i < 5; i++) expect(await picture(300, true)).toBe(false);
  expect(gate.held).toBe(1); expect(gate.lacks(actor)).toBe(true);
  expect(warned).not.toHaveBeenCalled();
  expect(await picture(350, true)).toBe(true);
  expect(warned).toHaveBeenCalledTimes(1);
});

test('a retired pool entry releases its strong reference and can request a fresh costume on reuse', async () => {
  const { actor, coat, patch, gate, picture, elapse } = crossing();
  const queue = (gate as unknown as { waiting: Map<THREE.Object3D, unknown> }).waiting;
  expect(await picture(0, true)).toBe(false);
  expect(queue.has(patch)).toBe(true);
  coat.visible = false; coat.removeFromParent();
  elapse(1100);
  expect(gate.held).toBe(0);
  expect(queue.has(patch)).toBe(false);
  actor.add(coat); coat.visible = true;
  expect(gate.lets(patch, patch.material)).toBe(false);
  expect(gate.lacks(actor)).toBe(true);
});

test('a material changed while waiting advances the current material and its twins', async () => {
  const { patch, gate } = crossing();
  const old = patch.material, next = new THREE.MeshBasicNodeMaterial();
  gate.mode = 'slow';
  expect(gate.lets(patch, old)).toBe(false);
  patch.material = next;
  expect(gate.lets(patch, next)).toBe(false);
  await Promise.resolve();
  expect(gate.lets(patch.clone(), next)).toBe(true);
  expect(gate.lets(patch.clone(), old)).toBe(false);
});

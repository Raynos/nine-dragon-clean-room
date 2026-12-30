// Combat doubles are drawn once in the background. Most never enter the scene during an ordinary visit.
import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Props } from '../../src/zone/stories/props';

function stage(makes = vi.fn(async (_o: THREE.Object3D) => {})) {
  const scene = new THREE.Scene(), props = new Props({ scene, view: { makes } } as unknown as Game);
  const actor = new THREE.Group(), mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardNodeMaterial()); actor.add(mesh);
  const forget = vi.fn(), release = vi.fn(), material = vi.fn();
  (mesh as unknown as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', forget);
  mesh.geometry.addEventListener('dispose', release); mesh.material.addEventListener('dispose', material);
  return { scene, props, actor, makes, forget, release, material };
}

it.each([false, true])('forgets the combat double, even when it never fought (on stage %s)', async (shown) => {
  const { scene, props, actor, makes, forget, release, material } = stage();
  await props.fighter(actor); expect(makes).toHaveBeenCalledWith(actor); expect(forget).not.toHaveBeenCalled();
  if (shown) scene.add(actor);
  props.stop(); expect(actor.parent).toBeNull(); expect(forget).toHaveBeenCalledOnce(); expect(release).toHaveBeenCalledOnce(); expect(material).not.toHaveBeenCalled();
});

it('releases a double that finished warming after the visit ended', async () => {
  let done!: () => void;
  const { props, actor, forget, release } = stage(vi.fn((_o: THREE.Object3D) => new Promise<void>((resolve) => { done = resolve; })));
  const waiting = props.fighter(actor); props.stop(); done(); await waiting;
  expect(forget).toHaveBeenCalledOnce(); expect(release).toHaveBeenCalledOnce();
});

it('leaves the cast and other borrowed objects to their own keepers', async () => {
  const { scene, props, actor, forget, release } = stage(); scene.add(actor);
  await props.makes(actor); props.stop(); expect(actor.parent).toBe(scene); expect(forget).not.toHaveBeenCalled(); expect(release).not.toHaveBeenCalled();
});

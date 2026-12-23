import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { aheadOf } from '../../src/look/ahead';

/** a renderer that only notes what it is asked to compile, and how that looked in this moment */
const stage = () => {
  const asked: { shown: boolean; culled: boolean; target: unknown }[] = [], target = { is: 'the page' }, pass = { renderTarget: { samples: 0, texture: {} }, options: {}, setSize() {}, getMRT: () => null };
  const renderer = { now: target as unknown, samples: 4, _finishPreCompile() {}, getRenderTarget() { return this.now; }, setRenderTarget(t: unknown) { this.now = t; }, getMRT: () => null, setMRT() {}, compileAsync(o: THREE.Object3D) { asked.push({ shown: o.visible, culled: o.frustumCulled, target: this.now }); return Promise.resolve(); } };
  return { asked, target, pass, renderer };
};

it('writes the shaders of something hidden and out of sight, for the place\'s own picture, and leaves it as it was', async () => {
  const { asked, target, pass, renderer } = stage(), body = new THREE.Mesh(new THREE.BoxGeometry()); body.visible = false; let drawn = 0;
  const { makes } = aheadOf({ renderer, making: Promise.resolve() }, new THREE.Scene(), new THREE.PerspectiveCamera(), () => pass, () => drawn);
  await makes(body); expect(asked).toHaveLength(0); // (before the place's first picture there is nothing to write them for)
  drawn = 1; await makes(body); expect(asked).toEqual([{ shown: true, culled: false, target: pass.renderTarget }]);
  expect([body.visible, body.frustumCulled, renderer.now]).toEqual([false, true, target]);
});

import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { dome } from '../../../pages/city/dome';
import { Day } from '../../../pages/city/day';
import { oppositeBank } from '../../../src/look/light/harbour';
import { first, Gate } from '../../../src/look/turns';

it.each([false, true])('tests the sky against solid roofs and preserves depth for the bay and rain (reversed %s)', reversed => {
  const day = new Day(), sky = dome(direction => day['behind'](direction), reversed);
  const bank = oppositeBank(day.horizon.way, day.horizon.under, day.horizon.lamps, false, reversed);
  expect(sky.material.depthTest).toBe(true);
  expect(sky.material.depthWrite).toBe(false);
  expect(sky.material.depthFunc).toBe(THREE.LessEqualDepth);
  expect(sky.material.fog).toBe(false);
  expect(sky.material.side).toBe(THREE.BackSide);
  expect(sky.material.transparent).toBe(false);
  expect(sky.frustumCulled).toBe(false);
  expect(sky.renderOrder).toBeGreaterThan(0);
  expect(sky.renderOrder).toBeLessThan(bank.renderOrder);
  expect(sky.geometry.index!.count).toBeLessThanOrEqual(36);
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null };
  const r = new THREE.WebGPURenderer({ canvas: canvas as unknown as HTMLCanvasElement }) as unknown as Record<string, any>;
  r.hasFeature = () => true;
  r._bindings = undefined;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  scene.add(sky);
  // A black sky can make eye adaptation turn the waterfront white
  // before the slow shader admission queue gets around to it.
  expect(first(sky, sky.material, null, false)).toBe(true);
  const gate = new Gate(() => null);
  gate.as('over', () => expect(gate.lets(sky, sky.material)).toBe(true));
  const b = r.backend.createNodeBuilder(sky, r);
  b.scene = scene; b.camera = camera; b.material = sky.material; b.context.material = sky.material;
  b.lightsNode = r.lighting.getNode(scene, camera);
  b.environmentNode = null; b.fogNode = null; b.clippingContext = null; b.build();
  expect(b.vertexShader).toContain('domeClip');
  expect(b.fragmentShader).toContain('headlandHeight');
  expect(b.fragmentShader).toContain('waterline');
  expect(b.fragmentShader).not.toContain('discard');
  bank.geometry.dispose(); bank.material.dispose();
  sky.geometry.dispose(); sky.material.dispose(); day.dispose();
});

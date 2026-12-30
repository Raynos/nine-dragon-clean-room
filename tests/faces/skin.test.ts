// Build the actual character graph with the same backend as the city.
// Keep the footprint calculation in the fragment stage, independent of the lens.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { skinMaterial } from '../../src/faces/skin';

it('filters pores in millimetres per pixel in the shared skin shader without another texture read', () => {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null } as unknown as HTMLCanvasElement;
  const renderer = new THREE.WebGPURenderer({ canvas }) as unknown as Record<string, any>;
  renderer.hasFeature = () => true; renderer._bindings = undefined;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), geometry = new THREE.SphereGeometry(.1, 8, 6);
  geometry.setAttribute('shade', new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count).fill(1), 1));
  const actor = new THREE.Mesh(geometry, skinMaterial());
  actor.userData.moves = { much: new Float32Array(24) };
  scene.add(actor);
  const b = renderer.backend.createNodeBuilder(actor, renderer);
  b.scene = scene; b.camera = camera; b.material = actor.material; b.context.material = actor.material;
  b.lightsNode = renderer.lighting.getNode(scene, camera);
  b.environmentNode = null; b.fogNode = null; b.clippingContext = null; b.build();
  const code = b.fragmentShader as string;
  expect(code.includes('skinFootprint')).toBe(true);
  expect((b.vertexShader as string).includes('skinFootprint')).toBe(false);
  expect(code.match(/textureSample\w*\(/g)?.length).toBeLessThanOrEqual(6);
  expect(actor.material).toBe(skinMaterial());
});

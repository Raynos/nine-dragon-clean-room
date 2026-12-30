// Build the actual character graph with the same backend as the city.
// Keep the footprint calculation in the fragment stage, independent of the lens.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { hairMaterial } from '../../src/faces/hair';
import { skinMaterial, teethMaterial } from '../../src/faces/skin';

function compile(material: THREE.Material): { fragment: string; vertex: string } {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null } as unknown as HTMLCanvasElement;
  const renderer = new THREE.WebGPURenderer({ canvas }) as unknown as Record<string, any>;
  renderer.hasFeature = () => true; renderer._bindings = undefined;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), geometry = new THREE.SphereGeometry(.1, 8, 6);
  geometry.setAttribute('shade', new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count).fill(1), 1));
  geometry.setAttribute('strip', new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 4).fill(1), 4));
  geometry.computeTangents();
  const actor = new THREE.Mesh(geometry, material);
  actor.userData.moves = { much: new Float32Array(24) };
  scene.add(actor);
  const b = renderer.backend.createNodeBuilder(actor, renderer);
  b.scene = scene; b.camera = camera; b.material = actor.material; b.context.material = actor.material;
  b.lightsNode = renderer.lighting.getNode(scene, camera);
  b.environmentNode = null; b.fogNode = null; b.clippingContext = null; b.build();
  return { fragment: b.fragmentShader as string, vertex: b.vertexShader as string };
}

it('filters pores in millimetres per pixel in the shared skin shader without another texture read', () => {
  const material = skinMaterial(), { fragment: code, vertex } = compile(material);
  expect(code.includes('skinFootprint')).toBe(true);
  expect(vertex.includes('skinFootprint')).toBe(false);
  expect(code.match(/textureSample\w*\(/g)?.length).toBeLessThanOrEqual(6);
  expect(material).toBe(skinMaterial());
});

it('lets the painted brow carry the colour of single hairs thinner than one sample', () => {
  const { fragment } = compile(hairMaterial(new THREE.Texture(), false));
  expect(fragment.includes('browCoverage')).toBe(true);
  expect(fragment.includes('fwidth(')).toBe(true);
});

it.each([true, false])('filters individual lashes in the fragment without a second hair sample, cards %s', cards => {
  const { vertex, fragment } = compile(hairMaterial(new THREE.Texture(), cards));
  expect(vertex.includes('lashCoverage')).toBe(false);
  expect(fragment.includes('lashCoverage')).toBe(true);
  // Three also samples the split-sum BRDF with roughness and N dot V.
  const samples = fragment.split('\n').filter(line => line.includes('textureSample'));
  expect(samples.filter(line => !line.includes('Roughness'))).toHaveLength(1);
});

it('keeps black atlas borders out of distant teeth and breaks up the wet reflection', () => {
  const material = teethMaterial() as THREE.MeshPhysicalNodeMaterial, { fragment } = compile(material);
  expect(fragment.includes('enamel')).toBe(true);
  expect(material.roughness).toBeGreaterThanOrEqual(.4);
  expect(fragment.match(/textureSample\w*\(/g)?.length).toBe(1);
});

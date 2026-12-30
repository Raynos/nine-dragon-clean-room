// Build the actual character graph with the same backend as the city.
// Keep the footprint calculation in the fragment stage, independent of the lens.
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { hairMaterial } from '../../src/faces/hair';
import { Eyes } from '../../src/faces/eyes';
import type { HeadFile } from '../../src/faces/file';
import { skinMaterial, teethMaterial } from '../../src/faces/skin';

function compile(material: THREE.Material, lit = false): { fragment: string; vertex: string } {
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
  if (lit) b.lightsNode.setLights([new THREE.DirectionalLight()]);
  b.environmentNode = null; b.fogNode = null; b.clippingContext = null; b.build();
  return { fragment: b.fragmentShader as string, vertex: b.vertexShader as string };
}

it('uses the existing indirect light for all 24 coach panes without a reflection lookup', () => {
  const file = JSON.parse(readFileSync(new URL('../../src/faces/heads/ho/head.json', import.meta.url), 'utf8')) as HeadFile;
  const eyes = new Eyes(file, 'close');
  const ball = eyes.group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  const { fragment } = compile(ball.material, true);
  expect(fragment).toMatch(/underPeak = .*fixedPanes/);
  expect(fragment).toMatch(/indirectSpecular = .*underPeak/);
  expect(fragment).toMatch(/directSpecular = .*underPeak/);
  // The crescent on the far side of the iris comes from this lamp.
  // No extra light probe, lookup, or painted patch on the surface.
  expect(fragment).toMatch(/directDiffuse = .*irisCaustic/);
  expect(fragment.includes('clearSclera')).toBe(true);
  expect(fragment.includes('festival')).toBe(true);
  expect(fragment.split('\n').filter(line => line.includes('textureSample') && !line.includes('Roughness'))).toHaveLength(0);
});

it('filters pores in millimetres per pixel in the shared skin shader without another texture read', () => {
  const material = skinMaterial(), { fragment: code, vertex } = compile(material);
  expect(code.includes('skinFootprint')).toBe(true);
  expect(code).toMatch(/dpdx\(\s*skinFolds/);
  expect(code).toMatch(/dpdy\(\s*skinFolds/);
  expect(code).toMatch(/dpdx\(\s*skinPores/);
  expect(vertex.includes('skinFolds')).toBe(false);
  expect(vertex.includes('skinFootprint')).toBe(false);
  expect(code.match(/textureSample\w*\(/g)?.length).toBeLessThanOrEqual(6);
  expect(material).toBe(skinMaterial());
});

it('fits the dark swept roots under Tao’s hat to the skinned surface at every head size', () => {
  const { fragment, vertex } = compile(skinMaterial(), true);
  expect(vertex.includes('underBrim')).toBe(false);
  expect(fragment.includes('underBrim')).toBe(true);
  expect(fragment.includes('wetRoots')).toBe(true);
  expect(fragment.includes('boundRoots')).toBe(true);
  expect(fragment.includes('festival')).toBe(true);
  expect(fragment.match(/textureSample\w*\(/g)?.length).toBeLessThanOrEqual(6);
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
  expect(fragment.includes('lashFibre')).toBe(true);
  expect(vertex.includes('lashFibre')).toBe(false);
  expect(fragment.includes('festival')).toBe(true);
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

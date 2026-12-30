import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { cameraPosition } from 'three/tsl';
import { vapour } from '../../../src/look/light/vapour';
import { Clouds } from '../../../pages/city/clouds';
import { dome } from '../../../pages/city/dome';
import { Day } from '../../../pages/city/day';

it('keeps the four cloud bands periodic and independent within a 128 KiB volume', () => {
  const fog = vapour(), raw = fog.image.data as unknown as Uint8Array;
  expect(raw.byteLength).toBeLessThanOrEqual(128 * 1024);
  expect(fog.wrapS).toBe(THREE.RepeatWrapping);
  expect(fog.wrapT).toBe(THREE.RepeatWrapping);
  expect(fog.wrapR).toBe(THREE.RepeatWrapping);
  expect(fog.magFilter).toBe(THREE.LinearFilter);
  expect(fog.minFilter).toBe(THREE.LinearFilter);
  const means: number[] = [], differences: number[] = [];
  const n = fog.image.width;
  for (let lane = 0; lane < 4; lane++) {
    let sum = 0, inside = 0, edge = 0;
    for (let i = lane; i < raw.length; i += 4) {
      sum += raw[i];
      if (i % (n * 4) < 4) edge += Math.abs(raw[i] - raw[i + (n-1)*4]);
      else inside += Math.abs(raw[i] - raw[i-4]);
    }
    means.push(sum / (raw.length / 4));
    differences.push(inside / ((n-1) * n*n));
    expect(edge / (n*n)).toBeLessThan(differences[lane] * 2.5);
  }
  for (let i = 0; i < 4; i++) {
    expect(means[i]).toBeGreaterThan(65);
    expect(means[i]).toBeLessThan(190);
    expect(differences[i]).toBeGreaterThan(3);
  }
  expect(differences[2]).toBeGreaterThan(differences[0]*1.75);
  fog.dispose();
});

it.each([false, true])('uses explicit LOD through the cloud layer on phone %s and removes the volume with the city', phone => {
  const day = new Day(), clouds = new Clouds(phone);
  const sky = dome(dir => day.horizon.behind(dir, cameraPosition, day.tide, clouds), false);
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null };
  const r = new THREE.WebGPURenderer({ canvas: canvas as unknown as HTMLCanvasElement }) as unknown as Record<string, any>;
  r.hasFeature = () => true;
  r._bindings = undefined;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  scene.add(sky);
  const b = r.backend.createNodeBuilder(sky, r);
  b.scene = scene; b.camera = camera; b.material = sky.material; b.context.material = sky.material;
  b.lightsNode = r.lighting.getNode(scene, camera);
  b.environmentNode = null; b.fogNode = null; b.clippingContext = null; b.build();
  expect(b.fragmentShader).toContain('cloudTransmission');
  expect(b.fragmentShader).toContain('electricCloud');
  expect(b.fragmentShader).toContain('returnStroke');
  expect(b.fragmentShader).toContain('boltPath');
  expect(b.fragmentShader).toContain('textureSampleLevel(');
  expect(b.fragmentShader).not.toContain('textureSample(');
  expect(b.fragmentShader).toContain('waterline');
  const used = clouds.field;
  let gone = 0;
  used.addEventListener('dispose', () => gone++);
  clouds.channels.addEventListener('dispose', () => gone++);
  clouds.dispose();
  expect(gone).toBe(2);
  sky.geometry.dispose(); sky.material.dispose(); day.dispose();
});

import * as THREE from 'three/webgpu';
import { Day } from '../../../pages/city/day';
import { dome } from '../../../pages/city/dome';
import { expect, it } from 'vitest';
import type { Offshore } from '../../../src/look/light/ferry';
import { pavement, WATERFRONT } from '../../../src/look/light/kowloon/pavement';

function shop(x: number, z: number, seed = .7 / 57.77): Offshore {
  return { x,z, base: 0, high: 80, deep: 60, wide: 22, turn: Math.PI / 2, pier: 13, seed };
}

it.each([false,true])('keeps shadows and light at the foot of the rotated shopfronts (touch %s)', phone => {
  const a = shop(-700,-90), b = shop(-700,90, .21 / 57.77);
  const floating = { ...a, z: 0, base: a.high };
  const boat = { ...a, z: 0, velocity: .27 };
  const map = pavement([a,b,floating,boat],phone,() => 660);
  const { width, height, data } = map.image;
  if (!data) throw new Error('Missing paving');
  const sample = (x: number, z: number) => {
    const cell = (m: number) => Math.floor((m/WATERFRONT+.5)*width);
    const i = (cell(x) + cell(z)*width)*4;
    return Array.from(data.slice(i,i+4));
  };
  try {
    expect(width).toBe(height);
    expect(data.byteLength).toBeLessThanOrEqual((phone ? 2 : 4)*1024*1024);
    expect(map.magFilter).toBe(THREE.LinearFilter);
    expect(map.minFilter).toBe(THREE.LinearFilter);
    expect(map.generateMipmaps).toBe(false);
    expect(sample(-700,-71)[1]).toBe(80);
    expect(sample(-683,-90)[1]).toBe(0);
    expect(sample(-700,0)).toEqual([0,0,0,0]);
    const [shade,,warm,cool] = sample(-715,-90);
    expect(shade).toBeGreaterThan(55);
    expect(shade).toBeGreaterThan(sample(-725,-90)[0]!);
    expect(cool).toBeGreaterThan(0);
    expect(warm).toBe(0);
    expect(sample(-715,90)[2]).toBeGreaterThan(0);
    expect(sample(-715,90)[3]).toBe(0);
    expect(sample(-585,-90)).toEqual([0,0,0,0]);
  } finally { map.dispose(); }
});

it('only samples the pavement below the horizon and releases it with the city', () => {
  const day = new Day(), ground = pavement([shop(700,0)],true,() => 660);
  let released = 0;
  ground.addEventListener('dispose', () => { released++; });
  day['pavement'] = ground;
  day['terrain'] = day.horizon.terrain(true, false);
  const sky = dome(d => day['behind'](d),false);
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null };
  const r = new THREE.WebGPURenderer({ canvas: canvas as unknown as HTMLCanvasElement }) as unknown as Record<string, any>;
  r.hasFeature = () => true;
  r._bindings = undefined;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  scene.add(sky);
  try {
    const b = r.backend.createNodeBuilder(sky,r);
    b.scene = scene; b.camera = camera; b.material = sky.material; b.context.material = sky.material;
    b.lightsNode = r.lighting.getNode(scene,camera);
    b.environmentNode = null; b.fogNode = null; b.clippingContext = null; b.build();
    const shader: string = b.fragmentShader;
    const start = shader.indexOf('shoreColour =');
    expect(start).toBeGreaterThan(0);
    expect(shader.indexOf('shopShadows =')).toBeGreaterThan(start);
    expect(shader.indexOf('textureSampleLevel(')).toBeGreaterThan(start);
    expect(shader).not.toContain('textureSample(');
  } finally {
    sky.geometry.dispose(); sky.material.dispose(); day.dispose();
  }
  expect(released).toBe(1);
});

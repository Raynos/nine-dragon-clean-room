import { describe, expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { vec3 } from 'three/tsl';
import { scanMaterial, weather } from '../../src/look/scans/material';
import { darkPicture } from '../../src/look/dark';
import { filmOf, reflectionSteps, waterF0, throughWater, escapeCone, backToStone } from '../../src/look/light/reflections';

const material = (extra?: Parameters<typeof scanMaterial>[3]) => {
  const t = new THREE.Texture(), a = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1);
  return scanMaterial({ colour: a, relief: a } as never, { streaks: t, noise: t }, weather(), extra);
};

describe('light in the wet paving', () => {
  it('transmits diffuse skylight through a clear pool to the wet stone below', () => {
    // One cosine-weighted hemisphere of incident directions, and
    // return along the normal. The stone accounts for absorption.
    let energy = 0;
    for (let i = 0; i < 1000; i++) {
      const c = (i+.5)/1000;
      const r = waterF0 + (1-waterF0)*(1-c)**5;
      energy += (1-r) * (1-waterF0) * 2*c/1000;
    }
    expect(throughWater).toBeCloseTo(energy, 5);
    expect(throughWater).toBeGreaterThan(.9);
    expect(throughWater).toBeLessThan(1);
  });
  it('returns the part outside the critical angle to the slab and bounds repeated bounces', () => {
    const critical = Math.asin(1/1.333);
    let cone = 0;
    for (let i = 0; i < 1000; i++) {
      const t = (i+.5)*critical/1000;
      cone += 2*Math.sin(t)*Math.cos(t)*critical/1000;
    }
    expect(escapeCone).toBeCloseTo(cone, 6);
    const meanIn = (1-waterF0)*(1-1/21);
    expect(backToStone + meanIn*cone).toBeCloseTo(1, 6);
    for (const albedo of [.025, .28, .9, 1]) {
      const path = throughWater * escapeCone / (1-backToStone*albedo);
      expect(path).toBeLessThanOrEqual(1);
      expect(path).toBeGreaterThan(.5);
      expect(path).toBeCloseTo(Array.from({ length: 24 }, (_, i) =>
        meanIn * (1-waterF0) * cone * (albedo*backToStone)**i).reduce((a,b) => a+b, 0), 5);
    }
  });
  it('takes the film from the actual paving, including the dedicated Dragon Gate material', () => {
    expect(filmOf(material())).toBeDefined();
    expect(filmOf(material({ damp: Object.assign(() => vec3(0), { stone: 3 }) }))).toBeDefined();
    expect(filmOf(material({ through: () => vec3(0) }))).toBeUndefined();
    expect(filmOf(material({ mirror: () => vec3(0) }))).toBeUndefined();
    expect(filmOf(new THREE.MeshStandardNodeMaterial())).toBeUndefined();
  });

  it('reuses the normal attachment, leaving forward, phone and no-AO paths alone', () => {
    const render = (opts = {}) => darkPicture({ reversedDepthBuffer: true, getMRT: () => null } as never,
      new THREE.Scene(), new THREE.PerspectiveCamera(), opts);
    const city = render();
    expect(Object.keys(city.scenePass.getMRT().outputNodes).sort()).toEqual(['normal', 'output', 'velocity']);
    expect(city.tone.reflections?.value).toBe(1);
    expect(city.ripples).toBeDefined();
    expect(render({ phone: true }).ripples).toBeUndefined();
    expect(render({ phone: true }).tone.reflections).toBeUndefined();
    expect(render({ shade: false }).tone.reflections).toBeUndefined();
    expect(render({ steady: false }).tone.reflections).toBeUndefined();
  });

  it('resolves a shoe close to the surface without tracing the far skyline', () => {
    expect(reflectionSteps[0]).toBeGreaterThan(0);
    expect(reflectionSteps[0]).toBeLessThan(.12);
    expect(reflectionSteps.at(-1)).toBeLessThanOrEqual(20);
    expect(reflectionSteps.at(-1)).toBeGreaterThan(8);
    expect(reflectionSteps.every((d, i) => !i || d > reflectionSteps[i - 1]!)).toBe(true);
    expect(waterF0).toBeCloseTo(.0204, 3);
  });
});

// The city behind the playable towers must stay put when the camera goes
// round the block. It used to be drawn on the sky, always 250 m below us.
import * as THREE from 'three/webgpu';
import { positionWorldDirection } from 'three/tsl';
import { expect, it } from 'vitest';
import { oppositeBank } from '../../../src/look/light/harbour';
import { first } from '../../../src/look/turns';
import { Day } from '../../../pages/city/day';

it('projects the lower city from the moving eye in the existing sky shader', () => {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null } as unknown as HTMLCanvasElement;
  const r = new THREE.WebGPURenderer({ canvas }) as unknown as Record<string, any>;
  r.hasFeature = () => true;
  r._bindings = undefined;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), day = new Day();
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = day['behind'](positionWorldDirection);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(), m);
  scene.add(sky);
  const b = r.backend.createNodeBuilder(sky, r);
  b.scene = scene; b.camera = camera; b.material = m; b.context.material = m;
  b.lightsNode = r.lighting.getNode(scene, camera);
  b.environmentNode = null; b.fogNode = null; b.clippingContext = null; b.build();
  const shader = b.fragmentShader as string;
  expect(shader.includes('waterline')).toBe(true);
  expect(shader.includes('shorePosition')).toBe(true);
  expect(shader.includes('ferryImage')).toBe(true);
  expect(shader.includes('textureSample')).toBe(false);
  // The tiny rooms on top are pumps and lift gear. They used to carry
  // the same wall of lit windows as the flats they serve.
  const bank = oppositeBank(day['way'], day['under'], day['far'], false);
  scene.add(bank);
  const n = r.backend.createNodeBuilder(bank, r);
  n.scene = scene; n.camera = camera; n.material = bank.material; n.context.material = bank.material;
  n.lightsNode = r.lighting.getNode(scene, camera);
  n.environmentNode = null; n.fogNode = null; n.clippingContext = null; n.build();
  const wall = n.fragmentShader as string;
  expect(wall.includes('plantRoom')).toBe(true);
  expect(wall.includes('textureSample')).toBe(false);
  bank.geometry.dispose(); bank.material.dispose(); day.dispose();
});

it('admits the whole bank behind the opening in one batch and leaves depth to the street', () => {
  const day = new Day();
  for (const phone of [true, false]) {
    const scene = new THREE.Scene(), bank = oppositeBank(day['way'], day['under'], day['far'], phone);
    scene.add(bank);
    expect(first(bank, bank.material, null, false)).toBe(true);
    expect(bank.material.depthWrite).toBe(false);
    expect(bank.material.depthTest).toBe(true);
    expect(bank.material.vertexNode).not.toBeNull();
    expect(bank.renderOrder).toBeGreaterThan(0);
    // The base has no underside above the ground.
    expect(bank.geometry.getIndex()!.count).toBe(30);
    const g = bank.geometry, at = g.getAttribute('iHarbour'), plot = g.getAttribute('iPlot'), turn = g.getAttribute('iTurn');
    expect(g.instanceCount).toBe(at.count);
    expect(g.instanceCount).toBeGreaterThan(1000);
    const triangles = g.instanceCount * g.getIndex()!.count / 3;
    expect(triangles).toBeLessThan(phone ? 32_000 : 75_000);
    let near = Infinity, far = 0, last = Infinity;
    for (let i = 0; i < g.instanceCount; i++) {
      const r = Math.hypot(at.getX(i), at.getZ(i));
      if (turn.itemSize > 2 && turn.getZ(i) !== 0) continue;
      if (r > last + .01) throw new Error('A back row would cover the roof in front of it');
      last = r;
      const half = Math.hypot(plot.getX(i), plot.getZ(i)) / 2;
      near = Math.min(near, r - half);
      far = Math.max(far, r + half);
    }
    expect(near).toBeGreaterThan(Math.hypot(256, 256));
    expect(far).toBeGreaterThan(1200);
    g.dispose(); bank.material.dispose();
  }
  day.dispose();
});

it('keeps the ferries in clear water on both banks of the channel and sends them opposite ways', () => {
  const day = new Day(), bank = oppositeBank(day['way'], day['under'], day['far'], true);
  const g = bank.geometry, at = g.getAttribute('iHarbour'), plot = g.getAttribute('iPlot'), turn = g.getAttribute('iTurn');
  expect(turn.itemSize).toBe(4);
  const lanes = new Set<number>();
  let ferries = 0, wheelhouses = 0, flags = 0;
  for (let i = 0; i < turn.count; i++) {
    const velocity = turn.getZ(i);
    if (velocity === 0) continue;
    lanes.add(Math.sign(velocity));
    const r = Math.hypot(at.getX(i), at.getZ(i)), reach = Math.hypot(plot.getX(i), plot.getZ(i)) / 2;
    expect(r - reach).toBeGreaterThan(Math.hypot(256, 256));
    expect(r + reach).toBeLessThan(660 - 90 - 58 - 24);
    if (turn.getW(i) === 1) ferries++;
    // Each stack is flanked by a small enclosed wheelhouse and an aft
    // flag. Both must clear the canopy without floating over the lights.
    const base = at.getY(i) - plot.getY(i) / 2;
    if (base > 7.5 && plot.getX(i) > 3 && plot.getY(i) > .95) wheelhouses++;
    if (base > 9 && plot.getZ(i) > 1 && plot.getX(i) < .1) {
      const along = -at.getX(i) * turn.getY(i) + at.getZ(i) * turn.getX(i);
      expect(along * velocity).toBeLessThan(0);
      flags++;
    }
  }
  expect([...lanes].sort()).toEqual([-1, 1]);
  expect(ferries).toBeGreaterThan(4);
  expect(wheelhouses).toBe(ferries);
  expect(flags).toBe(ferries);
  g.dispose(); bank.material.dispose(); day.dispose();
});

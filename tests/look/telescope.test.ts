import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { Props } from '../../src/look/catalogue/catalogue';
import { FINDS } from '../../src/look/catalogue/finds';
import { telescope } from '../../src/look/catalogue/telescope';
import { Green } from '../../src/look/green/green';

await MeshoptDecoder.ready;
const props = new Props(FINDS, new Uint8Array(readFileSync(new URL('../../src/look/catalogue/finds.bin', import.meta.url))), new THREE.Texture());

test('the two eyepieces fit a face, with curved glass recessed behind each rim', () => {
  const g = new Green();
  telescope(g, props);
  const geo = g.build(), { position: p, aWind: w, normal: n } = geo.attributes;
  const vs = [...new Set(geo.index!.array)];
  for (const sign of [-1, 1]) {
    const side = vs.filter(i => p!.getX(i) * sign > 0);
    const eyes = side.filter(i => w!.getX(i) < .12 && p!.getZ(i) > .25);
    const front = side.filter(i => w!.getX(i) < .12 && p!.getZ(i) < -.24);
    expect(eyes.length).toBeGreaterThan(32);
    expect(front.length).toBeGreaterThan(32);
    const center = (a: number[]): number => (Math.min(...a) + Math.max(...a)) / 2;
    expect(center(eyes.map(i => sign * p!.getX(i)))).toBeCloseTo(.0325, 4);
    expect(center(front.map(i => sign * p!.getX(i)))).toBeCloseTo(.082, 3);
    expect(Math.min(...eyes.map(i => n!.getZ(i)))).toBeLessThan(.96);
    expect(Math.min(...eyes.map(i => n!.getZ(i)))).toBeGreaterThan(.78);
    expect(Math.max(...front.map(i => n!.getZ(i)))).toBeLessThan(-.78);
    const cup = side.filter(i => p!.getZ(i) > .3 && w!.getX(i) > .52);
    expect(Math.max(...cup.map(i => p!.getZ(i))) - Math.max(...eyes.map(i => p!.getZ(i)))).toBeGreaterThan(.003);
    expect(Math.max(...side.filter(i => p!.getZ(i) > .24 && p!.getY(i) > 1.2).map(i => Math.abs(p!.getX(i))))).toBeLessThan(.065);
    // Both old sleeves intersected the new faceplate if their first rings survived.
    expect(side.filter(i => p!.getY(i) > 1.2 && Math.abs(p!.getZ(i) - .217) < .0002)).toHaveLength(0);
  }
});

test('the catalogue and the fixed footprint survive a row of turned scopes in one mesh', () => {
  const g = new Green(), original = new Green();
  props.put(original, 'telescope', { near: 2 });
  const first = telescope(g, props);
  g.at([2, 0, 0], 90, () => telescope(g, props));
  const after = new Green();
  props.put(after, 'telescope', { near: 2 });
  expect(first).toBeLessThan(4800);
  expect(g.triangles).toBe(first * 2);
  const geo = g.build(), p = geo.attributes.position!;
  geo.computeBoundingBox();
  const box = geo.boundingBox!, [x, y, z] = FINDS.telescope.size;
  expect(box.max.x - box.min.x).toBeCloseTo(2 + x!, 3);
  expect(box.max.y - box.min.y).toBeCloseTo(y!, 2);
  expect(box.max.z - box.min.z).toBeCloseTo(z!, 3);
  const eyes = [...new Set(geo.index!.array)].filter(i => p.getX(i) > 2 && geo.attributes.aWind!.getX(i) < .12);
  expect(Math.max(...eyes.map(i => p.getX(i)))).toBeGreaterThan(2.28);
  const a = original.build(), b = after.build();
  for (const name of Object.keys(a.attributes)) expect(b.attributes[name]!.array).toEqual(a.attributes[name]!.array);
});

test('the stamped face sits between the housing and eyecups, with its screws outside the glass', () => {
  const g = new Green();
  telescope(g, props);
  const geo = g.build(), { position: p, aTint: t, uv } = geo.attributes;
  const vs = [...new Set(geo.index!.array)];
  const plate = vs.filter(i => Math.abs(t!.getX(i) - .5) < .02);
  expect(plate.length).toBeGreaterThan(80);
  expect(Math.max(...plate.map(i => p!.getZ(i)))).toBeCloseTo(.222, 4);
  for (const i of plate) {
    expect(Math.abs((uv!.getX(i) - .5) * .32 - p!.getX(i))).toBeLessThan(.001);
    expect(Math.abs((uv!.getY(i) - .5) * .20 + 1.276 - p!.getY(i))).toBeLessThan(.001);
  }
  const screws = vs.filter(i => p!.getY(i) > 1.2 && p!.getZ(i) > .224 && p!.getZ(i) < .234 && Math.abs(p!.getX(i)) > .09);
  expect(screws.length).toBeGreaterThan(36);
  for (const i of screws) expect(Math.abs(p!.getX(i))).toBeLessThan(.151);
});

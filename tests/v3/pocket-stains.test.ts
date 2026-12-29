import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { SharedMeshes } from '../../src/draw/shared';
import { Shape } from '../../src/look/parts/shape';
import { fitsRain, RAIN_METRES, RAIN_OFFSET, rainCopy } from '../../src/look/scans/runs';
import { Dress, orderedWallRoom } from '../../src/zone/city/dress';
import type { Shapes } from '../../src/zone/city/shapes';

// The material also takes its big fittings from the near drawing.
// POCKET_WALLS=desktop or phone exercises every district for that tier.
const streets = import.meta.glob<{ shapes: Shapes }>('../../src/districts/*/shapes.ts');
for (const phone of [false, true]) test('weather distances on ' + (phone ? 'phone' : 'desktop') + ' walls', async () => {
  const samples = process.env.POCKET_WALLS === (phone ? 'phone' : 'desktop');
  let count = 0, lo = Infinity, hi = -Infinity, zero = 0, full = 0, drawn = 0;
  for (const [file, load] of Object.entries(streets)) {
    if (!samples && !file.endsWith('/coil-steps/shapes.ts')) continue;
    const { shapes } = await load();
    const { look } = shapes({ phone });
    for (const source of [...Object.values(look.shapes), look.near]) {
      if (!source?.triangles) continue;
      const geometry = source.build(), pair = geometry.attributes.aRun!;
      expect(pair.itemSize, file).toBe(2);
      expect(fitsRain([{ part: geometry }]), file).toBe(true);
      const values = pair.array;
      for (let i = 0; i < values.length; i++) {
        const v = values[i]!;
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
        zero += +(v === 0);
        full += +(v === 60);
      }
      count += pair.count;
      geometry.dispose();
    }
    drawn++;
  }
  if (samples) console.log('City weather runs', { phone, drawn, count, lo, hi, zero, full });
  expect({ lo, hi }).toEqual({ lo: 0, hi: 60 });
  expect(count).toBeGreaterThan(0);
  expect(drawn).toBe(samples ? Object.keys(streets).length : 1);
}, process.env.POCKET_WALLS ? 150_000 : 15_000);

function wall(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([1, 0, -2, 2, 0, -2, 2, 2, -2], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([92.225, 0, 93.225, 0, 93.225, 2], 2));
  g.setAttribute('aRun', new THREE.Float32BufferAttribute([0, 60, .01349, 1.80051, 59.9999, 1.03], 2));
  return g.setIndex([0, 1, 2]);
}

test('the shared mesh gets only two unsigned millimetres per corner, the worker keeps its original metres', () => {
  const g = wall(), run = g.attributes.aRun!, floats = run.array.slice(), material = new THREE.MeshBasicMaterial();
  const batch = new SharedMeshes(material, { pieces: 1, opens: () => ({ vertices: 3, indices: 3 }) });
  expect(fitsRain([{ part: g }])).toBe(true);
  rainCopy(g, () => batch.add('rain', g, new THREE.Matrix4()));
  const mesh = batch.group.children[0] as THREE.BatchedMesh, copy = mesh.geometry.attributes;
  expect(copy.position!.array).toEqual(g.attributes.position!.array);
  expect(copy.uv!.array).toEqual(g.attributes.uv!.array);
  expect(copy.aRun!.normalized).toBe(true);
  expect(copy.aRun!.array).toBeInstanceOf(Uint16Array);
  expect(copy.aRun!.array.byteLength).toBe(run.array.byteLength / 2);
  for (let i = 0; i < floats.length; i++)
    expect(Math.abs(copy.aRun!.getComponent(i >> 1, i % 2) * RAIN_METRES - RAIN_OFFSET - floats[i]!)).toBeLessThanOrEqual(.0005);
  expect(g.attributes.aRun).toBe(run);
  expect(run.array).toEqual(floats);
  expect(() => rainCopy(g, () => { throw new Error('copy stopped'); })).toThrow('copy stopped');
  expect(g.attributes.aRun).toBe(run);
  batch.dispose(); material.dispose(); g.dispose();
});

test.each([-1, -.00001, 60.001, 65.535, Infinity, NaN])('a weather distance of %s keeps the whole batch in metres', v => {
  const a = wall(), b = wall(), raw = b.attributes.aRun!;
  raw.setY(2, v);
  expect(fitsRain([{ part: a }, { part: b }])).toBe(false);
  expect(b.attributes.aRun).toBe(raw);
  expect(a.attributes.aRun!.array).toBeInstanceOf(Float32Array);
  a.dispose(); b.dispose();
});

test('an extrapolated corner keeps its sign through interpolation at the dry line', () => {
  const part = wall(), raw = part.attributes.aRun!;
  raw.setXY(0, -5.535, 60);
  raw.setXY(1, -3.1999984, 0);
  raw.setXY(2, 3.2, 2.8);
  expect(fitsRain([{ part }])).toBe(false);
  expect(fitsRain([{ part, projected: true }])).toBe(true);
  rainCopy(part, () => {
    const packed = part.attributes.aRun!;
    expect(packed.array[0]).toBe(0);
    expect(packed.array[1]).toBe(65535);
    const at = (t: number) => ((1 - t) * packed.getX(1) + t * packed.getX(2)) * RAIN_METRES - RAIN_OFFSET;
    for (const t of [0, .25, .5, .75, 1])
      expect(Math.abs(at(t) - ((1 - t) * raw.getX(1) + t * raw.getX(2)))).toBeLessThanOrEqual(.0005);
    expect(at(.25)).toBeLessThan(0);
  });
  for (const edge of [-5.53501, -8.100012, 60.00001, NaN, Infinity, -Infinity]) {
    raw.setX(0, edge);
    expect(fitsRain([{ part, projected: true }])).toBe(false);
  }
  part.dispose();
});

interface Tile {
  geometry: THREE.BufferGeometry;
  puts(data: { geometry: THREE.BufferGeometry; levels: { from: number }[] }): (start: number, count: number) => void;
}

test.each(['phone', 'new corner', 'projected', 'overshoot', 'desktop'])('the two wall tiles keep their ranges during a live handover on %s', async tier => {
  const phone = tier !== 'desktop', skin = new THREE.MeshBasicMaterial(), packedSkin = new THREE.MeshBasicMaterial();
  const sent = { add() {}, shares() {} };
  const dress = Object.create(Dress.prototype) as {
    make(look: object, slowly: boolean, own: { dispose(): void }[], moves: unknown[], tiles: Tile[]): Promise<THREE.Group>;
  };
  Object.assign(dress, { city: { phone, wear: {} }, skin, packedSkin, sent });
  const block = () => {
    const s = new Shape();
    s.quad([0, 0, 1], [1, 0, 1], [1, 3, 1], [0, 3, 1], { scan: 'plain' });
    return s;
  };
  const own: { dispose(): void }[] = [], tiles: Tile[] = [];
  const group = await dress.make({ look: { shapes: { first: block(), second: block() } } }, false, own, [], tiles);
  const batches = () => {
    const list: THREE.BatchedMesh[] = [];
    group.traverse(o => { if (o instanceof THREE.BatchedMesh) list.push(o); });
    return list;
  };
  expect(tiles).toHaveLength(2);
  expect(batches()).toHaveLength(1);
  const original = batches()[0]!;
  let retired = 0;
  original.geometry.addEventListener('dispose', () => { retired++; });
  expect(original.material).toBe(phone ? packedSkin : skin);
  const copies = tiles.map(t => t.geometry.clone());
  expect(copies[0]!.attributes.aRun!.array).toBeInstanceOf(Float32Array);
  const levels = [{ from: tier === 'projected' || tier === 'overshoot' ? 24 : 0 }];
  if (tier === 'new corner' || tier === 'projected') copies[1]!.attributes.aRun!.setX(2, -1);
  if (tier === 'overshoot') copies[1]!.attributes.aRun!.setX(2, -8.100012);
  const first = tiles[0]!.puts({ geometry: copies[0]!, levels });
  first(0, 3);
  expect(retired).toBe(0);
  expect(batches()).toHaveLength(phone ? 1 : 2);
  if (phone) expect(batches()[0]).toBe(original);
  const second = tiles[1]!.puts({ geometry: copies[1]!, levels });
  first(0, 6); second(0, 3);
  const after = batches();
  expect(retired).toBe(1);
  expect(after).toHaveLength(1);
  for (const mesh of after) {
    expect(mesh).not.toBe(original);
    mesh.geometry.addEventListener('dispose', () => { retired++; });
    expect(mesh.unusedVertexCount).toBe(0);
    expect(mesh.geometry.attributes.position!.count).toBe(8);
    expect(mesh.geometry.index!.count).toBe(phone ? 12 : 22);
    expect(mesh.geometry.index!.array).toBeInstanceOf(Uint16Array);
    const packed = tier === 'phone' || tier === 'projected';
    expect(mesh.material).toBe(packed ? packedSkin : skin);
    const runs = mesh.geometry.attributes.aRun!;
    expect(runs.array).toBeInstanceOf(packed ? Uint16Array : Float32Array);
    if (tier === 'new corner') expect(runs.getX(6)).toBe(-1);
    if (tier === 'overshoot') expect(runs.getX(6)).toBe(Math.fround(-8.100012));
    if (tier === 'projected') expect(runs.getX(6) * RAIN_METRES - RAIN_OFFSET).toBeCloseTo(-1, 6);
  }
  for (const set of own) set.dispose();
  expect(retired).toBe(2);
  expect(batches()).toHaveLength(0);
  skin.dispose(); packedSkin.dispose();
});

test('a returning desktop tile never widens a pair of short index sets', () => {
  const later = { vertices: 40_000, indices: 60_000 };
  const now = { vertices: 25_535, indices: 72_000, raw: 40_000 };
  expect(orderedWallRoom(later, now)).toEqual({ vertices: 65_535, indices: 228_000 });
  expect(orderedWallRoom(later, { ...now, vertices: 25_536 })).toEqual({ vertices: 40_000, indices: 156_000 });
});

test('a large returning tile and a very long list leave the initial reservation bounded', () => {
  const later = { vertices: 120_000, indices: 180_000 };
  expect(orderedWallRoom(later, { vertices: 100_000, indices: 150_000, raw: 150_000 }))
    .toEqual({ vertices: 120_000, indices: 468_000 });
  expect(orderedWallRoom(later, { vertices: 20_000, indices: 450_000, raw: 120_000 }))
    .toEqual({ vertices: 120_000, indices: 468_000 });
  const last = { vertices: 13_000, indices: 331_000, raw: 28_000 };
  expect(orderedWallRoom({ vertices: 1000, indices: 1600 }, last)).toEqual({ vertices: 13_000, indices: 331_000 });
  expect(orderedWallRoom({ vertices: 0, indices: 0 }, last)).toEqual({ vertices: 13_000, indices: 331_000 });
});

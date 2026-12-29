import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { geometry, type Head, type HeadFile } from '../../src/faces/file';
import { coarse, FAR, farForm } from '../../src/hero/far';
import { Geo } from '../../src/hero/geo';
import { create } from '../../src/hero/hero';
import { roleOf } from '../../src/yard/bodies';

test('four bone addresses stay exact across the byte boundary', () => {
  for (const n of [254, 255, 256, 65535]) {
    const geo = new Geo();
    geo.si.push(n, 4, 2, 1);
    const at = geo.toGeometry().getAttribute('skinIndex');
    expect(at.normalized).toBe(false);
    expect([at.getX(0), at.getY(0), at.getZ(0), at.getW(0)]).toEqual(geo.si);
    expect(at).toBeInstanceOf(THREE.InterleavedBufferAttribute);
    expect(at.array.byteLength).toBe(n > 255 ? 8 : 4);
  }
});

for (const tier of ['npc', 'npcPhone'] as const) test(tier + ' keeps the same joints bent and the same triangle order', () => {
  const role = roleOf('shield', 1);
  const body = create(role.params, role.seed, tier, { outfit: role.outfit, face: new THREE.Texture() });
  body.skeleton.bones.forEach((bone, i) => bone.rotation.set(Math.sin(i) * 1.5, Math.cos(i), i % 3 * .7));
  body.group.updateMatrixWorld(true);
  const raw = new Map<THREE.BufferGeometry, number[]>();
  for (const mesh of body.meshes as THREE.SkinnedMesh[]) {
    const g = mesh.geometry, index = g.getAttribute('skinIndex');
    if (!index || !mesh.isSkinnedMesh) continue;
    const skinned = () => {
      const out = [];
      for (let i = 0; i < index.count; i += 17) {
        const p = new THREE.Vector3().fromBufferAttribute(g.getAttribute('position'), i);
        out.push(...mesh.applyBoneTransform(i, p).toArray());
      }
      return out;
    };
    const actual = skinned();
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(index.array, 4));
    expect(actual).toEqual(skinned());
    expect(actual.every(Number.isFinite)).toBe(true);
    g.setAttribute('skinIndex', index);
    const head = mesh.name === 'head' || mesh.name === 'eyeShade';
    raw.set(g, [...g.index!.array, ...coarse(g, head ? FAR.head : FAR.cell, head)]);
    expect(index.array.byteLength).toBe(index.count * 4);
  }
  expect(raw.size).toBeGreaterThan(1);
  farForm(body);
  for (const [g, expected] of raw) {
    expect(g.index!.array).toBeInstanceOf(Uint16Array);
    const got = g.index!.array;
    expect(got.length).toBe(expected.length);
    expect(got.every((v, i) => expected[i] === v)).toBe(true);
  }
}, 10000);

for (const name of ['hair', 'hair play', 'hair far']) test('the Rail King keeps every ' + name + ' value through the shader input', () => {
  const path = resolve(import.meta.dirname, '../../src/faces/heads/rail-king');
  const file: HeadFile = JSON.parse(readFileSync(resolve(path, 'head.json'), 'utf8'));
  const data = Object.fromEntries(['close', 'play', 'far', 'hair'].map(key =>
    [key, Uint8Array.from(readFileSync(resolve(path, key + '.bin'))).buffer]));
  const piece = file.parts[name]!, source = data[piece.file]!;
  const g = geometry({ file, data } as unknown as Head, name, false);
  const strip = new Uint8Array(source, ...piece.strip!), tangent = new Int8Array(source, ...piece.along!);
  const bones = new Uint8Array(source, ...piece.bone!), share = new Uint8Array(source, ...piece.share!);
  const attribute = (id: string, expected: (vertex: number, channel: number) => number) => {
    const a = g.getAttribute(id);
    expect(a.count).toBe(piece.points);
    let bad = 0;
    for (let v = 0; v < a.count; v++) for (let c = 0; c < 4; c++)
      if (Math.fround(a.getComponent(v, c)) !== Math.fround(expected(v, c))) bad++;
    expect(bad, id).toBe(0);
    expect(a.array.byteLength, id).toBe(a.count * 4);
  };
  attribute('strip', (v, c) => strip[v * 4 + c]! / 255);
  attribute('tangent', (v, c) => c === 3 ? 1 : tangent[v * 3 + c]! / 127);
  attribute('skinIndex', (v, c) => c < 2 ? bones[v * 2 + c]! + 1 : 0);
  attribute('skinWeight', (v, c) => c === 0 ? 1 - share[v]! / 255 : c === 1 ? share[v]! / 255 : 0);
});

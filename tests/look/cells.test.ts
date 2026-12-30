// A tile that gets thinner is still the same thing: whole at first, then in order, and it draws less the farther off it is.
import { expect, test } from 'vitest';
import * as THREE from 'three/webgpu';
import { SharedMeshes } from '../../src/draw/shared';
import { tilesOf } from '../../src/draw/tiles';
import { dearest, whole, wholeCopy } from '../../src/look/far/cells';
import { inOrder, range, ready } from '../../src/look/far/hand-over';
import { Shape } from '../../src/look/parts/shape';

const row = (): Shape => { const s = new Shape(); for (let x = 2; x < 60; x += 6) { s.box([x, 0, 0], [x + 3, 3, 3], { scan: 'plain', tint: [1, 1, 1] }); s.tube([[x, 0, 5], [x, 4, 5]], .01, { scan: 'plain', tint: [1, 1, 1] }, 8); } return s; };
const info = (s: SharedMeshes): { start: number; count: number } => (s.group.children[0] as unknown as { _geometryInfo: { start: number; count: number }[] })._geometryInfo[0]!;

test('a tile that is not in order yet never gets thin, and has the same attributes as one that is', async () => {
  await ready(); const [tile] = tilesOf(row().build(), 32), o = inOrder(tile!), far = whole(tile!).attributes.aFar!;
  for (let i = 0; i < far.count; i++) expect([far.getX(i), far.getY(i), far.getZ(i), far.getW(i)]).toEqual([0, 0, 0, 1]);
  const kinds = (g: THREE.BufferGeometry): string[] => Object.entries(g.attributes).map(([n, a]) => `${n} ${a.itemSize} ${a.normalized} ${a.array.constructor.name}`).sort(); expect(kinds(o.geometry)).toEqual(kinds(tile!));
});
test('a shared mesh can draw a part of a piece, and all of it again', async () => {
  await ready(); const [o] = tilesOf(row().build(), 16).map((g) => inOrder(g)), shared = new SharedMeshes(new THREE.MeshBasicMaterial(), { vertices: 64, indices: 64 }); shared.add('a', o!.geometry, new THREE.Matrix4());
  const is = info(shared), all = is.count, near = range(o!, 0), far = range(o!, 60);
  shared.part('a', ...far); expect(is.start).toBe(far[0]); expect(is.count).toBe(far[1]); expect(far[1]).toBeLessThan(near[1]); shared.part('a', ...near); expect(is.count).toBe(near[1]); expect(near[1]).toBeLessThanOrEqual(all);
});
test('a waiting wall keeps its source for the worker with only the batch holding full-detail flags', () => {
  const tile = tilesOf(row().build(), 32)[0]!, before = { ...tile.attributes }, shared = new SharedMeshes(new THREE.MeshBasicMaterial(), { vertices: 64, indices: 64 });
  wholeCopy(tile, () => shared.add('wall', tile, new THREE.Matrix4()));
  expect(tile.attributes).toEqual(before);
  const far = shared.full()[0]!.attributes.aFar!;
  expect(far.normalized).toBe(true);
  expect(far.array.slice(0, tile.attributes.position!.count * 4)).toEqual(whole(tile).attributes.aFar!.array);
  const own = tile.attributes.aFar;
  expect(() => wholeCopy(tile, () => { throw new Error('interrupted'); })).toThrow('interrupted');
  expect(tile.attributes.aFar).toBe(own);
  shared.dispose();
});
test('of the tiles that wait, the one comes first that saves the most from where he stands', () => {
  const at = (x: number, triangles: number, seen = true) => ({ low: [x, 0, 0], high: [x + 10, 10, 10], triangles, seen }), near = (low: readonly number[]): number => Math.max(0, low[0]!);
  expect(dearest([], near)).toBe(-1); expect(dearest([at(0, 90_000), at(30, 20_000), at(150, 40_000)], near)).toBe(2);
  expect(dearest([at(30, 60_000), at(150, 20_000)], near)).toBe(0); expect(dearest([at(150, 90_000, false), at(150, 20_000)], near)).toBe(1); expect(dearest([at(0, 5), at(5, 9)], near)).toBe(0);
});

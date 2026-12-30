// A street cut into tiles: no triangle is lost or moved, each tile keeps to its place, and what is small stays whole.
import * as THREE from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import { finely, tilesOf } from '../../src/draw/tiles';

/** a strip of `n` squares of 1 m along x, with a normal in bytes as the leaves have it */
function strip(n: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), p: number[] = [], normal: number[] = [], index: number[] = [];
  for (let i = 0; i <= n; i++) for (const z of [0, 1]) { p.push(i, i * .1, z); normal.push(0, 127, i % 100, 0); }
  for (let i = 0; i < n; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(normal), 4, true)); g.setIndex(index); return g;
}
const triangles = (g: THREE.BufferGeometry): string[] => { const { position: at, normal } = g.attributes, i = g.index!.array, out: string[] = []; for (let t = 0; t < i.length; t += 3) out.push([0, 1, 2].map((k) => { const v = i[t + k]!; return [at!.getX(v), at!.getY(v), at!.getZ(v), normal!.array[v * 4 + 2]].map((q) => q!.toFixed(3)).join(); }).join(' ')); return out; };

test('every triangle is in one tile and one only, with its own corners', () => {
  const whole = strip(95), tiles = tilesOf(whole, 20); expect(tiles.length).toBe(5);
  expect(tiles.flatMap(triangles).sort()).toEqual(triangles(whole).sort());
});
test('a tile is no larger than it should be, and keeps the kind of its numbers', () => {
  for (const t of tilesOf(strip(95), 20)) { t.computeBoundingBox(); expect(t.boundingBox!.max.x - t.boundingBox!.min.x).toBeLessThanOrEqual(21); expect(t.attributes.normal!.array).toBeInstanceOf(Int8Array); expect(t.attributes.normal!.normalized).toBe(true); }
});
test('what fits into one tile comes back as it is', () => { const g = strip(8); expect(tilesOf(g, 20)[0]).toBe(g); });
test('is not cut in two because it lies across the zero of the world, or is a little larger than one tile', () => {
  const g = strip(28); g.translate(-14, 0, 0); expect(tilesOf(g, 20)).toEqual([g]); expect(tilesOf(strip(31), 20).length).toBe(2);
});
test('only what is full of triangles is cut finer, and nothing is lost', () => {
  const whole = strip(95), as = tilesOf(whole, 48), fine = finely(whole, 48, { most: 90, fine: 12 }); expect(finely(whole, 48, { most: 100, fine: 12 }).length).toBe(as.length);
  expect(as.length).toBe(2); expect(fine.length).toBe(8); expect(fine.flatMap(triangles).sort()).toEqual(triangles(whole).sort());
});
test('a dense street copies attributes only into the final tiles, preserving both rounds of cuts', () => {
  const whole = strip(95), byHand = tilesOf(whole, 48).flatMap((g) => tilesOf(g, 12));
  const indices = vi.spyOn(THREE.BufferGeometry.prototype, 'setIndex');
  try {
    const tiles = finely(whole, 48, { most: 90, fine: 12 });
    expect(tiles.map(triangles)).toEqual(byHand.map(triangles));
    expect(indices).toHaveBeenCalledTimes(tiles.length);
  } finally { indices.mockRestore(); }
});
test('long structural panels stay together outside a tile of small fittings along any axis', () => {
  for (const whole of [strip(8), strip(8).rotateY(Math.PI / 2), strip(8).rotateZ(Math.PI / 2)]) {
    const fittings = triangles(whole);
    whole.setIndex([...whole.index!.array, 0, 1, 16, 1, 17, 16]);
    const blocks = finely(whole, 32, { most: 50, fine: 16, span: 6 });
    expect(blocks.map((q) => q.index!.count / 3)).toEqual([16, 2]);
    expect(triangles(blocks[0]!)).toEqual(fittings);
    expect(blocks.flatMap(triangles)).toEqual(triangles(whole));
    expect(finely(blocks[1]!, 32, { most: 50, fine: 16, span: 6 })[0]).toBe(blocks[1]);
  }
});
test('the extra split is reserved for the single busiest section of a street', () => {
  const whole = strip(95), index = whole.index!.array;
  whole.setIndex([...index, ...index.slice(0, 72)]);
  const tiles = finely(whole, 48, { most: 90, fine: 24, packed: { most: 100, fine: 12 } });
  expect(tiles).toHaveLength(6);
  expect(tiles.flatMap(triangles).sort()).toEqual(triangles(whole).sort());
});

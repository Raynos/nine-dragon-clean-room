import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { roomFor, SharedMeshes } from '../../src/draw/shared';
import { empties } from '../../src/draw/uploaded';

const at = (x: number) => new THREE.Matrix4().makeTranslation(x, 0, 0);
const box = (wide: number, cuts = 1) => new THREE.BoxGeometry(wide, 1, 1, cuts, cuts, cuts);
const meshes = (s: SharedMeshes) => s.group.children as THREE.BatchedMesh[];

/** what the graphics chip would be told to draw for one piece: its corners, found through the shared index */
function drawn(s: SharedMeshes, instance = 0): number[] {
  const [mesh] = meshes(s), range = mesh.getGeometryRangeAt(mesh.getGeometryIdAt(instance))!, p = mesh.geometry.attributes.position, xs: number[] = [];
  for (let i = range.start; i < range.start + range.count; i++) xs.push(p.getX(mesh.geometry.index!.getX(i)));
  return [Math.min(...xs), Math.max(...xs), range.count];
}

it('omits empty ranges from batched draws and restores their individual visibility', () => {
  const s = new SharedMeshes(new THREE.MeshBasicMaterial()), g = box(2);
  s.add('floor', g, at(0)); s.add('door', g, at(2));
  const [mesh] = meshes(s);
  s.part('floor', 0, 0);
  expect(mesh.getVisibleAt(0)).toBe(false);
  expect(mesh.getVisibleAt(1)).toBe(true);
  s.show('floor', true);
  expect(mesh.getVisibleAt(0)).toBe(false);
  s.part('floor', 0, 12);
  expect(mesh.getVisibleAt(0)).toBe(true);
  expect(drawn(s)[2]).toBe(12);
  s.show('floor', false);
  s.part('floor', 0, 0); s.part('floor', 0, 6);
  expect(mesh.getVisibleAt(0)).toBe(false);
  s.show('floor', true);
  const restore = s.without(() => true);
  s.only('floor', g.index!.array, []);
  s.only('floor', g.index!.array, [[0, 6]]);
  expect(mesh.getVisibleAt(0)).toBe(false);
  restore();
  expect(mesh.getVisibleAt(0)).toBe(true);
  s.only('floor', g.index!.array, []);
  expect(mesh.getVisibleAt(0)).toBe(false);
  s.only('floor', g.index!.array, [[6, 12]]);
  expect(mesh.getVisibleAt(0)).toBe(true);
});

it('keeps every piece whole while others come and go', () => {
  const s = new SharedMeshes(new THREE.MeshBasicMaterial());
  s.add('a', box(2), at(0)); s.add('b', box(4), at(10)); s.add('c', box(6), at(20));
  expect(drawn(s, 1)).toEqual([-2, 2, 36]);
  s.remove('b'); s.add('d', box(8), at(30));
  expect(drawn(s, 0)).toEqual([-1, 1, 36]);
  expect(drawn(s, 1)).toEqual([-4, 4, 36]);
  expect(drawn(s, 2)).toEqual([-3, 3, 36]);
  expect(s.stats).toMatchObject({ sets: 1, pieces: 3, holes: 0 });
});

it('streams cells for hours in the same buffers', () => {
  const s = new SharedMeshes(new THREE.MeshBasicMaterial(), { vertices: 40_000, indices: 60_000, pieces: 64 });
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 30; n++) s.add(`cell ${n}`, box(1, 1 + Math.floor(rnd() * 6)), at(n));
  let most = 0;
  for (let n = 30; n < 5000; n++) { s.remove(`cell ${n - 30}`); s.add(`cell ${n}`, box(1, 1 + Math.floor(rnd() * 6)), at(n)); most = Math.max(most, s.stats.sets); }
  expect(s.stats.pieces).toBe(30);
  expect(most).toBe(1);

  // the known broken way: three's own delete leaves each hole empty, and the same buffers are soon full
  const bare = new THREE.BatchedMesh(64, 40_000, 60_000, new THREE.MeshBasicMaterial());
  expect(() => { for (let n = 0; n < 5000; n++) { const g = bare.addGeometry(box(1, 3)); bare.addInstance(g); bare.deleteGeometry(g); } }).toThrow(/exceeds/);
});

it('opens more buffers when one set is full, and gives a very large piece its own', () => {
  const s = new SharedMeshes(new THREE.MeshBasicMaterial(), { vertices: 200, indices: 200, pieces: 8 });
  for (let n = 0; n < 5; n++) s.add(`${n}`, box(1), at(n));
  expect(s.stats.sets).toBe(2);
  s.add('huge', box(1, 12), at(0));
  expect(s.stats).toMatchObject({ sets: 3, pieces: 6 });
});

it('has its own name, or its material\'s', () => {
  const m = new THREE.MeshBasicMaterial(), called = (o?: { name: string }): string => new SharedMeshes(m, o).group.name; expect(called()).toBe('Shared • no name'); m.name = 'wall'; expect(called()).toBe('Shared • wall'); expect(called({ name: 'the city, far' })).toBe('Shared • the city, far');
});

it('is not drawn when empty, and says when a piece is not there', () => {
  const s = new SharedMeshes(new THREE.MeshBasicMaterial());
  s.add('a', box(1), at(0)); s.remove('a');
  expect(meshes(s)[0].visible).toBe(false);
  expect(() => s.move('a', at(1))).toThrow('no shared mesh called a');
  expect(roomFor(1)).toBe(64); expect(roomFor(1000)).toBeGreaterThanOrEqual(1000);
});

it('keeps all four parts of a normal, and refuses data that would send the whole buffer each time', () => {
  const four = () => { const g = box(1), n = g.attributes.normal.count, d = new Int8Array(n * 4).map((_, i) => (i % 4 === 3 ? 2 : 127)); return g.setAttribute('normal', new THREE.BufferAttribute(d, 4, true)); };
  const s = new SharedMeshes(new THREE.MeshBasicMaterial()); s.add('a', four(), at(0));
  const { normal } = meshes(s)[0].geometry.attributes;
  expect([normal.itemSize, normal.normalized, normal.array[3], normal.array[7]]).toEqual([4, true, 2, 2]);
  const odd = box(1).setAttribute('normal', new THREE.BufferAttribute(new Int8Array(24 * 3), 3, true));
  expect(() => new SharedMeshes(new THREE.MeshBasicMaterial()).add('b', odd, at(0))).toThrow('4 bytes a corner');
});

it('knows where it lies from its pieces, so that three never goes through all its corners in the middle of a picture', () => {
  const s = new SharedMeshes(new THREE.MeshBasicMaterial()), far = box(4).translate(100, 0, 0); s.add('a', box(2), at(0)); const [{ geometry: g }] = meshes(s); expect(g.boundingSphere!.center.x).toBeCloseTo(0); s.add('b', far, at(0));
  const ball = g.boundingSphere!; expect(ball.center.x).toBeGreaterThan(45); expect(ball.center.x).toBeLessThan(55); for (const x of [-1, 102]) expect(ball.containsPoint(new THREE.Vector3(x, 0.5, 0.5))).toBe(true);
});

it('lets a piece that was put in unseen take the place of another in one go', () => {
  const s = new SharedMeshes(new THREE.MeshBasicMaterial()); s.add('a', box(2), at(0)); s.add('next a', box(6), at(0)); s.show('next a', false); const [mesh] = meshes(s); expect([mesh.getVisibleAt(0), mesh.getVisibleAt(1)]).toEqual([true, false]);
  s.become('next a', 'a'); expect(s.has('next a')).toBe(false); expect(s.stats).toMatchObject({ pieces: 1, holes: 1 }); expect(mesh.getVisibleAt(1)).toBe(true); expect(drawn(s, 1)).toEqual([-3, 3, 36]);
});

it('still knows where its pieces are, and moves, hides and drops them, once the page has given up its corners', () => {
  const bare = (wide: number): THREE.BufferGeometry => { const g = box(wide); g.boundingBox = null; return g; }, s = new SharedMeshes(new THREE.MeshBasicMaterial()); s.add('a', bare(2), at(0)); s.add('b', bare(4), at(50));
  const all = s.full(); expect(all).toHaveLength(1); for (const g of all) empties(g); expect(s.stats.bytes).toBeLessThan(100);
  const [mesh] = meshes(s), b = new THREE.Box3(); expect(mesh.getBoundingBoxAt(mesh.getGeometryIdAt(1), b)!.max.x).toBe(2);
  const back = s.without((x) => x.min.x > 40); expect([mesh.getVisibleAt(0), mesh.getVisibleAt(1)]).toEqual([true, false]); back(); expect(mesh.getVisibleAt(1)).toBe(true);
  s.move('a', at(5)); s.part('b', 0, 6); s.remove('a'); expect(s.stats.pieces).toBe(1); s.dispose();
});

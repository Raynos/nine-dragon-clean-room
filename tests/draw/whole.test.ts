import * as THREE from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import { inOrder, Whole, moves } from '../../src/draw/whole';
import type { CellId } from '../../src/core/space';
import { FarView } from '../../src/far/far';

const box = (): THREE.BufferGeometry => new THREE.BoxGeometry(2, 2, 2), ROOM = { vertices: 48, indices: 2000 };
/** boxes in a row along x, 10 m apart, with a lens that looks at them from the front */
const row = (n: number): { w: Whole; draws(x: number, wide: number): number[][] } => {
  const w = new Whole(new THREE.MeshBasicMaterial(), new Map(Array.from({ length: n }, (_, i) => [`${i}`, ROOM])), 'row'); for (let i = 0; i < n; i++) w.add(`${i}`, box(), [i * 10, 0, 0]);
  return { w, draws(x, wide) {
    const c = new THREE.OrthographicCamera(-wide, wide, 5, -5, 0.1, 100); c.position.set(x, 0, 50); c.updateMatrixWorld(); c.updateProjectionMatrix(); w.mesh._updateDrawParameters(c);
    const m = w.mesh as unknown as { _mergedDrawStarts: Int32Array; _mergedDrawCounts: Int32Array }; return Array.from({ length: w.mesh.draws }, (_, i) => [m._mergedDrawStarts[i]! / 4 / ROOM.indices, m._mergedDrawCounts[i]! / ROOM.indices]);
  } };
};

it('rejects a high lintel beyond the frame even when its sphere covers the eye', () => {
  const { w, draws } = row(1);
  const lintel = () => new THREE.BoxGeometry(76, .3, 1);
  w.add('0', lintel(), [0, 8, 0]);
  expect(draws(0, 8)).toEqual([]);
  w.add('0', lintel(), [0, 5.05, 0]);
  expect(draws(0, 8)).toEqual([[0, 1]]);
  w.add('0', lintel(), [0, -6, 0]);
  expect(draws(0, 8)).toEqual([]);
  w.dispose();
});

it('keeps the empty skyline out of shader preparation until its first cell supplies the vertex layout', () => {
  const w = new Whole(new THREE.MeshBasicMaterial(), new Map([['first', ROOM], ['second', ROOM]]), 'skyline');
  expect(w.mesh.geometry.attributes.position).toBeUndefined();
  expect(w.mesh.visible).toBe(false);
  w.add('first', box(), [0, 0, 0]);
  expect(w.mesh.geometry.attributes.position).toBeDefined();
  expect(w.mesh.visible).toBe(true);
  w.mesh.visible = false;
  w.add('second', box(), [10, 0, 0]);
  expect(w.mesh.visible).toBe(false);
  w.dispose();
});

it('gives the renderer a centre for sorting before the first picture and keeps it around replacements', () => {
  const w = new Whole(new THREE.MeshBasicMaterial(), new Map([['east', ROOM], ['west', ROOM]]), 'skyline');
  const g = w.mesh.geometry;
  w.add('east', box(), [30, 0, 0]);
  expect(g.boundingSphere?.containsPoint(new THREE.Vector3(31, 0, 0))).toBe(true);
  w.add('west', box(), [-30, 0, 0]);
  expect(g.boundingSphere?.center.x).toBe(0);
  w.add('west', box(), [-80, 0, 0]);
  expect(g.boundingSphere?.containsPoint(new THREE.Vector3(-81, 0, 0))).toBe(true);
  expect(g.boundingSphere?.containsPoint(new THREE.Vector3(31, 0, 0))).toBe(true);
  expect(w.mesh.slots[1]!.ball.radius).toBeCloseTo(Math.sqrt(3));
  w.dispose();
});

it('pieces side by side are one draw, and one that is hidden is never drawn', () => {
  const { w, draws } = row(8); expect(draws(35, 100)).toEqual([[0, 8]]); expect(draws(35, 17)).toEqual([[2, 4]]);
  w.show('3', false); expect(draws(35, 100)).toEqual([[0, 3], [4, 4]]); w.show('3', true); w.remove('7'); expect(draws(35, 100)).toEqual([[0, 7]]);
  expect(draws(500, 10)).toEqual([]);
});

it('a small piece out of view is drawn along, a hidden one or a large gap is not', () => {
  const { w, draws } = row(6); w.add('2', box(), [20, 900, 0]); expect(draws(25, 100)).toEqual([[0, 6]]);
  w.add('3', box(), [30, 900, 0]); expect(draws(25, 100)).toEqual([[0, 2], [4, 2]]); // (two of them are more than is worth it)
  w.add('3', box(), [30, 0, 0]); w.show('2', false); expect(draws(25, 100)).toEqual([[0, 2], [3, 3]]);
});

it('gives up the page\'s copy when all is on the chip, and writes a new piece straight there', () => {
  const { w } = row(3), g = w.mesh.geometry, all = [g.index!, ...Object.values(g.attributes)] as THREE.BufferAttribute[], sent: { to: unknown; at: number; from: THREE.TypedArray }[] = [], there = new Set<object>();
  const chip = { backend: { isWebGPUBackend: true, device: { queue: { writeBuffer: (to: unknown, at: number, from: THREE.TypedArray) => { sent.push({ to, at, from }); } } }, get: (a: object) => ({ buffer: a }) }, _attributes: { has: (a: object) => there.has(a), get: (a: object) => ({ version: (a as THREE.BufferAttribute).version }) } };
  expect(w.tick(chip)).toBe(false); expect(g.index!.array.length).toBe(6000); for (const a of all) there.add(a); expect(w.tick(chip)).toBe(true); expect(all.every((a) => a.array.length === 0)).toBe(true); expect(g.index!.array).toBeInstanceOf(Uint32Array);
  w.add('1', new THREE.BoxGeometry(4, 2, 2), [10, 0, 0]); const index = sent.find((s) => s.to === g.index)!, place = sent.find((s) => s.to === g.attributes.position)!;
  expect(place.at).toBe(48 * 3 * 4); expect(Math.max(...(place.from as Float32Array).filter((_, i) => i < 72 && i % 3 === 0))).toBe(12); expect(index.at).toBe(2000 * 4); expect(index.from.length).toBe(2000);
  expect([...index.from].slice(0, 36)).toEqual([...new THREE.BoxGeometry().index!.array].map((i) => i + 48)); expect([...index.from].slice(36).every((i) => i === 48)).toBe(true);
  expect(() => w.add('9', box(), [0, 0, 0])).toThrow('no room');
});

it('a piece with nothing in it takes no draw, and no room is asked for it', () => {
  const none = (): THREE.BufferGeometry => { const g = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2]] as const) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(0), k)); return g.setIndex(new THREE.BufferAttribute(new Uint32Array(0), 1)); };
  const { w, draws } = row(3); w.add('1', none(), [10, 0, 0]); expect(draws(10, 100)).toEqual([[0, 1], [2, 1]]); w.add('1', box(), [10, 0, 0]); expect(draws(10, 100)).toEqual([[0, 3]]); expect(() => w.add('nobody', none(), [0, 0, 0])).not.toThrow();
});

it('cells near each other are near each other in the list', () => {
  const ids = Array.from({ length: 64 }, (_, n) => `${n >> 4},${(n >> 2) & 3},${n & 3}`), list = inOrder(ids); expect(new Set(list).size).toBe(64);
  expect(new Set(list.slice(0, 8))).toEqual(new Set(ids.filter((id) => id.split(',').every((v) => +v < 2))));
});

it('the view from afar makes every cell once, near ones hidden, and forgets none', () => {
  const ids: CellId[] = ['0,0,0', '1,0,0', '2,0,0', '3,0,0', '4,0,0'], on = new Map<string, boolean>(), made: string[] = [];
  const v = new FarView<number>({ ids, all: true, make: (id) => { made.push(id); return 1; } }, { add: (id) => { on.set(id, true); }, remove: (id) => { on.set(id, false); }, show: (id, yes) => { on.set(id, yes); } });
  v.isNear('1,0,0', true); const at = { x: 0, y: 0, z: 0 }; expect(v.counts.missing).toBe(ids.length); for (let n = 0; n < 5; n++) v.look(at); expect(made).toEqual(ids); expect(v.counts.missing).toBe(0);
  expect(on.get('1,0,0')).toBe(false); expect(on.get('2,0,0')).toBe(true); v.isNear('1,0,0', false); expect(on.get('1,0,0')).toBe(true); expect(made.length).toBe(5);
  v.again('3,0,0'); expect(on.get('3,0,0')).toBe(false); v.look(at); expect(on.get('3,0,0')).toBe(true); expect(made.length).toBe(6);
});

it('moves a piece as three.js does, slopes and all', () => {
  const a = new THREE.SphereGeometry(2, 9, 7), b = a.clone(); a.translate(12.5, -300.25, 7); b.computeBoundingBox(); moves(b, [12.5, -300.25, 7]);
  expect([...b.attributes.position!.array]).toEqual([...a.attributes.position!.array]); a.attributes.normal!.array.forEach((v, i) => { expect(b.attributes.normal!.array[i]).toBeCloseTo(v, 5); }); expect(b.boundingBox).toBeNull();
});

it('measures the translated corners directly and preserves both bounds exactly', () => {
  const { w } = row(1), g = box().rotateX(.25).rotateY(-.7), at = [345.2, 39.125, -531.39] as const;
  const expected = g.clone().translate(...at);
  expected.computeBoundingBox(); expected.computeBoundingSphere();
  const read = vi.spyOn(g.attributes.position!, 'getX');
  w.add('0', g, at);
  expect(w.mesh.getBoundingBoxAt(0, new THREE.Box3())).toEqual(expected.boundingBox);
  expect(w.mesh.getBoundingSphereAt(0, new THREE.Sphere())).toEqual(expected.boundingSphere);
  expect(read).not.toHaveBeenCalled();
  w.dispose();
});

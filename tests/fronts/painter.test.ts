// The painter of the fronts: whatever happens to a cell while it is near, its walls stand in every picture.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Box } from '../../src/fronts/around';
import { Maker } from '../../src/fronts/make';
import { CityFronts, packFronts } from '../../src/fronts/plain';
import type { Answer, Wish } from '../../src/fronts/worker';
import { Fronts } from '../../src/zone/city/painters/fronts';
import type { Part } from '../../src/zone/city/painted';

const house = (x: number): Box => ({ x, y: 26, z: 16, hx: 6, hy: 6.5, hz: 6, paint: { as: 64, tint: 1, pitch: 2.9 } }), houses = [house(10), house(40)], cell = '4,0,4', street: Box = { x: 26, y: 19.75, z: 26, hx: 30, hy: .25, hz: 4, paint: { as: 18, tint: 1 } };
const parts = (of: Box[]): never => of.map((b, no) => ({ no, kind: 'house', cell, x: b.x, y: b.y, z: b.z, tint: 0x9a8f7c, boxes: [b] })) as never;
/** the worker's part, answering when it is told to */
function rig(phone = false): { is: Fronts; scene: THREE.Scene; answers(): void } {
  const m = new Maker(new CityFronts(packFronts([...houses, street])), phone), late: Answer[] = [], scene = new THREE.Scene(), mat = new THREE.MeshBasicMaterial() as THREE.Material;
  const port = { onmessage: null as ((e: MessageEvent) => void) | null, onerror: null, terminate: () => undefined, postMessage: (w: Wish) => { if ('open' in w) return; if ('stands' in w) { m.stands(w.stands, w.houses); return; } late.push('eaves' in w ? { n: w.n, ms: 0, eaves: m.eaves(w.eaves) } : 'digs' in w ? { n: w.n, ms: 0, tiles: [] } : 'flat' in w ? { n: w.n, ms: 0, flat: m.flat(w.flat, w.at, w.rest) } : { n: w.n, ms: 0, made: 'far' in w ? m.far(w.far) : 'dug' in w ? m.dug(w.dug) : m.near(w.near) }); } };
  const is = new Fronts({ scene, phone, plain: mat, camera: new THREE.PerspectiveCamera(55, 1.6, .1, 600) } as never, '', { walls: mat, leaves: mat, washing: mat, awnings: mat, goods: mat }, mat, { solid: mat, bars: mat }, { atlas: { rect: () => [0, 0, 1, 1], get: () => [0, 0, 1, 1] } as never, mat }, port as never);
  return { is, scene, answers: () => { for (const data of late.splice(0)) port.onmessage?.({ data } as MessageEvent); } };
}
/** what of a mesh is drawn, and where it stands: of shared buffers each piece by itself, or holes and hidden pieces would count */
function drawnOf(q: THREE.Mesh): [from: number, count: number, m: THREE.Matrix4][] {
  const many = q as unknown as { isBatchedMesh?: boolean; _instanceInfo: { active: boolean; visible: boolean; geometryIndex: number }[]; _geometryInfo: { start: number; count: number }[]; getMatrixAt(i: number, m: THREE.Matrix4): THREE.Matrix4 };
  if (!many.isBatchedMesh) return [[0, q.geometry.index!.count, q.matrixWorld]];
  return many._instanceInfo.flatMap((n, i) => { if (!n.active || !n.visible) return []; const g = many._geometryInfo[n.geometryIndex]!; return [[g.start, g.count, many.getMatrixAt(i, new THREE.Matrix4()).premultiply(q.matrixWorld)] as [number, number, THREE.Matrix4]]; });
}
/** m² of upright wall seen from the street side (+z), of all that is in the scene */
function walls(scene: THREE.Scene, x: number): number {
  let sum = 0; const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3]; scene.updateMatrixWorld(true);
  scene.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh || !q.visible) return; const p = q.geometry.attributes.position!, i = q.geometry.index!; for (const [from, count, m] of drawnOf(q)) for (let k = from; k < from + count; k += 3) { [a, b, c].forEach((v, e) => v.fromBufferAttribute(p, i.getX(k + e)).applyMatrix4(m)); if (Math.abs((a.x + b.x + c.x) / 3 - x) > 6.2 || Math.min(a.z, b.z, c.z) < 21.9 || Math.max(a.z, b.z, c.z) > 22.004) continue; const n = b.clone().sub(a).cross(c.clone().sub(a)); if (n.z > 0) sum += n.z / 2; } });
  return sum;
}
// (less what the street hides at its foot)
const FULL = 12 * 13;

test('drop distant hardware exactly when detailed walls take its place and invalidate it when its block goes', () => {
  const { is, scene, answers } = rig(false);
  const hardware = scene.getObjectByName('Fronts • distant ledges') as THREE.Mesh<THREE.InstancedBufferGeometry>;
  const draw = () => is.draw(new THREE.Vector3(30, 28, 100));
  is.stands(cell, parts(houses));
  draw(); answers(); draw();
  const n = hardware.geometry.instanceCount;
  expect(n).toBeGreaterThan(0);
  is.near(cell, true); draw();
  expect(hardware.geometry.instanceCount).toBe(n);
  answers(); draw();
  expect(hardware.geometry.instanceCount).toBe(0);
  is.near(cell, false); draw();
  expect(hardware.geometry.instanceCount).toBe(n);
  is.stands(cell, []); draw();
  expect(hardware.geometry.instanceCount).toBe(0);
  is.end();
  expect(hardware.parent).toBeNull();
});

test('one empty draw keeps the temporary wall shader alive until the city leaves', () => {
  const { is, scene } = rig(true);
  is.stands(cell, parts(houses)); is.near(cell, true);
  const sample = scene.getObjectByName('fronts, plain layout') as THREE.Mesh;
  const flat = scene.getObjectByName('fronts, flat') as THREE.Mesh;
  expect(sample).toBeDefined();
  expect(sample.material).toBe(flat.material);
  expect(sample.receiveShadow).toBe(flat.receiveShadow);
  expect(Object.keys(sample.geometry.attributes)).toEqual(Object.keys(flat.geometry.attributes));
  expect(sample.geometry.drawRange.count).toBe(0);
  let releases = 0;
  sample.geometry.addEventListener('dispose', () => releases++);
  (sample.onAfterRender as () => void)();
  expect(sample.visible).toBe(false);
  is.near(cell, false);
  expect(releases).toBe(0);
  is.end();
  expect(releases).toBe(1);
});

test.each([false, true])('another room opening in the same cell leaves an unchanged street in place, phone %s', (phone) => {
  const { is, scene, answers } = rig(phone), batch: Part[] = parts(houses);
  is.stands(cell, batch); is.near(cell, true);
  answers(); is.draw(new THREE.Vector3(40, 22, 90));
  const street = scene.getObjectByName('fronts ' + cell);
  expect(street).toBeDefined();
  is.stands(cell, batch.slice());
  expect(scene.getObjectByName('fronts ' + cell) === street).toBe(true);
  is.stands(cell, batch.slice(1));
  expect(street!.parent).toBeNull();
  expect(walls(scene, 40)).toBeGreaterThan(0);
  is.end();
});

test.each(['ready', 'away'])('a temporary wall releases its geometry and renderer entries once the cell is %s', (where) => {
  const { is, scene, answers } = rig(true); is.stands(cell, parts(houses)); is.near(cell, true);
  const mesh = scene.getObjectByName('fronts, flat') as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  let buffers = 0, draws = 0, paint = 0;
  mesh.geometry.addEventListener('dispose', () => buffers++);
  (mesh as unknown as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () => draws++);
  mesh.material.addEventListener('dispose', () => paint++);
  if (where === 'ready') { answers(); is.draw(new THREE.Vector3(40, 22, 90)); } else is.near(cell, false);
  expect(mesh.parent).toBeNull();
  expect({ buffers, draws, paint }).toEqual({ buffers: 1, draws: 1, paint: 0 });
});

test('its walls stand before the worker has answered, and after', () => {
  const { is, scene, answers } = rig(); is.stands(cell, parts(houses)); is.near(cell, true); expect(walls(scene, 10)).toBeGreaterThan(FULL - 4); answers(); expect(walls(scene, 10)).toBeGreaterThan(FULL - 4); is.near(cell, false); expect(walls(scene, 10)).toBe(0);
});
test('a district opens and takes one house away: the other one stays', () => {
  const { is, scene, answers } = rig(); is.stands(cell, parts(houses)); is.near(cell, true); answers();
  is.stands(cell, parts([houses[1]!])); expect(walls(scene, 10)).toBe(0); expect(walls(scene, 40)).toBeGreaterThan(FULL - 4); answers(); expect(walls(scene, 10)).toBe(0); expect(walls(scene, 40)).toBeGreaterThan(FULL - 4);
  is.stands(cell, parts(houses)); expect(walls(scene, 10)).toBeGreaterThan(FULL - 4);
});
test.each([false, true])('walking up to it and away: never a picture without a wall, never two, phone %s', (phone) => {
  const { is, scene, answers } = rig(phone), eye = new THREE.Vector3(40, 22, 90); is.stands(cell, parts(houses)); is.near(cell, true); let near = 0;
  for (const z of [90, 60, 40, 30, 27, 25, 40, 90]) for (let k = 0; k < 30; k++) { eye.z = z; is.draw(eye); if (k % 3 === 0) answers(); const s = is.stats; near = Math.max(near, s.near); const w = walls(scene, 40); expect(w).toBeGreaterThan(FULL * .4); expect(w).toBeLessThan(FULL * 1.25); }
  expect(near).toBeGreaterThan(0); expect(is.stats.near).toBe(0); expect(walls(scene, 40)).toBeGreaterThan(FULL - 4);
});

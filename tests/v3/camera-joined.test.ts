// The last roof. The second cell starts at index 33. Behind first asks for
// its box after Whole has sent its lists and given up the page's copy.
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import { empties } from '../../src/draw/uploaded';
import { Whole } from '../../src/draw/whole';
import { Behind, bounds, type Asked } from '../../src/render/behind';

function cells() {
  const w = new Whole(new THREE.MeshBasicMaterial(), new Map([
    ['a', { vertices: 24, indices: 33 }], ['b', { vertices: 48, indices: 48 }], ['c', { vertices: 24, indices: 36 }],
  ]), 'roof');
  const first = new THREE.BoxGeometry();
  first.setIndex([0, 1, 2]);
  w.add('a', first, [-4, 0, -10]);
  w.add('b', new THREE.BoxGeometry(4, 2, 2), [1, 2, -10]);
  w.add('c', new THREE.BoxGeometry(), [5, 0, -10]);
  return w;
}

// The CPU test captures writes at the renderer boundary. The browser
// checks whether the depth pass stays in use with real WebGPU buffers.
function uploaded(w: Whole) {
  const writes: number[] = [];
  const sent = w.tick({
    _attributes: { has: () => true, get: (a: THREE.BufferAttribute) => ({ version: a.version }) },
    backend: { isWebGPUBackend: true, get: (a: object) => ({ buffer: a }),
      device: { queue: { writeBuffer: (_: unknown, offset: number) => writes.push(offset) } } },
  });
  expect(sent).toBe(true);
  expect(w.mesh.geometry.index!.array.length).toBe(0);
  expect(w.mesh.geometry.getAttribute('position').array.length).toBe(0);
  return writes;
}

const request = (): Asked & { of: unknown } => ({ box: new Float64Array(6), by: new Float64Array(6),
  at: new Float64Array(16), ready: false, row: 0, hidden: false, of: null });
const piece = Behind.prototype['piece'];
const query = (mesh: THREE.BatchedMesh | Whole['mesh'], index: number, p: ReturnType<typeof request>) =>
  piece(mesh as unknown as Parameters<typeof piece>[0], index, index, p);

test('the first occlusion query at index 33 survives upload and includes the world transform', () => {
  const w = cells(), p = request();
  try {
    w.mesh.position.x = 20;
    w.mesh.updateMatrix(); w.mesh.updateMatrixWorld();
    uploaded(w);
    query(w.mesh, 1, p);
    expect(p.ready).toBe(true);
    expect([...p.box]).toEqual([19, 1, -11, 23, 3, -9]);
    expect(query(w.mesh, 1, p)).toBe(0);
  } finally { w.dispose(); }
});

test('replacing an uploaded cell invalidates the hidden result, including across an empty refill', () => {
  const w = cells(), p = request();
  try {
    query(w.mesh, 1, p);
    const old = p.of, writes = uploaded(w);
    p.hidden = true; p.row = 12; p.by.fill(1);
    w.add('b', new THREE.BoxGeometry(2, 6, 8), [-10, 6, -20]);
    expect(writes).toContain(33 * 4);
    query(w.mesh, 1, p);
    expect(p.of).not.toBe(old);
    expect([p.ready, p.hidden, p.row, ...p.by]).toEqual([true, false, 0, 0, 0, 0, 0, 0, 0]);
    expect([...p.box]).toEqual([-11, 3, -24, -9, 9, -16]);
    const blank = new THREE.BoxGeometry();
    blank.setIndex([]);
    w.add('b', blank, [0, 0, 0]);
    query(w.mesh, 1, p);
    expect(p.ready).toBe(false);
    w.add('b', new THREE.BoxGeometry(), [10, 0, -33]);
    query(w.mesh, 1, p);
    expect([...p.box]).toEqual([9.5, -.5, -33.5, 10.5, .5, -32.5]);
  } finally { w.dispose(); }
});

test('an unrelated batch without vertices or cached bounds stays visible and keeps its draw range', () => {
  const mesh = new THREE.BatchedMesh(1, 24, 36, new THREE.MeshBasicMaterial()), p = request();
  try {
    mesh.addInstance(mesh.addGeometry(new THREE.BoxGeometry()));
    const info = (mesh as unknown as Parameters<typeof piece>[0])._geometryInfo[0]!;
    info.start = 3; info.count = 18;
    empties(mesh.geometry);
    p.ready = true; p.of = new THREE.Box3(); p.hidden = true; p.row = 18;
    query(mesh, 0, p);
    expect([info.start, info.count, p.ready, p.hidden, p.row]).toEqual([3, 18, false, false, 0]);
  } finally { mesh.dispose(); }
});

test('an uploaded ordinary mesh can still supply its sphere without reading a released point', () => {
  const shape = new THREE.BoxGeometry(2, 4, 6);
  try {
    shape.computeBoundingSphere();
    const outer = shape.boundingSphere!.getBoundingBox(new THREE.Box3());
    empties(shape);
    expect(bounds(shape)).toBe(true);
    expect(shape.boundingBox).toEqual(outer);
  } finally { shape.dispose(); }
});

test('a piece that Behind hides on this lens splits the merged range, then rejoins it', () => {
  const w = cells(), lens = new THREE.OrthographicCamera(-20, 20, 12, -12, .1, 100);
  try {
    const ranges = () => { w.mesh._updateDrawParameters(lens); return w.mesh.draws; };
    expect(ranges()).toBe(1);
    w.mesh.setVisibleAt(1, false);
    expect(ranges()).toBe(2);
    w.mesh.setVisibleAt(1, true);
    expect(ranges()).toBe(1);
  } finally { w.dispose(); }
});

test('only the camera that asked for the depth omits the piece, and a refill draws immediately', () => {
  const w = cells(), which = request(), lens = new THREE.PerspectiveCamera(70, 2, .1, 100);
  const shadow = new THREE.OrthographicCamera(-20, 20, 12, -12, .1, 100);
  // Stop at the draw list. The fourth buffer is for the depth samples.
  const renderer = { backend: { isWebGPUBackend: true, device: { createBuffer: () => ({ destroy() {} }) } } };
  const behind = new Behind(renderer as never, lens, () => null);
  try {
    query(w.mesh, 1, which);
    uploaded(w);
    const pieces = [request(), which, request()];
    behind['wraps'](w.mesh as unknown as Parameters<typeof piece>[0], pieces);
    behind['jumped'] = false;
    which.hidden = true;
    w.mesh._updateDrawParameters(lens);
    expect(w.mesh.draws).toBe(2);
    expect(w.mesh.getVisibleAt(1)).toBe(true);
    w.mesh._updateDrawParameters(shadow);
    expect(w.mesh.draws).toBe(1);
    w.add('b', new THREE.BoxGeometry(), [-2, 0, -6]);
    w.mesh._updateDrawParameters(lens);
    expect(w.mesh.draws).toBe(1);
    expect(behind.told.pieces).toBe(1);
  } finally { behind.dispose(); w.dispose(); }
});

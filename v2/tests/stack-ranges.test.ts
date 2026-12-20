import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { Geo, xform } from '../src/look/geo';
import { Kit, KitBatch } from '../src/look/kit';
import { StreetRanges, streetSet } from '../src/look/ranges';
import { lookTier } from '../src/look/tier';
import { TIERS } from '../src/render/tier';

function frustum(camera: THREE.Camera) {
  camera.updateMatrixWorld();
  return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    camera.coordinateSystem, camera.reversedDepth);
}

function triangles(index: ArrayLike<number>) {
  const faces: string[] = [];
  for (let i = 0; i < index.length; i += 3) faces.push(index[i] + ',' + index[i + 1] + ',' + index[i + 2]);
  return faces.sort();
}

it('keeps every potentially visible face through cuts in the flight, reflected street and sun cameras', () => {
  const g = new Geo();
  for (let x = -60; x <= 60; x += 4) for (let z = -49; z <= 49; z += 7) {
    g.box(2, 5, 1, x, (x + z) % 13, z);
  }
  // Overhangs extend through many cells. Nothing at either end may vanish.
  g.box(136, .35, 2, 4, 11, 0);
  const geo = g.build(), original = triangles(geo.index!.array), material = new THREE.MeshBasicMaterial();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = 250; mesh.rotation.y = .37;
  mesh.layers.enable(3); mesh.layers.enable(4);
  mesh.updateMatrixWorld();
  const ranges = new StreetRanges(mesh, 1 << 4, 1 << 3);
  const index = geo.index!, pos = geo.getAttribute('position'), p = new THREE.Vector3();
  expect(triangles(index.array)).toEqual(original);
  const boxes: THREE.Box3[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const box = new THREE.Box3();
    for (let j = 0; j < 3; j++) box.expandByPoint(p.fromBufferAttribute(pos, index.array[i + j]).applyMatrix4(mesh.matrixWorld));
    boxes.push(box);
  }

  const eye = new THREE.PerspectiveCamera(64, 1.77, .1, 150);
  const wet = eye.clone(), sun = new THREE.OrthographicCamera(-16, 16, 16, -16, 1, 110);
  eye.coordinateSystem = THREE.WebGPUCoordinateSystem;
  eye.updateProjectionMatrix();
  wet.layers.set(3); sun.layers.set(4);
  let saved = 0, tested = 0;
  for (let cut = 0; cut < 33; cut++) {
    const a = cut * 2.3, x = Math.sin(a) * 55, z = Math.cos(a) * 50;
    eye.position.set(x, 252 + cut * 1.7, z);
    eye.lookAt(x + Math.cos(a) * 20, 249, z - Math.sin(a) * 20);
    wet.position.set(x, 500 - eye.position.y, z);
    wet.lookAt(x + Math.cos(a) * 20, 251, z - Math.sin(a) * 20);
    sun.position.set(x + 17, 299, z - 19); sun.lookAt(x, 250, z);
    const views = [frustum(eye), frustum(wet), frustum(sun)];
    ranges.update(views[0], views[2], views[1]);
    for (const [i, cam] of [eye, wet, sun].entries()) {
      const drawn = mesh.visible && mesh.layers.test(cam.layers);
      mesh.onBeforeRender(null!, null!, cam, geo, material, null!);
      const lo = geo.drawRange.start, hi = lo + geo.drawRange.count;
      const omitted = boxes.findIndex((box, face) => (!drawn || 3 * face < lo || 3 * face >= hi) && views[i].intersectsBox(box));
      expect(omitted, 'missing face at cut ' + cut + ' pass ' + i).toBe(-1);
      saved += index.count - (drawn ? geo.drawRange.count : 0);
      tested += index.count;
      mesh.onAfterRender(null!, null!, cam, geo, material, null!);
      expect(geo.drawRange).toEqual({ start: 0, count: Infinity });
    }
  }
  expect(saved / tested).toBeGreaterThan(.18);
  expect(index.version).toBe(0);
  ranges.update(frustum(eye), null, null);
  expect(mesh.layers.mask & ((1 << 4) | (1 << 3))).toBe(0);
});

it('streams complete prop records on a cut, keeps shadow casters and skips unchanged uploads', () => {
  const kit = new Kit(lookTier(TIERS.desktop), { kit: new THREE.MeshBasicMaterial() });
  kit.define('bracket', { about: 'fixture', size: [1, 1, 1], full: () => [{ geo: new THREE.BoxGeometry(1, 1, 1, 2, 2, 2) }] });
  const batch = new KitBatch(kit), chunk = kit.chunk();
  for (let x = -80; x <= 80; x++) chunk.add('bracket', xform(x, 0, 0), x + 100, { tint: [x, 1, 2], data: [0, x, 0, 1] });
  batch.set([chunk]);
  const mesh = batch.group.children[0] as THREE.InstancedMesh, m = new THREE.Matrix4();
  const view = (x: number) => {
    const c = new THREE.OrthographicCamera(-4, 4, 4, -4, .1, 20);
    c.position.set(x, 0, 5);
    return frustum(c);
  };
  const check = (...centres: number[]) => {
    const xs = new Set<number>();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      const x = m.elements[12];
      xs.add(x);
      expect(mesh.geometry.getAttribute('aSeed').getX(i)).toBe(x + 100);
      expect(mesh.geometry.getAttribute('aTint').getX(i)).toBe(x);
      expect(mesh.geometry.getAttribute('aData').getY(i)).toBe(x);
    }
    for (const c of centres) for (let x = c - 4; x <= c + 4; x++) expect(xs.has(x)).toBe(true);
    expect(mesh.count).toBeLessThan(100);
  };
  batch.cull(view(-60), view(25), 0);
  check(-60, 25);
  const version = mesh.instanceMatrix.version;
  batch.cull(view(-60), view(25), 10);
  expect(mesh.instanceMatrix.version).toBe(version);
  batch.cull(view(60), view(25), 20);
  check(60, 25);
  batch.cull(view(220), null, 1100);
  expect(mesh.visible).toBe(false);
  batch.set([]);
  batch.set([chunk]);
  batch.cull(view(0), null, 1101);
  expect(mesh.visible).toBe(true);
  check(0);
});

it('skips a phone draw when all small fittings lie on opposite sides of a narrow street view', () => {
  const kit = new Kit(lookTier(TIERS.phone), { kit: new THREE.MeshBasicMaterial() });
  kit.define('fitting', { about: 'fixture', size: [1, 1, 1], full: () => [{ geo: new THREE.BoxGeometry() }] });
  const batch = new KitBatch(kit), chunk = kit.chunk();
  for (const x of [-32, 32]) chunk.add('fitting', xform(x, 0, 0), x + 32);
  batch.set([chunk]);
  const mesh = batch.group.children[0] as THREE.InstancedMesh;
  const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, .5, 10);
  camera.position.z = 5;
  const far = frustum(camera);
  expect(far.intersectsSphere(mesh.boundingSphere!)).toBe(true);
  batch.cull(far, null, 0);
  expect(mesh.visible).toBe(false);
  camera.position.x = 32;
  batch.cull(frustum(camera), null, 1);
  expect(mesh.visible).toBe(true);
  expect(mesh.count).toBe(1);
  const v = mesh.instanceMatrix.version;
  batch.cull(frustum(camera), null, 34);
  expect(mesh.instanceMatrix.version).toBe(v);
  camera.position.x = -32;
  batch.cull(frustum(camera), null, 350);
  expect(mesh.count).toBe(1);
  const pose = new THREE.Matrix4();
  mesh.getMatrixAt(0, pose);
  expect(pose.elements[12]).toBe(-32);
});

it('tracks separately placed street sets in their local frame and leaves transparent paint in authored order', () => {
  const g = new Geo(), material = new THREE.MeshBasicMaterial(), parent = new THREE.Group();
  for (let i = 0; i < 420; i++) g.box(.2, 1, .2, i / 3, 0, 0);
  const geo = g.build(), mesh = streetSet(geo, material);
  parent.add(mesh);
  for (const [origin, yaw, localX] of [[19, .4, 1], [-72, 1.3, 138], [55, -.6, 51]]) {
    parent.position.set(origin, 20, 33);
    parent.rotation.y = yaw;
    parent.updateMatrixWorld();
    const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 20);
    camera.position.copy(mesh.localToWorld(new THREE.Vector3(localX, 0, 8)));
    camera.lookAt(mesh.localToWorld(new THREE.Vector3(localX, 0, 0)));
    camera.updateMatrixWorld();
    mesh.onBeforeRender(null!, null!, camera, geo, material, null!);
    const { start, count } = geo.drawRange;
    expect(count).toBeLessThan(geo.index!.count / 3);
    const a = geo.getAttribute('position'), xs: number[] = [];
    for (let i = start; i < start + count; i++) xs.push(a.getX(geo.index!.getX(i)));
    expect(Math.min(...xs)).toBeLessThan(localX);
    expect(Math.max(...xs)).toBeGreaterThan(localX);
    mesh.onAfterRender(null!, null!, camera, geo, material, null!);
  }
  const glass = g.build(), original = glass.index!.array.slice();
  streetSet(glass, new THREE.MeshBasicMaterial({ transparent: true }));
  expect(glass.index!.array).toEqual(original);
});

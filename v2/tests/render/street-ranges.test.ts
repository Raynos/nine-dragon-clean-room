import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { Geo } from '../../src/look/geo';
import { StreetRanges } from '../../src/look/ranges';

it('clips only mirror submissions that lie wholly below the wet plane', () => {
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 20);
  camera.position.z = 10;
  camera.updateMatrixWorld();
  const frustum = new THREE.Frustum().setFromProjectionMatrix(
    camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse), camera.coordinateSystem);
  const material = new THREE.MeshBasicMaterial();
  const below = new THREE.Mesh(new Geo().box(1, 1, 1, 0, -2).build(), material);
  const crosses = new THREE.Mesh(new Geo().box(1, 1, 1).build(), material);
  const mirror = 1 << 3, shadow = 1 << 4;
  for (const mesh of [below, crosses]) mesh.layers.mask = 1 | mirror | shadow;
  const lower = new StreetRanges(below, shadow, mirror), upper = new StreetRanges(crosses, shadow, mirror);
  lower.update(frustum, frustum, frustum);
  expect(below.layers.mask).toBe(1 | mirror | shadow);
  lower.update(frustum, frustum, frustum, 0);
  upper.update(frustum, frustum, frustum, 0);
  expect(below.layers.mask).toBe(1 | shadow);
  expect(crosses.layers.mask).toBe(1 | mirror | shadow);
});

it('skips a large hidden interval in phone details without changing the two visible ranges', () => {
  const geo = new Geo(), stripe = 900;
  for (const [x, y] of [[-120, 0], [0, 110], [120, 0]]) {
    for (let i = 0; i < stripe; i++) geo.box(1, 1, 1, x, y);
  }
  const camera = new THREE.OrthographicCamera(-160, 160, 5, -5, .1, 20);
  camera.position.z = 10;
  camera.updateMatrixWorld();
  const frustum = new THREE.Frustum();
  const aim = () => frustum.setFromProjectionMatrix(
    camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse), camera.coordinateSystem);
  const material = new THREE.MeshBasicMaterial(), mesh = new THREE.Mesh(geo.build(), material);
  // Cloth and double-sided fittings need both faces and the two-range fallback.
  material.side = THREE.DoubleSide;
  mesh.layers.set(1);
  const ranges = new StreetRanges(mesh, 1 << 4, 1 << 3, true), tail = ranges.detailTail!;
  const draw = (o: THREE.Mesh) => {
    Reflect.apply(o.onBeforeRender, o, [null, null, camera]);
    const range = { ...o.geometry.drawRange };
    Reflect.apply(o.onAfterRender, o, []);
    return range;
  };
  const indices = stripe * 36;
  ranges.update(aim(), null, null);
  expect(tail.visible).toBe(true);
  expect(tail.layers.mask).toBe(1 << 1);
  expect(tail.geometry).toBe(mesh.geometry);
  expect(draw(mesh)).toEqual({ start: 0, count: indices });
  expect(draw(tail)).toEqual({ start: indices * 2, count: indices });

  camera.top = 120;
  camera.updateProjectionMatrix();
  ranges.update(aim(), null, null);
  expect(tail.visible).toBe(false);
  expect(tail.layers.mask).toBe(0);
  expect(draw(mesh)).toEqual({ start: 0, count: indices * 3 });
});

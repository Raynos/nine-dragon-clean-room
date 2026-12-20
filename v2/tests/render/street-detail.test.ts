import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { Geo } from '../../src/look/geo';
import { StreetRanges } from '../../src/look/ranges';

const light = 1 << 4, mirror = 1 << 3;
function build() {
  const strips = new Geo();
  for (let x = -34; x <= 34; x += 2) for (let y = -8; y <= 12; y += 2) {
    strips.box(1.2, .8, .3, x, y, -5);
    strips.cyl(.7, .3, 1.2, 7, x, y, x % 8);
  }
  strips.box(115, .25, 4, 0, 2, 0);
  const mesh = new THREE.Mesh(strips.build(), new THREE.MeshBasicMaterial());
  mesh.layers.set(1);
  mesh.position.set(5, 250, 1);
  mesh.rotation.y = .27;
  mesh.scale.set(-1, 1.2, .8);
  mesh.updateMatrixWorld();
  return mesh;
}

function lens(x: number, y: number, z: number, target: number) {
  const camera = new THREE.PerspectiveCamera(56, 402 / 874, .05, 135);
  camera.position.set(x, 250 + y, z);
  camera.lookAt(target, 250, 0);
  camera.updateMatrixWorld();
  const frustum = new THREE.Frustum().setFromProjectionMatrix(
    camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse), camera.coordinateSystem);
  return { frustum, origin: camera.position };
}

it('keeps the visible winding of every front face and the order of overlapping street props through cuts', () => {
  const mesh = build(), geo = mesh.geometry, index = geo.index!;
  const detail = new StreetRanges(mesh, light, mirror, 'stream');
  const original = index.array.slice(), p = geo.getAttribute('position');
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), box = new THREE.Box3();
  const normal = new THREE.Vector3(), toEye = new THREE.Vector3();
  const inverse = mesh.matrixWorld.clone().invert();
  const gpu = original.slice();
  let seen = 0;
  const street = [lens(-21, 4, 28, -12), lens(0, 1, 1.4, 10), lens(30, 6, -14, 5),
    lens(12, 27, 4, 8), lens(0, -20, 4, -8), lens(-70, 0, 0, -150)];
  for (const [k, { frustum, origin }] of [...street, ...street.slice().reverse()].entries()) {
    const localEye = origin.clone().applyMatrix4(inverse);
    detail.update(frustum, null, null, undefined, origin);
    const { count } = geo.drawRange;
    expect(count).toBeLessThan(original.length);
    expect(mesh.visible).toBe(count > 0);
    const version = index.version;
    detail.update(frustum, null, null, undefined, origin);
    expect(index.version).toBe(version);
    // Deliberately skip one upload to simulate a draw culled after the update.
    if (k !== 1) {
      for (const { start, count: n } of index.updateRanges) gpu.set(index.array.subarray(start, start + n), start);
      index.clearUpdateRanges();
      expect(gpu.slice(0, count)).toEqual(index.array.slice(0, count));
    }
    let at = 0;
    for (let i = 0; i < original.length; i += 3) {
      a.fromBufferAttribute(p, original[i]);
      b.fromBufferAttribute(p, original[i + 1]);
      c.fromBufferAttribute(p, original[i + 2]);
      box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c).applyMatrix4(mesh.matrixWorld);
      normal.copy(b).sub(a).cross(c.sub(a));
      const front = normal.dot(toEye.copy(localEye).sub(a)) > 1e-7;
      const retained = at < count && original[i] === index.array[at] &&
        original[i + 1] === index.array[at + 1] && original[i + 2] === index.array[at + 2];
      if (front && frustum.intersectsBox(box)) {
        seen++;
        if (!retained) throw Error('Lost visible triangle ' + i / 3 + ' at cut ' + k);
      }
      if (retained) at += 3;
    }
    expect(at).toBe(count);
  }
  expect(seen).toBeGreaterThan(5000);
});

it('leaves shared shadows, reflected geometry, double-sided and transparent materials untouched', () => {
  for (const kind of ['mirror', 'shadow', 'both', 'veil', 'glass']) {
    const mesh = build();
    if (kind === 'mirror') mesh.layers.mask |= mirror;
    if (kind === 'shadow') mesh.layers.mask |= light;
    if (kind === 'both') mesh.material.side = THREE.DoubleSide;
    if (kind === 'veil') mesh.userData.veil = true;
    if (kind === 'glass') mesh.material.transparent = true;
    const detail = new StreetRanges(mesh, light, mirror, 'stream');
    const index = mesh.geometry.index!, version = index.version, source = index.array.slice();
    const { frustum, origin } = lens(22, 4, 18, -12);
    detail.update(frustum, frustum, frustum, 245, origin);
    expect(index.version).toBe(version);
    expect(index.array).toEqual(source);
  }
});

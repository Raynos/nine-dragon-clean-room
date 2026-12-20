import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { Geo } from '../../src/look/geo';
import { shadowGeometry } from '../../src/look/detail';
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
  return { camera, frustum, origin: camera.position };
}

it('keeps the visible winding of every front face and the order of overlapping street props through cuts', () => {
  const mesh = build(), geo = mesh.geometry, index = geo.index!;
  const detail = new StreetRanges(mesh, light, mirror, true);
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

it('leaves shared shadows, veils, double-sided and transparent materials untouched', () => {
  for (const kind of ['shadow', 'both', 'veil', 'glass']) {
    const mesh = build();
    if (kind === 'shadow') mesh.layers.mask |= light;
    if (kind === 'both') mesh.material.side = THREE.DoubleSide;
    if (kind === 'veil') mesh.userData.veil = true;
    if (kind === 'glass') mesh.material.transparent = true;
    const detail = new StreetRanges(mesh, light, mirror, true);
    const index = mesh.geometry.index!, version = index.version, source = index.array.slice();
    const { frustum, origin } = lens(22, 4, 18, -12);
    detail.update(frustum, frustum, frustum, 245, origin);
    expect(index.version).toBe(version);
    expect(index.array).toEqual(source);
  }
});

it('keeps both views of a street in one buffer and preserves every original face for the far sun', () => {
  const mesh = build();
  mesh.layers.mask = 1 | mirror;
  const detail = new StreetRanges(mesh, light, mirror, true);
  const geo = mesh.geometry, original = geo.index!.array.slice(), p = geo.getAttribute('position');
  const inverse = mesh.matrixWorld.clone().invert();
  const checks = [
    [lens(10, 10, 23, -5), lens(10, -10, 23, -5)],
    [lens(22, 4, 16, 3), lens(-24, -5, -19, -7)],
    [lens(115, 3, 2, 200), lens(-23, -2, -15, 0)],
    [lens(-32, -4, -19, 16), lens(0, 18, 20, 4)],
  ];
  let seen = 0, distinct = 0;
  for(const [main, wet] of checks){
    wet.camera.layers.mask = mirror;
    detail.update(main.frustum,null,wet.frustum,250,main.origin,wet.origin);
    const full = geo.drawRange.count, index = geo.index!.array;
    expect(full).toBeLessThan(original.length);
    for (const pass of [wet,main]) {
      const {camera, frustum, origin} = pass;
      const local = origin.clone().applyMatrix4(inverse);
      const shown = (mesh.layers.mask & camera.layers.mask)!==0;
      mesh.onBeforeRender(null!,null!,camera,geo,mesh.material,null!);
      const {start,count}=geo.drawRange;
      const end = shown ? start+count : 0;
      if (shown && count < full) distinct++;
      let cursor = shown ? start : 0;
      const verts = [new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
      const normal = new THREE.Vector3(), toEye = new THREE.Vector3(), box = new THREE.Box3();
      for (let i=0; i<original.length; i+=3) {
        if (cursor<end && original[i]===index[cursor] && original[i+1]===index[cursor+1] && original[i+2]===index[cursor+2]) {
          cursor+=3;
          seen++;
          continue;
        }
        for(let j=0;j<3;j++) verts[j].fromBufferAttribute(p,original[i+j]);
        THREE.Triangle.getNormal(verts[0],verts[1],verts[2],normal);
        if(normal.dot(toEye.copy(local).sub(verts[0])) <= 1e-7) continue;
        box.setFromPoints(verts).applyMatrix4(mesh.matrixWorld);
        if(pass === wet && box.max.y < 250) continue;
        if(frustum.intersectsBox(box)) throw Error('Lost '+(pass===wet?'reflection':'main')+' triangle '+i/3);
      }
      expect(cursor).toBe(end);
      mesh.onAfterRender(null!,null!,camera,geo,mesh.material,null!);
      expect(geo.drawRange.count).toBe(full);
    }
    const sun=shadowGeometry(geo);
    expect(sun.index!.array).toEqual(original);
    expect(sun.getAttribute('position')).toBe(p);
    expect(sun.index!.array).not.toBe(index);
  }
  expect(seen).toBeGreaterThan(5000);
  expect(distinct).toBeGreaterThan(0);
  detail.update(checks[1][0].frustum,null,null,undefined,checks[1][0].origin);
  expect(mesh.layers.mask & mirror).toBe(0);
});

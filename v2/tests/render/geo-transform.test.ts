import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { Geo } from '../../src/look/geo';

it('keeps exact positions and normals across nested and one-off transforms', () => {
  const a = new THREE.Vector3(0, 0, 0), b = new THREE.Vector3(1, 0, 0);
  const c = new THREE.Vector3(1, 1, 1), d = new THREE.Vector3(0, 1, 1);
  const face = new Geo().quad(a, b, c, d);
  const outer = new THREE.Matrix4().makeRotationX(.41).scale(new THREE.Vector3(1, 2, .35));
  const inner = new THREE.Matrix4().makeRotationZ(-.89).scale(new THREE.Vector3(3, 1, 2));
  const both = outer.clone().multiply(inner);
  const combined = new Geo().push(outer).quad(a, b, c, d).add(face, inner)
    .push(inner).quad(a, b, c, d).pop().quad(a, b, c, d).pop().quad(a, b, c, d);

  const normal = new THREE.Vector3().fromArray(face.nor);
  for (const [i, matrix] of [outer, both, both, outer, null].entries()) {
    const first = i * face.pos.length;
    const normals = combined.nor.slice(first, first + face.nor.length);
    const positions = combined.pos.slice(first, first + face.pos.length);
    const n = matrix ? normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(matrix)) : normal;
    expect(normals).toEqual([n, n, n, n].flatMap((v) => v.toArray()));
    expect(positions).toEqual([a, b, c, d].flatMap((v) => (matrix ? v.clone().applyMatrix4(matrix) : v).toArray()));
  }
  expect(combined.idx).toEqual([0, 1, 2, 3, 4].flatMap((i) => face.idx.map((index) => index + 4 * i)));
});

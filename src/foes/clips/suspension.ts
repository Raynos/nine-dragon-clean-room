// A crown too big for Ho, held up by a sweatband, with six short
// webs going out to the moulded suspension sockets. Rear ratchet low
// on the nape. Head and neck movement take all six straps with them.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const rubber = new THREE.MeshStandardNodeMaterial({ color: 0x352e2a, roughness: .79, side: THREE.DoubleSide });
const Y = new THREE.Vector3(0, 1, 0);

export function suspension(k: number): THREE.Mesh {
  const ring = new THREE.LatheGeometry([
    [.974, .021], [.974, .005], [.988, .002], [1, .004], [1, .022], [.974, .021],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 44);
  const p = ring.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), back = Math.max(0, -z);
    // Bare forehead to the front. Allow more room for the hair at
    // the sides. Keep the ear clear as the band descends behind it.
    p.setXYZ(i, x * (.092 - .009 * Math.max(0, z)), p.getY(i) - .01 - .026 * back * back,
      .116 * z);
  }
  ring.computeVertexNormals();
  const pieces: THREE.BufferGeometry[] = [ring];
  for (const j of [11, 22, 34]) for (const side of [-1, 1]) {
    const theta = side * j * 2 * Math.PI / 84, x = Math.sin(theta), z = Math.cos(theta);
    const bottom = new THREE.Vector3(x * (.091 - .009 * Math.max(0, z)),
      .004 - .026 * Math.min(0, z) ** 2, z * .115);
    const top = new THREE.Vector3(x * .123, .004, z * .145);
    const dy = top.clone().sub(bottom);
    const join = top.lerp(bottom, .5);
    const strip = new THREE.BoxGeometry(.013, dy.length() + .002, .002);
    strip.rotateY(theta).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, dy.normalize()));
    pieces.push(strip.translate(join.x, join.y, join.z));
  }
  const clasp = new THREE.BoxGeometry(.052, .019, .009);
  pieces.push(clasp.translate(0, -.021, -.117));
  pieces.push(new THREE.CylinderGeometry(.011, .012, .007, 14).rotateX(Math.PI * .5).translate(0, -.021, -.124));
  const mesh = new THREE.Mesh(mergeGeometries(pieces).scale(k, k, k), rubber);
  mesh.name = 'suspension';
  mesh.receiveShadow = true;
  return mesh;
}

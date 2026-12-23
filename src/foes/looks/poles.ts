// The two poles of those who work with water (water.ts), as carried.ts makes such things: up out of the fist (+y), as long as a spear.
import * as THREE from 'three/webgpu';
import { flat, METAL, made, part, ring, worn, type Tint } from '../clips/gear';
import { named, rod, shaft } from './carried';

/** a ferryman's pole: bamboo with its joints, gone grey below from the river, an iron foot with two points for the mud */
export function punt(s: number): THREE.Mesh {
  const green = new THREE.Color(0xa99a54), grey = new THREE.Color(0x6d6650), joint = new THREE.Color(0x4f4526), joints = [-0.62, -0.3, 0.04, 0.4, 0.76, 1.08], rows: [number, number][] = [[0.001, -0.77], [0.018, -0.768]];
  for (const y of joints) rows.push([0.0165, y - 0.022], [0.0205, y - 0.004], [0.0205, y + 0.004], [0.0165, y + 0.022]); rows.push([0.0155, 1.3]);
  const cane: Tint = (x, y, z, o) => { o.copy(green).lerp(grey, Math.max(0, Math.min(1, (y - 0.5) / 0.8)) * 0.8 + 0.2 * worn(x * 60 + z * 60 + 5, y * 9 + 5)); if (joints.some((j) => Math.abs(y - j) < 0.006)) o.lerp(joint, 0.7); };
  const tine = (d: number): THREE.BufferGeometry => part(new THREE.CylinderGeometry(0.0015, 0.0095, 0.27, 6), flat(0x8f9496), [0, 1.485, d * 0.044], [d * 0.13, 0, 0]);
  return named(made([part(ring(rows, 10), cane), part(ring([[0.0165, 1.2], [0.0225, 1.205], [0.0235, 1.31], [0.012, 1.35], [0.001, 1.35]], 10), flat(0x4d5052)), part(new THREE.CapsuleGeometry(0.0105, 0.075, 3, 7), flat(0x4d5052), [0, 1.345, 0], [Math.PI / 2, 0, 0]), tine(1), tine(-1)], METAL), 'punt', s);
}
/** a net man's: a dark pole bound with cord where he holds it, a point and one great open hook, as wide as two hands */
export function gaff(s: number): THREE.Mesh {
  const iron = new THREE.Color(0x565b5e), bright = new THREE.Color(0xd5dadb), curve = new THREE.CatmullRomCurve3([[1.22, 0.004], [1.33, 0.05], [1.36, 0.115], [1.31, 0.165], [1.23, 0.17], [1.17, 0.14]].map(([y, z]) => new THREE.Vector3(0, y, z))), bend = new THREE.TubeGeometry(curve, 16, 0.0105, 7), p = bend.attributes.position as THREE.BufferAttribute, c = new THREE.Vector3();
  // (drawn out to its point)
  for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 8) / 16; curve.getPointAt(u, c); const k = u > 0.55 ? 1 - 0.92 * ((u - 0.55) / 0.45) : 1; p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k); } bend.computeVertexNormals();
  const metal: Tint = (x, y, z, o) => { o.copy(iron).multiplyScalar(0.8 + 0.4 * worn(z * 60 + 4, y * 40 + 4)).lerp(bright, Math.max(0, Math.min(1, z > 0.1 ? (1.3 - y) * 7 : (y - 1.42) * 7))); };
  return named(made([
    part(rod(0.0155, 0.0175, 2, 10, 6), shaft(0x2f3a38, 0x7c8270), [0, 0.24, 0]), part(bend, metal), part(rod(0.0012, 0.0125, 0.32, 6), metal, [0, 1.45, 0]), part(ring([[0.0165, 1.06], [0.0225, 1.065], [0.0225, 1.23], [0.0135, 1.3], [0.001, 1.3]], 10), metal),
    ...[-0.08, 0.6].map((y) => part(ring([[0.0165, y - 0.085], [0.0215, y - 0.08], [0.0205, y - 0.04], [0.0215, y], [0.0205, y + 0.04], [0.0215, y + 0.08], [0.0165, y + 0.085]], 10), flat(0xb79a63))), part(ring([[0.001, -0.77], [0.0165, -0.765], [0.0205, -0.72], [0.0178, -0.68]], 10), metal),
  ], METAL), 'gaff', s);
}

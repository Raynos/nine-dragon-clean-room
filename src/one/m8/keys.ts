// What the street leaves on the coffin (missions/m06-m10.md, "2. The wall"): the key to a door that isn't there any more, one after another, until six hundred of them lie there. And what
// Ren Tao finds in the same pocket: a cloakroom ticket, for one sword.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { K } from '../../kit/numbers';
import { dice } from '../../look/stand/street';

/** how many lie there in the end: as many as one sees on the lid */ export const MANY = 340;
/** the lid's height over the box's middle, m beside its middle line: the cloth over it, and past the cloth the wood */
const lid = (along: number, side: number): number => Math.max(Math.abs(along + 0.1) < 0.47 && Math.abs(side) < 0.33 ? K.coffinTall / 2 - 0.175 + 0.72 * Math.sqrt(0.345 ** 2 - side * side) : -9, K.coffinTall / 2 - 0.09 + 0.15 * (1 - (side / 0.31) ** 2));
function key(): THREE.BufferGeometry {
  const parts = [new THREE.TorusGeometry(0.0135, 0.0034, 5, 12).rotateX(Math.PI / 2), new THREE.CylinderGeometry(0.0032, 0.0032, 0.046, 6).rotateZ(Math.PI / 2).translate(0.036, 0, 0), new THREE.BoxGeometry(0.006, 0.003, 0.013).translate(0.05, 0, 0.007), new THREE.BoxGeometry(0.005, 0.003, 0.009).translate(0.041, 0, 0.005)];
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!;
}
/** told in the box's own metres: x across it, y up, z along it */
export class Keys {
  readonly mesh: THREE.InstancedMesh; private n = 0;
  constructor() {
    const r = dice(600), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), metal = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.75 });
    this.mesh = new THREE.InstancedMesh(key(), metal, MANY); this.mesh.name = 'the keys'; this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true;
    for (let i = 0; i < MANY; i++) {
      const side = (r() + r() - 1) * 0.27, along = i < 8 ? -0.35 - 0.5 * r() : (r() - 0.5) * 1.75, up = 0.005 + 0.022 * Math.max(0, i / MANY - 0.3) * r(), slope = Math.atan2(lid(along, side + 0.01) - lid(along, side - 0.01), 0.02);
      q.setFromEuler(e.set(0, r() * 6.28, slope, 'ZYX')); this.mesh.setMatrixAt(i, m.compose(new THREE.Vector3(side, lid(along, side) + up, along), q, new THREE.Vector3(1, 1, 1).multiplyScalar(1.05 + 0.35 * r())));
      this.mesh.setColorAt(i, c.setHex([0xa8803c, 0x8d8f90, 0x6d5a3a, 0xb0a890, 0x7a4a28][Math.floor(r() * 5)]!));
    }
    this.lie(0);
  }
  get many(): number { return this.n; }
  lie(n: number): void { this.n = Math.max(0, Math.min(MANY, Math.floor(n))); this.mesh.count = this.n; this.mesh.visible = this.n > 0; }
}
/** a card with a hole in it and a number, on a bit of string */
export function ticket(): THREE.Group {
  const g = new THREE.Group(), card = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.084, 0.0016), new THREE.MeshStandardNodeMaterial({ color: 0xb9a877, roughness: 0.9 })), ink = new THREE.MeshStandardNodeMaterial({ color: 0x5a1712, roughness: 0.9 }), bar = (w: number, h: number, x: number, y: number): void => { for (const z of [-0.0011, 0.0011]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), ink); b.position.set(x, y, z); if (z < 0) b.rotation.y = Math.PI; g.add(b); } };
  bar(0.006, 0.03, 0, -0.008); bar(0.018, 0.004, 0, -0.024); bar(0.04, 0.002, 0, 0.018); bar(0.04, 0.002, 0, -0.034); const string = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0012, 4, 14), new THREE.MeshStandardNodeMaterial({ color: 0x8a7a5a, roughness: 1 })); string.position.y = 0.052; g.add(card, string); g.name = 'the cloakroom ticket'; return g;
}

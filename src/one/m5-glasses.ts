// Foreman Wu's reading glasses on their cord, as in her portrait: they hang just under the collar, and go with her chest.
import * as THREE from 'three/webgpu';
import type { Hero } from '../hero/hero';

/** how far below the root of her neck they hang, how far to the side the cord takes hold of them, and how far off her coat it all lies (m) */
const DROP = 0.05, SIDE = 0.05, OFF = 0.007;

/** the front of her coat there, as she stands at rest */
function front(body: Hero, x: number, y: number): number {
  let z = 0;
  for (const m of body.meshes as THREE.Mesh[]) {
    if (m.name !== 'skin' && m.name !== 'gear') continue; const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < 0.025 && Math.abs(p.getY(i) - y) < 0.02) z = Math.max(z, p.getZ(i));
  }
  return z;
}

export function hangGlasses(body: Hero): void {
  const { rig } = body, { neckY } = rig.m, chest = rig.id.chest, y = neckY - DROP, all = new THREE.Group(), V = (a: number, b: number, c: number): THREE.Vector3 => new THREE.Vector3(a, b, c);
  const wire = new THREE.MeshStandardNodeMaterial({ color: 0x9c8a63, roughness: 0.32, metalness: 0.9 }), cord = new THREE.MeshStandardNodeMaterial({ color: 0x17120f, roughness: 0.9 }), glass = new THREE.MeshStandardNodeMaterial({ color: 0xc8d6da, roughness: 0.08, transparent: true, opacity: 0.22, depthWrite: false });
  const add = (g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; all.add(o); return o; };
  const tube = (at: THREE.Vector3[], r: number, m: THREE.Material): THREE.Mesh => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at), at.length * 7, r, 6), m);
  const z = Math.max(front(body, -0.03, y), front(body, 0, y), front(body, 0.03, y)) + OFF;
  for (const s of [-1, 1]) {
    add(new THREE.TorusGeometry(0.0215, 0.0013, 8, 36).scale(1.08, 0.72, 1).translate(s * 0.0285, y, z), wire); add(new THREE.CircleGeometry(0.021, 32).scale(1.08, 0.72, 1).translate(s * 0.0285, y, z), glass);
    // (from the end of the frame up over the collar, and behind her neck to the other side)
    const high = y + 0.035; tube([V(s * SIDE * 1.03, y + 0.003, z), V(s * (SIDE + 0.004), high, Math.max(z - 0.012, front(body, s * SIDE, high) + OFF)), V(s * 0.062, neckY + 0.012, front(body, s * 0.06, neckY + 0.005) * 0.6 + OFF), V(s * 0.058, neckY + 0.03, -0.035), V(0, neckY + 0.032, -0.085)], 0.0016, cord);
  }
  tube([V(-0.006, y + 0.004, z), V(0, y + 0.0075, z + 0.002), V(0.006, y + 0.004, z)], 0.0013, wire);
  // (all of it is written down where it is while she stands at rest, and the bone takes it from there)
  const rest = new THREE.Matrix4().compose(rig.restPos[chest], rig.restQ[chest], V(1, 1, 1)).invert(); all.matrixAutoUpdate = false; all.matrix.copy(rest); body.bones[chest].add(all);
}

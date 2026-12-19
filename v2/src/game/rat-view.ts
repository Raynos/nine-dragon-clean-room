// The rats of Dragon Vein (game/rats.ts), every one of them in one draw: a back like a drop, a snout, two ears and a tail.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2 } from '../core/rng';
import { tint } from '../town/props';
import type { Game } from './game';
import type { Rat } from './rats';

const FUR = 0x927f6c, BELLY = 0xb9a68f, PINK = 0xd79a8c, EYE = 0x100c0a, LEATHER = 0xd8301f, GOLD = 0xffc93a;

/** nose along +z, feet on the ground, 0.3 m without the tail */
function shape(): THREE.BufferGeometry {
  const back = new THREE.SphereGeometry(0.085, 7, 5), p = back.attributes.position;
  // (widest at the hips, and the spine arched)
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i) * 1.75, k = z / 0.15; p.setXYZ(i, p.getX(i) * (1 - 0.28 * k) * 0.92, p.getY(i) * (1 - 0.2 * k) + 0.085, z); }
  back.computeVertexNormals();
  const snout = new THREE.ConeGeometry(0.052, 0.13, 6).rotateX(Math.PI / 2).translate(0, 0.085, 0.19), nose = new THREE.OctahedronGeometry(0.014).translate(0, 0.085, 0.256);
  const tail = new THREE.CylinderGeometry(0.004, 0.013, 0.26, 4, 2).rotateX(-Math.PI / 2).translate(0, 0.05, -0.26), parts = [tint(back, FUR), tint(snout, BELLY), tint(nose, PINK), tint(tail, PINK)];
  for (const s of [-1, 1]) {
    parts.push(tint(new THREE.CircleGeometry(0.03, 6).translate(s * 0.036, 0.15, 0.125), PINK), tint(new THREE.CircleGeometry(0.03, 6).rotateY(Math.PI).translate(s * 0.036, 0.15, 0.124), FUR), tint(new THREE.OctahedronGeometry(0.01).translate(s * 0.032, 0.11, 0.185), EYE));
  }
  return mergeGeometries(parts.map((g) => { const f = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(f.attributes)) if (!['position', 'normal', 'color'].includes(n)) f.deleteAttribute(n); return f; }))!;
}

export class RatView {
  readonly mesh: THREE.InstancedMesh;
  private readonly purse = new THREE.Group();
  private readonly rat: Rat = { pos: { x: 0, y: 0, z: 0 }, nose: { x: 0, y: 0, z: 0 }, up: { x: 0, y: 0, z: 0 }, size: 0, step: 0 };
  private t = 0;
  constructor(scene: THREE.Scene, private readonly g: Game) {
    const n = g.rats.count, c = new THREE.Color();
    this.mesh = new THREE.InstancedMesh(shape(), new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), n);
    this.mesh.name = 'rats'; this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) { const a = hash2(i, 1, 9), b = hash2(i, 2, 9); this.mesh.setColorAt(i, c.setRGB(0.45 + 0.75 * a, 0.42 + 0.68 * a + 0.04 * b, 0.4 + 0.62 * a)); this.mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); }
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.85, 1.1), new THREE.MeshStandardNodeMaterial({ color: LEATHER, roughness: 0.6 })), clasp = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 10), new THREE.MeshStandardNodeMaterial({ color: GOLD, emissive: GOLD, emissiveIntensity: 0.6, roughness: 0.35, metalness: 0.4 }));
    clasp.position.y = 0.055; clasp.rotation.x = Math.PI / 2;
    this.purse.add(bag, clasp); scene.add(this.mesh, this.purse);
  }
  /** `late`: how far behind the last tick the picture is (s) */
  draw(late: number): void {
    const { rats } = this.g, { mesh, rat, purse } = this, shown = rats.shown, e = mesh.instanceMatrix.array as Float32Array;
    mesh.visible = shown; purse.visible = false;
    if (!shown) return;
    this.t = this.g.time - late;
    for (let i = 0; i < mesh.count; i++) {
      const { pos: p, nose: n, up: u, size: s, step } = rats.rat(i, this.t, rat), o = i * 16, sway = 0.16 * Math.sin(step), hop = 0.018 * Math.abs(Math.cos(step)) * s;
      // (the nose swings a little from side to side as the feet go)
      let rx = u.y * n.z - u.z * n.y, ry = u.z * n.x - u.x * n.z, rz = u.x * n.y - u.y * n.x;
      const l = (Math.hypot(rx, ry, rz) || 1); rx /= l; ry /= l; rz /= l;
      const c = Math.cos(sway), d = Math.sin(sway), fx = n.x * c + rx * d, fy = n.y * c + ry * d, fz = n.z * c + rz * d, sx = rx * c - n.x * d, sy = ry * c - n.y * d, sz = rz * c - n.z * d;
      e[o] = sx * s; e[o + 1] = sy * s; e[o + 2] = sz * s; e[o + 4] = u.x * s; e[o + 5] = u.y * s; e[o + 6] = u.z * s; e[o + 8] = fx * s; e[o + 9] = fy * s; e[o + 10] = fz * s;
      e[o + 12] = p.x + u.x * hop; e[o + 13] = p.y + u.y * hop; e[o + 14] = p.z + u.z * hop;
      if (i === rats.purse && s > 0.1) { purse.visible = true; purse.position.set(p.x + u.x * 0.2 * s + n.x * 0.16, p.y + u.y * 0.2 * s + n.y * 0.16, p.z + u.z * 0.2 * s + n.z * 0.16); purse.scale.setScalar(s); }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
}

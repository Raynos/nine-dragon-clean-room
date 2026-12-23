// The lamps of src/life/lamps.ts: an iron post with an arm, and a paper lantern on it that is out or burns. One that he lights flares up for a moment.
import * as THREE from 'three/webgpu';
import { lanternShape, paper } from './hoops';
import type { LampsAt } from './lamps';

/** how far up the lantern hangs, how far out, and its size (m) */ export const HIGH = 2.35; const OUT = 0.42, SIZE = 0.23, FLARE = 0.7;
export class LampsLook {
  readonly group = new THREE.Group(); private readonly on = paper(0xffa347, 2.6); private readonly off = new THREE.MeshStandardNodeMaterial({ color: 0xb9a688, roughness: 0.9 }); private readonly all: { mesh: THREE.Mesh; flare: number }[];
  constructor(at: LampsAt) {
    const { lamps } = at, n = lamps.length, iron = new THREE.MeshStandardNodeMaterial({ color: 0x3b3733, roughness: 0.55, metalness: 0.7 }), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1); this.group.name = `lamps ${at.id}`;
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.032, 0.045, HIGH + 0.5, 8), iron, n), foot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.19, 0.07, 12), iron, n), arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, OUT + 0.06), iron, n), cord = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.007, 0.007, 0.2, 5), iron, n), shape = lanternShape(SIZE);
    this.all = lamps.map(({ at: { x, y, z }, arm: a }, i) => {
      const dx = Math.sin(a), dz = Math.cos(a), top = y + HIGH + 0.42; q.setFromAxisAngle(up, a); pole.setMatrixAt(i, m.makeTranslation(x, y + (HIGH + 0.5) / 2, z)); foot.setMatrixAt(i, m.makeTranslation(x, y + 0.035, z)); arm.setMatrixAt(i, m.compose(new THREE.Vector3(x + dx * OUT / 2, top, z + dz * OUT / 2), q, one)); cord.setMatrixAt(i, m.makeTranslation(x + dx * OUT, top - 0.1, z + dz * OUT));
      const mesh = new THREE.Mesh(shape, this.off); mesh.position.set(x + dx * OUT, y + HIGH + 0.1, z + dz * OUT); mesh.castShadow = true; return { mesh, flare: 0 };
    });
    for (const x of [pole, foot, arm, cord]) { x.castShadow = true; x.frustumCulled = false; } this.group.add(pole, foot, arm, cord, ...this.all.map((l) => l.mesh));
  }
  /** which of them burn */
  show(lit: (n: number) => boolean): void { this.all.forEach((l, n) => { l.mesh.material = lit(n) ? this.on : this.off; }); }
  /** he has just lit this one */
  flares(n: number): void { const l = this.all[n]!; l.mesh.material = this.on; l.flare = FLARE; }
  draw(dt: number): void { for (const l of this.all) if (l.flare > 0) { l.flare = Math.max(0, l.flare - dt); l.mesh.scale.setScalar(1 + 0.4 * Math.sin(l.flare / FLARE * Math.PI)); } }
  stop(): void { this.group.removeFromParent(); this.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); this.on.dispose(); this.off.dispose(); }
}

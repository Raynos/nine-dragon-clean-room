// The safety lines of the roof crew (foes/m1.ts), all in one draw: slack over the roof while nothing is on them, straight and
// shaking once they hold. Six straight pieces to a line. Cost: one draw and one shadow, whoever is there.
import * as THREE from 'three/webgpu';
import { clamp, lerp } from '../core/rng';
import type { Foe } from './foe';

const PARTS = 6, MOST = 20, UP = new THREE.Vector3(0, 1, 0);
export class Lines {
  readonly rings = new WeakMap<Foe, THREE.Object3D>();
  private readonly belt = new THREE.Vector3();
  readonly mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 6), new THREE.MeshStandardNodeMaterial({ color: 0xa9a294, roughness: 0.6, metalness: 0.15 }), PARTS * MOST);
  private t = 0; private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly s = new THREE.Vector3(); private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3(); private readonly d = new THREE.Vector3();
  constructor() { this.mesh.count = 0; this.mesh.castShadow = true; this.mesh.frustumCulled = false; }
  draw(dt: number, men: readonly Foe[]): void {
    this.t += dt; let n = 0;
    for (const f of men) {
      if (!f.line || f.gone || n + PARTS > MOST * PARTS) continue;
      // His hips turn and rise independently of his collision body. Read
      // the same solved ring the player sees on this frame.
      const held = f.line.held, from = this.rings.get(f)?.getWorldPosition(this.belt)
        ?? this.belt.set(f.pos.x, f.pos.y + (f.alive ? 1 : .2), f.pos.z);
      const to = f.line.at, far = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
      const sag = held ? 0 : clamp(2.6 - far, 0.1, 1) * 0.8, shake = held ? Math.sin(this.t * 38) * 0.006 : 0;
      const at = (k: number, out: THREE.Vector3): THREE.Vector3 => {
        const y = lerp(from.y, to.y, k) - Math.sin(k * Math.PI) * sag;
        // (it lies on the roof, and not in it)
        return out.set(lerp(from.x, to.x, k) + Math.sin(k * Math.PI) * shake, held || f.st === 'air' ? y : Math.max(y, to.y + 0.015), lerp(from.z, to.z, k));
      };
      at(0, this.a);
      for (let i = 1; i <= PARTS; i++) {
        at(i / PARTS, this.b); this.d.subVectors(this.b, this.a); const l = this.d.length() || 1e-4;
        this.q.setFromUnitVectors(UP, this.d.divideScalar(l)); this.a.add(this.b).multiplyScalar(0.5);
        this.mesh.setMatrixAt(n++, this.m.compose(this.a, this.q, this.s.set(1, l * 1.02, 1))); this.a.copy(this.b);
      }
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

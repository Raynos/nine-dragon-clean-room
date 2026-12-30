// The safety lines of the roof crew (foes/m1.ts), all in one draw: slack over the roof while nothing is on them, straight and
// shaking once they hold. Six straight pieces to a line. Cost: one draw and one shadow, whoever is there.
import * as THREE from 'three/webgpu';
import type { SpringCamera } from '../actors/camera';
import type { Vec } from '../core/hook';
import { clamp, lerp } from '../core/rng';
import type { Foe } from './foe';

/** Follow the first guard down from the walk over the far rail.
 *  Leave aim alone. The same camera boom still tests every obstacle. */
export function firstJump(cam: SpringCamera, feet: Vec, from: Vec) {
  const shot = { boom: .74, tilt: 0, rise: -.2 };
  const x = from.x - feet.x, z = from.z - feet.z;
  const forward = -x * Math.sin(cam.yaw) - z * Math.cos(cam.yaw);
  let active = forward > .58 * Math.hypot(x, z) && cam.handsOff > .18 && Math.abs(cam.pitch) < .28;
  const ease = (t: number) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
  let time = 0, weight = 0;
  return { shot, tick(dt: number) {
    if (time >= 1.55) return;
    time += dt;
    if (cam.handsOff < .08) active = false;
    weight = active ? ease(time / .47) * (1 - ease((time - .62) / .93)) : Math.max(0, weight - 4 * dt);
    shot.boom = .74 + .68 * weight;
    shot.rise = -.2 + .915 * weight;
    shot.tilt = clamp(.177 - cam.pitch - cam.shot.tilt, -.05, .295) * weight;
  } };
}

const PARTS = 6, MOST = 20, UP = new THREE.Vector3(0, 1, 0);
export class Lines {
  readonly rings = new WeakMap<Foe, THREE.Object3D>();
  private readonly belt = new THREE.Vector3();
  readonly mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 6), new THREE.MeshStandardNodeMaterial({ color: 0xa9a294, roughness: 0.6, metalness: 0.15 }), PARTS * MOST);
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly s = new THREE.Vector3(); private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3(); private readonly d = new THREE.Vector3();
  constructor() { this.mesh.count = 0; this.mesh.castShadow = true; this.mesh.frustumCulled = false; }
  draw(men: readonly Foe[]): void {
    let n = 0;
    for (const f of men) {
      if (!f.line || f.gone || n + PARTS > MOST * PARTS) continue;
      // His hips turn and rise independently of his collision body. Read
      // the same solved ring the player sees on this frame.
      const held = f.line.held, from = this.rings.get(f)?.getWorldPosition(this.belt)
        ?? this.belt.set(f.pos.x, f.pos.y + (f.alive ? 1 : .2), f.pos.z);
      const { at: clip, guide } = f.line;
      // Reserve the final segment for the drop from the top pipe to
      // the clip as soon as a straight run would cut through the pipe.
      let to = clip;
      if (guide && (held || f.st === 'air')) {
        const dx = guide.x - clip.x, dz = guide.z - clip.z;
        const along = ((from.x - clip.x) * dx + (from.z - clip.z) * dz) / (dx * dx + dz * dz);
        if (along > 1 && from.y - clip.y < (guide.y - clip.y) * along) to = guide;
      }
      const parts = to === clip ? PARTS : PARTS - 1, far = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
      const sag = held || f.st === 'air' ? 0 : clamp(2.6 - far, 0.1, 1) * 0.8, shake = f.line.tremor * .024;
      const at = (k: number, out: THREE.Vector3): THREE.Vector3 => {
        const y = lerp(from.y, to.y, k) - Math.sin(k * Math.PI) * sag;
        // (it lies on the roof, and not in it)
        return out.set(lerp(from.x, to.x, k) + Math.sin(k * Math.PI) * shake, held || f.st === 'air' ? y : Math.max(y, to.y + 0.015), lerp(from.z, to.z, k));
      };
      at(0, this.a);
      for (let i = 1; i <= PARTS; i++) {
        if (i > parts) this.b.copy(clip); else at(i / parts, this.b);
        this.d.subVectors(this.b, this.a); const l = this.d.length() || 1e-4;
        this.q.setFromUnitVectors(UP, this.d.divideScalar(l)); this.a.add(this.b).multiplyScalar(0.5);
        this.mesh.setMatrixAt(n++, this.m.compose(this.a, this.q, this.s.set(1, l * 1.02, 1))); this.a.copy(this.b);
      }
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

// Only the meshes are transient. Colliders, story and machinery state remain
// owned by the simulation even when a train or a cut takes us away.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';

interface SetPiece {
  group: THREE.Group;
  /** Release borrowed detail before walking the resources owned by this set. */
  detachDetails?(): void;
}

function release(set: SetPiece): void {
  set.detachDetails?.();
  set.group.removeFromParent();
  const materials = new Set<THREE.Material>(), buffers = new Set<THREE.BufferGeometry>();
  const labels = new Set<THREE.CanvasTexture>();
  set.group.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o instanceof THREE.InstancedMesh) o.dispose();
    buffers.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      materials.add(m);
      // Lettering belongs to a room. Never dispose the shared noise, light
      // fields or environment textures used by the rest of the street.
      if (m.map instanceof THREE.CanvasTexture) labels.add(m.map);
    }
  });
  for (const g of buffers) g.dispose();
  for (const m of materials) m.dispose();
  for (const t of labels) t.dispose();
}

/** Distance to the existing visibility boundary, in metres. A small lead
 * allows for sprinting. Wait considerably longer to release a view so that
 * pacing back and forth across the same corner cannot churn its resources. */
export class Nearby<T extends SetPiece> {
  view: T | null = null;
  private away = -1;
  constructor(private readonly make: () => T, private readonly distance: (eye: Vec) => number,
    private readonly mounted?: (group: THREE.Group) => void, private readonly lead = 6) {}

  update(eye: Vec, time: number, force = false): void {
    const gap = force ? 0 : this.distance(eye);
    if (gap <= this.lead && !this.view) {
      this.view = this.make();
      this.mounted?.(this.view.group);
    }
    if (gap <= 22 || !this.view) this.away = -1;
    else if (this.away < 0) this.away = time;
    else if (time - this.away >= 3) {
      release(this.view);
      this.view = null;
      this.away = -1;
    }
  }
}

export function sphere(x: number, y: number, z: number, r: number) {
  return (p: Vec) => Math.hypot(p.x - x, p.y - y, p.z - z) - r;
}

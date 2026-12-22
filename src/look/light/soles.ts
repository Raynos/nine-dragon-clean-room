// Where somebody stands, the floor is dark under his soles, and softly so round his feet (FloorShade of the crowds, src/crowd). The
// lamps' own shade knows houses only, so without this the hero and whoever he fights seem to float. It takes the feet from the
// bones and the floor from the place's boxes: no height has to be told to it, and in the air there is none.
//
// Cost: one draw for everybody, and one short ray down for each foot nearer than FAR.
import * as THREE from 'three/webgpu';
import { cameraPosition, normalize } from '../tsl';
import { FloorShade } from '../../crowd/floor-shade';
import type { Boxes } from './boxes';

/** m from the lens; and how far under a foot the floor is looked for */
const FAR = 30, DEEP = 0.7, NEARER = 0.05;
/** an ankle's and a toe joint's height over the floor when the sole is flat on it (m) */
const ANKLE = 0.1, TOE = 0.035;
/** a dark place of one's own size: the crowds' are as big as a shoe and hidden by it, for they are seen from farther off. Which way, how long (less 0.3 m, below 0), how dark, how wide */
type Put = { put(x: number, y: number, z: number, dx: number, dz: number, long: number, dark: number, wide: number): void };
type Feet = { ankle: THREE.Bone; toe: THREE.Object3D | null }[];

export class Soles {
  readonly shade = new FloorShade(96);
  /** (held weakly: who has left for good must be free to go, and nobody has to say so; who comes back still has his feet) */
  private readonly all = new Set<WeakRef<THREE.Object3D>>(); private readonly feet = new WeakMap<THREE.Object3D, Feet>(); private readonly a = new THREE.Vector3(); private readonly t = new THREE.Vector3();
  constructor(private readonly boxes: Boxes) {
    // (stones are drawn uneven, a little over the box he stands on, and would bury it: drawn so much nearer along the same look, it stays where it is in the picture)
    const m = this.shade.material as { positionNode: unknown }, p = m.positionNode as any; m.positionNode = p.add(normalize(cameraPosition.sub(p)).mul(NEARER)); // eslint-disable-line @typescript-eslint/no-explicit-any
  }
  get mesh(): THREE.Mesh { return this.shade.mesh; }
  dispose(): void { this.shade.mesh.geometry.dispose(); this.shade.material.dispose(); }
  /** everybody with feet in here casts it from now on; asked twice, nothing changes */
  on(body: THREE.Object3D): void {
    if (this.feet.has(body)) return; const feet: Feet = [], had = new Set<THREE.Object3D>();
    body.traverse((o) => { if (!(o as THREE.SkinnedMesh).isSkinnedMesh) return; for (const b of (o as THREE.SkinnedMesh).skeleton.bones) if (/foot/i.test(b.name) && !/ik|twist|end/i.test(b.name) && !had.has(b)) { had.add(b); feet.push({ ankle: b, toe: b.children.find((c) => (c as THREE.Bone).isBone) ?? null }); } });
    if (feet.length) { this.feet.set(body, feet); this.all.add(new WeakRef(body)); }
  }
  private within(x: number, y: number, z: number): boolean { const { at } = this.boxes; return this.boxes.near(x, y, z, x, y, z).some((n) => { const o = n * 6; return x > at[o]! && y > at[o + 1]! && z > at[o + 2]! && x < at[o + 3]! && y < at[o + 4]! && z < at[o + 5]!; }); }
  /** once a picture */
  frame(scene: THREE.Object3D, eye: THREE.Vector3): void {
    const { shade, a, t } = this, put = shade as unknown as Put; shade.begin(scene);
    for (const ref of this.all) {
      const body = ref.deref(), feet = body && this.feet.get(body); if (!body || !feet) { this.all.delete(ref); continue; }
      let top: THREE.Object3D | null = body, seen = true; while (top) { if (!top.visible) seen = false; if (top === scene) break; top = top.parent; } if (!seen || !top) continue;
      let x = 0, z = 0, n = 0, floor = -Infinity, far = 0;
      for (const { ankle, toe } of feet) {
        a.setFromMatrixPosition(ankle.matrixWorld); if ((far = a.distanceTo(eye)) > FAR) break;
        if (toe) t.setFromMatrixPosition(toe.matrixWorld); else t.set(0, 0.15, 0).applyMatrix4(ankle.matrixWorld);
        const X = (a.x + t.x) / 2, Z = (a.z + t.z) / 2, from = Math.max(a.y, t.y) + 0.2, deep = this.boxes.ray(X, from, Z, 0, -1, 0, DEEP);
        // (the light's boxes are coarse: before a door he may stand inside one, and then his own height has to do)
        let y = from - deep; if (deep >= DEEP) { if (!this.within(X, from, Z)) continue; y = body.matrixWorld.elements[13]!; }
        const up = Math.max(0, Math.min(a.y - ANKLE, t.y - TOE) - y);
        put.put(X, y, Z, t.x - a.x, t.z - a.z, -0.3, Math.max(0, 1 - up / 0.12), 0.38); x += a.x; z += a.z; n++; floor = Math.max(floor, y);
      }
      if (n) put.put(x / n, floor, z / n, 0, 1, -0.8, 0.72 * Math.min(1, (FAR - far) / 6), 1.1);
    }
    shade.end();
  }
}

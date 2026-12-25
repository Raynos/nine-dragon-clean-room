// Where somebody stands, the floor is dark under his soles, and softly so round his feet (FloorShade of the crowds, src/crowd). The
// lamps' own shade knows houses only, so without this the hero and whoever he fights seem to float. It takes the feet from the
// bones and the floor from the place's boxes: no height has to be told to it, and in the air there is none.
//
// Cost: one draw for everybody, and one short ray down for each foot nearer than `far`: in every picture up to CLOSE from the lens, in every second one beyond.
import * as THREE from 'three/webgpu';
import { cameraPosition, normalize } from '../tsl';
import { FloorShade } from '../../crowd/floor-shade';
import type { Boxes } from './boxes';

/** m from the lens, if the place names none; from where on they are looked at only in every second picture; and how far under a foot the floor is looked for */
const FAR = 30, CLOSE = 6, DEEP = 0.7, NEARER = 0.05;
/** an ankle's and a toe joint's height over the floor when the sole is flat on it (m) */
const ANKLE = 0.1, TOE = 0.035;
/** a dark place of one's own size: the crowds' are as big as a shoe and hidden by it, for they are seen from farther off. Which way, how long (less 0.3 m, below 0), how dark, how wide */
type Put = { put(x: number, y: number, z: number, dx: number, dz: number, long: number, dark: number, wide: number): void };
/** where floors are: how far a ray gets, at most `far`; and whether a place lies inside something. The light's own boxes, or (the city) what one walks on */
export interface Floors { /** m from the lens: nobody has it farther off */ far?: number; ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number): number; inside(x: number, y: number, z: number): boolean }
/** the light's boxes as floors */
export const floorsOf = (boxes: Boxes): Floors => ({ ray: (x, y, z, dx, dy, dz, far) => boxes.ray(x, y, z, dx, dy, dz, far), inside: (x, y, z) => { const { at } = boxes; return boxes.near(x, y, z, x, y, z).some((n) => { const o = n * 6; return x > at[o]! && y > at[o + 1]! && z > at[o + 2]! && x < at[o + 3]! && y < at[o + 4]! && z < at[o + 5]!; }); } });
type Put8 = Parameters<Put['put']>;
type Feet = { all: { ankle: THREE.Bone; toe: THREE.Object3D | null }[]; /** what was laid down for them last */ puts: Put8[]; far: number; turn: number };

export class Soles {
  readonly shade = new FloorShade(96);
  /** (held weakly: who has left for good must be free to go, and nobody has to say so; who comes back still has his feet) */
  private readonly all = new Set<WeakRef<THREE.Object3D>>(); private readonly feet = new WeakMap<THREE.Object3D, Feet>(); private readonly a = new THREE.Vector3(); private readonly t = new THREE.Vector3();
  private pictures = 0; private readonly far: number;
  constructor(private readonly boxes: Floors) {
    this.far = boxes.far ?? FAR;
    // (stones are drawn uneven, a little over the box he stands on, and would bury it: drawn so much nearer along the same look, it stays where it is in the picture)
    const m = this.shade.material as { positionNode: unknown }, p = m.positionNode as any; m.positionNode = p.add(normalize(cameraPosition.sub(p)).mul(NEARER)); // eslint-disable-line @typescript-eslint/no-explicit-any
  }
  get mesh(): THREE.Mesh { return this.shade.mesh; }
  dispose(): void { this.shade.mesh.geometry.dispose(); this.shade.material.dispose(); }
  /** everybody with feet in here casts it from now on; asked twice, nothing changes */
  on(body: THREE.Object3D): void {
    if (this.feet.has(body)) return; const feet: Feet['all'] = [], had = new Set<THREE.Object3D>();
    body.traverse((o) => { if (!(o as THREE.SkinnedMesh).isSkinnedMesh) return; for (const b of (o as THREE.SkinnedMesh).skeleton.bones) if (/foot/i.test(b.name) && !/ik|twist|end/i.test(b.name) && !had.has(b)) { had.add(b); feet.push({ ankle: b, toe: b.children.find((c) => (c as THREE.Bone).isBone) ?? null }); } });
    if (feet.length) { this.feet.set(body, { all: feet, puts: [], far: 0, turn: this.all.size % 2 }); this.all.add(new WeakRef(body)); }
  }
  /** once a picture */
  frame(scene: THREE.Object3D, eye: THREE.Vector3): void {
    const { shade, a, t, far: FAR } = this, lays = shade as unknown as Put; shade.begin(); this.pictures++;
    for (const ref of this.all) {
      const body = ref.deref(), feet = body && this.feet.get(body); if (!body || !feet) { this.all.delete(ref); continue; }
      let top: THREE.Object3D | null = body, seen = true; while (top) { if (!top.visible) seen = false; if (top === scene) break; top = top.parent; } if (!seen || !top) { feet.puts.length = 0; continue; }
      if (feet.puts.length && feet.far > CLOSE && this.pictures % 2 !== feet.turn) { for (const p of feet.puts) lays.put(...p); continue; }
      feet.puts.length = 0; const put = (...p: Put8): void => { feet.puts.push(p); lays.put(...p); };
      const stood: [number, number, number, number, number, number][] = []; let x = 0, z = 0, n = 0, floor = -Infinity, deepest = Infinity, far = 0;
      for (const { ankle, toe } of feet.all) {
        a.setFromMatrixPosition(ankle.matrixWorld); feet.far = far = a.distanceTo(eye); if (far > FAR) break;
        if (toe) t.setFromMatrixPosition(toe.matrixWorld); else t.set(0, 0.15, 0).applyMatrix4(ankle.matrixWorld);
        const X = (a.x + t.x) / 2, Z = (a.z + t.z) / 2, from = Math.max(a.y, t.y) + 0.2, deep = this.boxes.ray(X, from, Z, 0, -1, 0, DEEP);
        // (the light's boxes are coarse: before a door he may stand inside one, and then his own height has to do)
        let y = from - deep; if (deep >= DEEP) { if (!this.boxes.inside(X, from, Z)) continue; y = body.matrixWorld.elements[13]!; }
        const up = Math.max(0, Math.min(a.y - ANKLE, t.y - TOE) - y);
        stood.push([X, y, Z, up, t.x - a.x, t.z - a.z]); x += a.x; z += a.z; n++; floor = Math.max(floor, y); deepest = Math.min(deepest, y);
      }
      // (seen from the side, as on a stair, the shoe hides less of its own dark: a little less of it there, and wider)
      const level = floor - deepest < .06, fades = Math.max(0, Math.min(1, (FAR - far) / 6)); for (const [fx, fy, fz, up, dx, dz] of stood) put(fx, fy, fz, dx, dz, -0.3, (level ? 1 : 0.85) * Math.max(0, 1 - up / 0.12) * fades, level ? 0.38 : 0.44);
      // (on a stair one foot stands higher, and a disc round both would hang in the air over the lower step: each foot has one of its own there, wider than the shoe that hides the other)
      if (n && level) put(x / n, floor, z / n, 0, 1, -0.8, 0.72 * fades, 1.1);
      else for (const [fx, fy, fz, up] of stood) put(fx, fy, fz, 0, 1, -0.4, 0.75 * Math.max(0, 1 - up / 0.9) * fades, 0.8);
    }
    shade.end();
  }
}

// The curtains of the top bunks in Chow's hall. They hang still, and stir when she knocks on a post, but in her second round all of them hang still but one:
// there she comes down. In the hall's own metres (chow.ts).
import * as THREE from 'three/webgpu';
import { hash2 } from '../../core/rng';
import { AISLES, HALL } from './chow';

const LONG = 1.86, DROP = 0.74, TOP = 2.47, BAY = 2, N = HALL.long / BAY, TINTS = [0x7a2f26, 0x35606b, 0x8a6a30, 0x55613c, 0x6f655a];
interface One { x: number; z: number; turn: number; stir: number; seed: number }
export class ChowCurtains {
  readonly group = new THREE.Group(); private readonly mesh: THREE.InstancedMesh; private readonly all: One[]; private readonly gone: { dispose(): void }[]; private t = 0;
  private readonly m = new THREE.Matrix4(); private readonly p = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(0, 0, 0, 'YXZ'); private readonly s = new THREE.Vector3(1, 1, 1);
  constructor() {
    this.all = AISLES.flatMap((x) => ([1, -1] as const).flatMap((side) => Array.from({ length: N }, (_, k): One => ({ x: x - side * (HALL.aisle / 2 - 0.012), z: -HALL.long / 2 + (k + 0.5) * BAY, turn: (side * Math.PI) / 2, stir: 0, seed: hash2(k + 1, Math.round(x * 10) + side) * 6 }))));
    // (cloth in folds, its upper edge at 0)
    const g = new THREE.PlaneGeometry(LONG, DROP, 40, 5).translate(0, -DROP / 2, 0), at = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) * 21) * 0.028 * (0.4 - at.getY(i))); g.computeVertexNormals();
    const cloth = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide }); this.mesh = new THREE.InstancedMesh(g, cloth, this.all.length); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.gone = [g, cloth];
    const c = new THREE.Color(); this.all.forEach((o, i) => { this.mesh.setColorAt(i, c.setHex(TINTS[Math.floor(o.seed * 7) % TINTS.length]!)); this.lay(o, i); }); this.group.add(this.mesh); this.group.name = 'curtains';
  }
  private lay(o: One, i: number): void {
    const { m, p, q, e, s, t } = this, k = o.stir; e.set(-k * (0.28 + 0.24 * Math.sin(t * 9 + o.seed)), o.turn, k * 0.05 * Math.sin(t * 7)); s.set(1, 1, 1 + k * 0.6);
    this.mesh.setMatrixAt(i, m.compose(p.set(o.x, TOP, o.z), q.setFromEuler(e), s)); this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** somebody or something has touched the one nearest to that place of the hall */
  stirs(x: number, z: number, much = 0.5): void { let best = this.all[0]!, d = Infinity; for (const o of this.all) { const l = Math.hypot(o.x - x, o.z - z); if (l < d) { d = l; best = o; } } best.stir = Math.max(best.stir, much); }
  draw(dt: number): void { this.t += dt; this.all.forEach((o, i) => { if (o.stir <= 0) return; o.stir = Math.max(0, o.stir - dt * 0.9); this.lay(o, i); }); }
  end(): void { this.group.removeFromParent(); this.mesh.dispose(); for (const g of this.gone) g.dispose(); }
}

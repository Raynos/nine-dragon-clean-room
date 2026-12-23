// The ash that falls under the coils: forty flakes round the lens, eight of them or so in the picture, and no more. Each has its place in the hollow and falls through it; the box they
// fall in goes along with the lens, and at its sides they shrink to nothing, so that none is seen coming or going.
import * as THREE from 'three/webgpu';
import { hash2 } from '../../core/rng';
import { PIECE, TURN, toHollow } from './where';

const COUNT = 40, BOX = [5.6, 3.6, 5.6] as const;
/** a curled scrap, a hand's breadth when it is near the lens and a crumb in truth: 3 to 7 cm */
function scrap(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 0.7, 4, 3), p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = 1 - 0.45 * hash2(i, 71) * (Math.abs(x) > 0.3 || Math.abs(y) > 0.3 ? 1 : 0); p.setXYZ(i, x * k, y * k, x * x * 0.7 - y * 0.25 * x + hash2(i, 72) * 0.08); }
  g.computeVertexNormals(); return g;
}
export class Ash {
  readonly mesh: THREE.InstancedMesh; private seconds = 0; private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(); private readonly at = new THREE.Vector3(); private readonly size = new THREE.Vector3();
  constructor() {
    const by = new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(0.62, 0.62, 0.63), roughness: 1, side: THREE.DoubleSide }); this.mesh = new THREE.InstancedMesh(scrap(), by, COUNT);
    this.mesh.name = 'ash'; this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.rotation.y = (TURN * Math.PI) / 180;
  }
  /** `eye` in the city's metres */
  draw(dt: number, eye: THREE.Vector3): void {
    this.seconds += Math.min(dt, 0.1); const t = this.seconds, o = toHollow(eye), c = [o.q, o.y, o.s] as const;
    for (let i = 0; i < COUNT; i++) {
      const r = (k: number): number => hash2(i + 40, k), slow = 0.22 + r(0) * 0.2, sway = Math.sin(t * (0.5 + r(1) * 0.5) + r(2) * 6), p = [r(3) * 50 + sway * 0.32 + t * 0.07, r(4) * 50 - t * slow, r(5) * 50 + Math.cos(t * 0.6 + r(6) * 6) * 0.28] as const;
      let edge = 1; const at = p.map((v, k) => { const w = BOX[k]!, d = ((((v - c[k]!) % w) + w * 1.5) % w) - w / 2; edge = Math.min(edge, (1 - Math.abs(d) / (w / 2)) * 4); return c[k]! + d; }) as unknown as [number, number, number];
      // only under the roof, not in the floor, and none so near that it fills the picture
      const near = Math.hypot(at[0] - c[0], at[1] - c[1], at[2] - c[2]), in_ = at[0] < 2.8 && at[0] > -9 && at[2] > PIECE[0] - 2 && at[1] > 0.02, k = in_ ? Math.max(0, Math.min(1, edge, (near - 0.7) * 3)) * (0.026 + r(7) ** 2 * 0.045) : 0;
      this.e.set(t * (0.5 + r(8)) + r(9) * 6, t * 0.4 + r(10) * 6, Math.sin(t * 0.9 + r(11) * 6) * 0.9); this.mesh.setMatrixAt(i, this.m.compose(this.at.set(...at), this.q.setFromEuler(this.e), this.size.setScalar(k)));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}

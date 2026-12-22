// One rope from ring to ring (row K14). Its loose end is on his belt, and slack; tied, it snaps tight, quivers, and is still.
import * as THREE from 'three/webgpu';

const PARTS = 28, UP = new THREE.Vector3(0, 1, 0), THICK = 0.02;
/** seconds from the knot until it is tight, and how long it quivers after that */
const PULL = 0.22, QUIVER = 0.9;

export class Rope {
  readonly group = new THREE.Group();
  private readonly parts: THREE.InstancedMesh; private readonly knot: THREE.Mesh;
  private t = -1; private readonly end = new THREE.Vector3(); private readonly loose = new THREE.Vector3(); private shown = false;
  private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3(); private readonly d = new THREE.Vector3(); private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly s = new THREE.Vector3();
  constructor(material: THREE.Material, private readonly from: THREE.Vector3, private readonly to: THREE.Vector3) {
    this.parts = new THREE.InstancedMesh(new THREE.CylinderGeometry(THICK, THICK, 1, 6), material, PARTS); this.parts.frustumCulled = false;
    this.knot = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.034, 8, 14), material); this.knot.position.copy(to); this.group.add(this.parts, this.knot); this.group.visible = false;
  }
  /** `end`: where its loose end is, or null */
  draw(dt: number, tied: boolean, end: THREE.Vector3 | null): void {
    this.group.visible = tied || !!end; this.knot.visible = tied;
    if (!tied) { this.t = -1; this.shown = false; if (end) { this.loose.copy(end); this.lay(end, 0.1 + 0.06 * this.from.distanceTo(end), 0); } return; }
    if (this.t < 0) this.t = this.loose.lengthSq() ? 0 : 99; else this.t += dt;
    if (this.t > PULL + QUIVER) { if (!this.shown) { this.lay(this.to, 0.03, 0); this.knot.scale.setScalar(1); this.shown = true; } return; }
    const k = Math.min(1, this.t / PULL), after = Math.max(0, this.t - PULL);
    this.end.copy(this.loose).lerp(this.to, k * k * (3 - 2 * k));
    this.lay(this.end, 0.03 + (0.1 + 0.06 * this.from.distanceTo(this.to)) * (1 - k * k), k < 1 ? 0 : 0.09 * Math.exp(-4 * after) * Math.sin(after * 55));
    this.knot.scale.setScalar(1 + 0.5 * Math.exp(-6 * this.t));
  }
  /** `sag` out and down in its middle; `shiver` to the side (m) */
  private lay(to: THREE.Vector3, sag: number, shiver: number): void {
    const point = (u: number, out: THREE.Vector3): THREE.Vector3 => { const w = 4 * u * (1 - u); out.copy(this.from).lerp(to, u); out.x += w * (0.05 + sag * 0.35 + shiver); out.y -= w * sag; out.z += Math.sin(u * Math.PI * 2) * shiver; return out; };
    point(0, this.a);
    for (let i = 0; i < PARTS; i++) {
      point((i + 1) / PARTS, this.b); this.d.copy(this.b).sub(this.a); const l = this.d.length() || 1e-4; this.q.setFromUnitVectors(UP, this.d.divideScalar(l));
      this.parts.setMatrixAt(i, this.m.compose(this.a.lerp(this.b, 0.5), this.q, this.s.set(1, l * 1.04, 1))); this.a.copy(this.b);
    }
    this.parts.instanceMatrix.needsUpdate = true;
  }
}

// What one sees of Szeto's rivets, and the light they throw: an orange dot, the line it draws across the dark, and the glow where it lies. The lamps are the
// district's own (Looks.carries): they are told where through `glowsOf`, and nobody else has to know of her.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { rivetAt, SZETO, type Rivet } from './szeto';

/** a light of hers: where, and how much of it, 0 to 1 */
export interface Glow { at: Vec; much: number }
/** her fire is the first, the rest are rivets: the latest ones, so many */
export const GLOWS = 5;
const all = new WeakMap<object, Glow[]>();
/** by the scene. Always the same ones, dark while she is not there */
export function glowsOf(scene: object): readonly Glow[] { let g = all.get(scene); if (!g) all.set(scene, (g = Array.from({ length: GLOWS }, () => ({ at: { x: 0, y: -50, z: 0 }, much: 0 })))); return g; }

const MOST = 10, TAIL = 0.13;
/** how hot it is: bright in the tongs and in the air, and four seconds later black */
const heat = (r: Rivet): number => (r.how === 'lies' ? Math.max(0, 1 - (r.t / SZETO.glows) ** 1.6) : 1);
export class RivetView {
  readonly group = new THREE.Group(); private readonly dots: THREE.InstancedMesh; private readonly tails: THREE.InstancedMesh; private readonly gone: { dispose(): void }[]; private readonly lights: Glow[]; private t = 0;
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3(); private readonly s = new THREE.Vector3(); private readonly c = new THREE.Color(); private readonly up = new THREE.Vector3(0, 1, 0);
  constructor(scene: object, /** beside it her fire burns */ private readonly forge: Vec) {
    this.lights = glowsOf(scene) as Glow[]; const dot = new THREE.CapsuleGeometry(0.026, 0.05, 3, 8), tail = new THREE.CylinderGeometry(0.02, 0.002, 1, 6, 1, true).translate(0, -0.5, 0), hot = new THREE.MeshBasicNodeMaterial(), line = new THREE.MeshBasicNodeMaterial({ transparent: true, opacity: 0.6, depthWrite: false }); this.gone = [dot, tail, hot, line];
    this.dots = new THREE.InstancedMesh(dot, hot, MOST); this.tails = new THREE.InstancedMesh(tail, line, MOST); for (const m of [this.dots, this.tails]) { m.frustumCulled = false; m.count = 0; for (let i = 0; i < MOST; i++) m.setColorAt(i, this.c.setRGB(1, 1, 1)); this.group.add(m); } this.group.name = 'rivets';
  }
  /** `fire`: how much her forge gives, 0 with its lid on */
  draw(dt: number, rivets: readonly Rivet[], fire: number): void {
    this.t += dt; const { dots, tails, lights, m, q, a, b, s, c, up } = this, now = rivets.slice(-MOST); dots.count = tails.count = now.length;
    now.forEach((r, i) => {
      const p = r.how === 'hand' || r.how === 'lies' ? r.to : rivetAt(r), k = heat(r), flies = r.how === 'flies' || r.how === 'back'; a.set(p.x, p.y + (r.how === 'lies' ? 0.03 : 0), p.z);
      dots.setMatrixAt(i, m.compose(a, q.setFromAxisAngle(up, i).multiply(new THREE.Quaternion(0, 0, 0.7071, 0.7071)), s.set(1, 1, 1))); dots.setColorAt(i, c.setRGB(9 * k + 0.05, 3.2 * k * k + 0.03, 0.7 * k ** 3 + 0.02));
      if (flies) { const u = rivetAt({ ...r, t: Math.max(0, r.t - TAIL) }); b.set(p.x - u.x, p.y - u.y, p.z - u.z); const l = b.length(); tails.setMatrixAt(i, m.compose(a, q.setFromUnitVectors(up, l > 1e-4 ? b.divideScalar(l) : b.set(0, 1, 0)), s.set(1, Math.max(0.01, l), 1))); } else tails.setMatrixAt(i, m.makeScale(0, 0, 0)); tails.setColorAt(i, c.setRGB(5, 1.5, 0.3));
    });
    for (const x of [dots, tails]) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; }
    // the fire trembles; a rivet's light goes with its heat
    lights.forEach((g, i) => { if (!i) { g.at = { x: this.forge.x, y: this.forge.y + 1.1, z: this.forge.z }; g.much = fire * (0.9 + 0.1 * Math.sin(this.t * 9.1) * Math.sin(this.t * 5.3)); return; } const r = rivets[rivets.length - i]; if (!r) { g.much = 0; return; } const p = r.how === 'hand' || r.how === 'lies' ? r.to : rivetAt(r); g.at = { x: p.x, y: p.y + (r.how === 'lies' ? 0.3 : 0), z: p.z }; g.much = heat(r) * (r.how === 'hand' ? 0.45 : 1); });
  }
  end(): void { this.group.removeFromParent(); for (const g of this.lights) g.much = 0; this.dots.dispose(); this.tails.dispose(); for (const g of this.gone) g.dispose(); }
}

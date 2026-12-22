// The air itself (row K14): dust in the light of his lamp, and a drop here and there. Where the air moves it is drawn out
// into short strokes that all go one way; in a dead end it hangs. No rules here: `Air` (air.ts) has the way it goes.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Air } from './air';

/** m/s in a full draught; how far round the lamp it is drawn, up and down less (m) */
const FAST = 3.4, ROUND = 4.2, HIGH = 1.5;
interface Room { x0: number; x1: number; z0: number; z1: number; floor: number; ceil: number }
const X = new THREE.Vector3(1, 0, 0);

export class Drift {
  readonly mesh: THREE.InstancedMesh;
  private readonly at: Vec[]; private readonly own: { slow: number; big: number; t: number; drop: boolean }[];
  private readonly m = new THREE.Matrix4(); private readonly p = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly s = new THREE.Vector3(); private readonly way = new THREE.Vector3(); private readonly c = new THREE.Color();
  constructor(private readonly air: Air, private readonly rooms: readonly Room[], n: number) {
    this.at = Array.from({ length: n }, () => ({ x: 1e6, y: 0, z: 0 }));
    this.own = this.at.map((_, i) => ({ slow: 0.6 + 0.6 * Math.random(), big: 0.5 + Math.random(), t: Math.random() * 9, drop: i % 9 === 0 }));
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 5, 4), new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), n);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
    for (let i = 0; i < n; i++) this.mesh.setColorAt(i, this.c.setRGB(0, 0, 0));
  }
  private free(p: Vec): boolean { return this.rooms.some((r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 && p.y > r.floor && p.y < r.ceil); }
  /** `lamp`: where the light is, and how much of it there is. `eye`: right before the lens there is no dust */
  draw(dt: number, lamp: THREE.Vector3, light: number, blue: number, eye: Readonly<Vec>): void {
    this.mesh.visible = light > 0; if (!light) return;
    this.at.forEach((p, i) => {
      const o = this.own[i]; o.t += dt;
      if (Math.abs(p.x - lamp.x) > ROUND || Math.abs(p.z - lamp.z) > ROUND || Math.abs(p.y - lamp.y) > HIGH || !this.free(p)) {
        p.x = lamp.x + (Math.random() * 2 - 1) * ROUND; p.y = lamp.y + (Math.random() * 2 - 1) * HIGH; p.z = lamp.z + (Math.random() * 2 - 1) * ROUND;
      }
      const here = this.air.at(p), vx = here.x * FAST * o.slow, vz = here.z * FAST * o.slow, vy = o.drop && Math.hypot(here.x, here.z) > 0.1 ? -0.5 : 0.05 * Math.sin(o.t * 0.7 + i), v = Math.hypot(vx, vy, vz);
      p.x += (vx + 0.04 * Math.sin(o.t + i)) * dt; p.y += vy * dt; p.z += (vz + 0.04 * Math.cos(o.t * 0.8 + i)) * dt;
      const far = Math.hypot(p.x - lamp.x, p.y - lamp.y, p.z - lamp.z), near = Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z), shine = this.free(p) ? 0.8 * light * Math.max(0, 1 - far / ROUND) ** 1.3 * Math.min(1, Math.max(0, near / 1.4 - 0.7)) : 0, thin = (o.drop ? 0.006 : 0.0035) * o.big * Math.min(1, near / 3.5);
      if (v > 0.2) this.q.setFromUnitVectors(X, this.way.set(vx / v, vy / v, vz / v)); else this.q.identity();
      this.mesh.setMatrixAt(i, this.m.compose(this.p.set(p.x, p.y, p.z), this.q, this.s.set(thin + v * 0.024, thin, thin)));
      this.mesh.setColorAt(i, o.drop ? this.c.setRGB(0.5 * shine, 0.6 * shine, 0.75 * shine) : this.c.setRGB((0.95 - 0.8 * blue) * shine, (0.6 - 0.25 * blue) * shine, (0.28 + 0.7 * blue) * shine));
    });
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true;
  }
}

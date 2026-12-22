// The air itself (row K14): dust in the light of his lamp, and a drop here and there. Where the air moves it is drawn out
// into short strokes that all go one way, thick at the head and thin at the tail, and more of it runs along the floor; before a
// dead end it sinks, and in one it hangs. No rules here: `Air` (air.ts) has the way it goes.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Air } from './air';

/** m/s in a full draught; how far round the lamp it is drawn, up and down less (m) */
const FAST = 3.4, ROUND = 4.2, HIGH = 1.5;
/** what runs along the floor is seen from farther off, so that a mouth tells before he is in it (m) */
const FLOOR = 8.5;
interface Room { x0: number; x1: number; z0: number; z1: number; floor: number; ceil: number }
const X = new THREE.Vector3(1, 0, 0);

/** a stroke along x: its head thick and bright, its tail thin and gone */
function streak(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(1, 0.12, 2, 6, 3); g.rotateZ(-Math.PI / 2);
  const p = g.getAttribute('position'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(((p.getX(i) + 1) / 2) ** 1.5 + 0.02, i * 3, i * 3 + 3);
  return g.setAttribute('color', new THREE.BufferAttribute(c, 3));
}

export class Drift {
  readonly mesh: THREE.InstancedMesh;
  private readonly at: Vec[]; private readonly own: { slow: number; big: number; t: number; drop: boolean; low: boolean }[];
  private readonly m = new THREE.Matrix4(); private readonly p = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly s = new THREE.Vector3(); private readonly way = new THREE.Vector3(); private readonly c = new THREE.Color();
  constructor(private readonly air: Air, private readonly rooms: readonly Room[], n: number) {
    this.at = Array.from({ length: n }, () => ({ x: 1e6, y: 0, z: 0 }));
    this.own = this.at.map((_, i) => ({ slow: 0.6 + 0.6 * Math.random(), big: 0.5 + Math.random(), t: Math.random() * 9, drop: i % 9 === 0, low: i % 3 === 1 }));
    this.mesh = new THREE.InstancedMesh(streak(), new THREE.MeshBasicNodeMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), n);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
    for (let i = 0; i < n; i++) this.mesh.setColorAt(i, this.c.setRGB(0, 0, 0));
  }
  private free(p: Vec): boolean { return this.rooms.some((r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 && p.y > r.floor && p.y < r.ceil); }
  /** a place on the floor where the air moves, not far from the lamp; none when there is none near */
  private low(p: Vec, lamp: Readonly<Vec>): void {
    for (let i = 0; i < 6; i++) {
      p.x = lamp.x + (Math.random() * 2 - 1) * FLOOR; p.z = lamp.z + (Math.random() * 2 - 1) * FLOOR;
      const r = this.rooms.find((o) => p.x > o.x0 && p.x < o.x1 && p.z > o.z0 && p.z < o.z1 && lamp.y > o.floor && lamp.y < o.ceil + 1); if (!r) continue;
      p.y = r.floor + 0.04 + 0.5 * Math.random() ** 2; const here = this.air.at({ x: p.x, y: p.y + 0.8, z: p.z }); if (Math.hypot(here.x, here.z) > 0.35) return;
    }
    p.x = 1e6;
  }
  /** `lamp`: where the light is, and how much of it there is. `eye`: right before the lens there is no dust */
  draw(dt: number, lamp: THREE.Vector3, light: number, blue: number, eye: Readonly<Vec>): void {
    this.mesh.visible = light > 0; if (!light) return;
    this.at.forEach((p, i) => {
      const o = this.own[i]; o.t += dt;
      if (o.low) { if (Math.abs(p.x - lamp.x) > FLOOR || Math.abs(p.z - lamp.z) > FLOOR || !this.free(p) || o.t > 4) { o.t = Math.random() * 2; this.low(p, lamp); } }
      else if (Math.abs(p.x - lamp.x) > ROUND || Math.abs(p.z - lamp.z) > ROUND || Math.abs(p.y - lamp.y) > HIGH || !this.free(p)) {
        p.x = lamp.x + (Math.random() * 2 - 1) * ROUND; p.y = lamp.y + (Math.random() * 2 - 1) * HIGH; p.z = lamp.z + (Math.random() * 2 - 1) * ROUND;
      }
      const here = this.air.at(o.low ? { x: p.x, y: p.y + 0.8, z: p.z } : p), falls = this.air.sinks(p), goes = FAST * o.slow * (1 - falls), vx = here.x * goes, vz = here.z * goes, vy = falls > 0.05 ? -0.4 * falls : o.drop && Math.hypot(here.x, here.z) > 0.1 ? -0.5 : 0.05 * Math.sin(o.t * 0.7 + i), v = Math.hypot(vx, vy, vz);
      p.x += (vx + 0.04 * Math.sin(o.t + i)) * dt; p.y += vy * dt; p.z += (vz + 0.04 * Math.cos(o.t * 0.8 + i)) * dt;
      const far = Math.hypot(p.x - lamp.x, p.y - lamp.y, p.z - lamp.z), near = Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z), shine = this.free(p) ? 0.8 * light * Math.max(0, 1 - far / (o.low ? FLOOR : ROUND)) ** 1.3 * Math.min(1, Math.max(0, near / 1.4 - 0.7)) : 0, thin = (o.drop ? 0.006 : 0.0035) * o.big * Math.min(1, near / 3.5);
      if (v > 0.2) this.q.setFromUnitVectors(X, this.way.set(vx / v, vy / v, vz / v)); else this.q.identity();
      this.mesh.setMatrixAt(i, this.m.compose(this.p.set(p.x, p.y, p.z), this.q, this.s.set(thin + v * 0.045, thin * (1 + 0.8 * Math.min(1, v)), thin * (1 + 0.8 * Math.min(1, v)))));
      this.mesh.setColorAt(i, o.drop ? this.c.setRGB(0.5 * shine, 0.6 * shine, 0.75 * shine) : this.c.setRGB((0.95 - 0.8 * blue) * shine, (0.6 - 0.25 * blue) * shine, (0.28 + 0.7 * blue) * shine));
    });
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true;
  }
}

// Smoke of the coils: one thin thread over each that burns low, rising from its ember. Threads and no cloud, for a cloud would cost what the street has for its fight.
import * as THREE from 'three/webgpu';
import { float, instanceIndex, sin, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import { HANG } from './coils';
import { TURN, toHollow } from './where';

const HIGH = 3.6, WIDE = 0.7, LOW = HANG.filter((c) => c.lamp || c.y < 5.2);
export class Smoke {
  readonly mesh: THREE.InstancedMesh; private readonly t = uniform(0); private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly up = new THREE.Vector3(0, 1, 0); private readonly at = new THREE.Vector3(); private readonly one = new THREE.Vector3(1, 1, 1);
  constructor() {
    const by = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), { x, y } = uv(), seed = float(instanceIndex).mul(2.4);
    // the thread sways more and grows wider the higher it is; two of them, wound round each other
    const wave = (k: number) => sin(y.mul(7 + k * 2).sub(this.t.mul(0.9)).add(seed.mul(k + 1))).mul(y.mul(0.26).add(0.015)).add(sin(y.mul(17).sub(this.t.mul(1.5)).add(seed)).mul(y.mul(0.05))), thread = (k: number) => smoothstep(y.mul(0.09).add(0.016), 0, x.sub(0.5).sub(wave(k)).abs());
    by.colorNode = vec3(0.62, 0.52, 0.45); by.opacityNode = thread(0).mul(0.6).add(thread(1).mul(0.4)).mul(smoothstep(0, 0.05, y)).mul(float(1).sub(y).pow(1.4)).mul(0.3);
    const g = new THREE.PlaneGeometry(WIDE, HIGH); g.translate(0, HIGH / 2, 0); this.mesh = new THREE.InstancedMesh(g, by, LOW.length); this.mesh.name = 'smoke'; this.mesh.frustumCulled = false; this.mesh.rotation.y = (TURN * Math.PI) / 180;
  }
  /** each turns its broad side to the lens */
  draw(dt: number, eye: THREE.Vector3): void {
    this.t.value += Math.min(dt, 0.1); const o = toHollow(eye);
    for (const [i, c] of LOW.entries()) { const a = c.from + Math.sqrt(c.left) * c.turns * Math.PI * 2, u = Math.sqrt(c.left) * c.r, q = c.q + Math.cos(a) * u, s = c.s + Math.sin(a) * u; this.mesh.setMatrixAt(i, this.m.compose(this.at.set(q, c.y + c.r * 1.25 * (1 - Math.sqrt(c.left) ** 1.15), s), this.q.setFromAxisAngle(this.up, Math.atan2(o.q - q, o.s - s)), this.one)); }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}

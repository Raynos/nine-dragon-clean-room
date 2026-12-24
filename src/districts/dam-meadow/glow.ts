// The fireflies over the grass: each rises, drifts a hand's breadth and goes out, and a while later lights somewhere near. One draw for all of them, laid out anew only while he is near.
import * as THREE from 'three/webgpu';
import { inside } from './plan';
import { Y } from './where';

const MANY = 90, NEAR = 60, FLIES = Array.from({ length: MANY * 3 }, (_, i) => ({ x: -139 + (i * 137 % 401) / 401 * 40, z: -247.5 + (i * 211 % 397) / 397 * 43, up: .25 + (i * 53 % 29) / 29 * 1.3, k: i * 2.39, every: 3.4 + (i * 31 % 17) / 17 * 4 })).filter((f) => inside(f.x, f.z, .6)).slice(0, MANY);
export class Glow {
  readonly mesh: THREE.InstancedMesh; private t = 0; private readonly m = new THREE.Matrix4();
  constructor() { const paint = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(3.4, 3, .7) }); this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.017, 0), paint, FLIES.length); this.mesh.name = 'fireflies'; this.mesh.frustumCulled = false; this.lay(); }
  private lay(): void {
    FLIES.forEach(({ x, z, up, k, every }, i) => { const s = this.t / every + k, a = s - Math.floor(s), lit = Math.max(0, Math.sin(Math.min(1, a / .55) * Math.PI)), n = Math.floor(s); this.m.makeScale(lit, lit, lit).setPosition(x + Math.sin(n * 1.7 + k) * .8 + a * .5, Y + up + a * .5, z + Math.cos(n * 2.3 + k) * .8 + Math.sin(a * 5) * .12); this.mesh.setMatrixAt(i, this.m); }); this.mesh.instanceMatrix.needsUpdate = true;
  }
  draw(dt: number, eye: THREE.Vector3): void { this.t += dt; const near = Math.hypot(eye.x + 113, eye.y - Y, eye.z + 226) < NEAR; this.mesh.visible = near; if (near) this.lay(); }
}

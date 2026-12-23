// The pole on his shoulder, as it is drawn (porter.ts has the rule): it bends with every step, a basket hangs on each end by four ropes, and the fish lie on top,
// so that he sees how many he still has. What falls out lies on the road until the race is over.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Hero } from '../hero/hero';
import { openWestMarket } from '../look/catalogue/west-market';
import { Green } from '../look/green/green';
import { REACH, ROPE, type Pole } from './porter';

/** m over his shoulder's joint that the pole lies; how far its ends hang lower under the load; and how high over the basket's foot its ropes are tied */
const ON = 0.1, SAGS = 0.09, RIM = 0.16, /** the basket's size against the painter's */ SMALL = 0.78, ENDS = [0, 1] as const;
const bamboo = (): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color: 0x9a7434, roughness: 0.5 });

/** one fish on its side, its head to +x, 26 cm long: a body that narrows both ways, and a tail */
function fishShape(): THREE.BufferGeometry {
  const L = 0.26, rings = 12, sides = 10, at: number[] = [], ix: number[] = [];
  for (let i = 0; i <= rings; i++) { const k = i / rings, tail = k < 0.16, half = tail ? 0.036 - k * 0.17 : 0.043 * Math.sin(Math.PI * Math.min(1, (k - 0.1) / 0.9) ** 0.8) ** 0.75 + 0.004, thick = tail ? 0.003 : half * 0.52; for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2; at.push((k - 0.5) * L, Math.sin(a) * thick + 0.02, Math.cos(a) * half); } }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; ix.push(a, b, a + sides, b, b + sides, a + sides); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
interface Falls { mesh: THREE.Mesh; v: THREE.Vector3; floor: number }

export class PoleLook {
  readonly group = new THREE.Group(); private readonly rod: THREE.Mesh; private readonly ropes: THREE.InstancedMesh; private readonly baskets: THREE.Group[] = []; private readonly fish: THREE.Mesh[][] = []; private readonly falls: Falls[] = [];
  private readonly wood = bamboo(); private readonly rope = new THREE.MeshStandardNodeMaterial({ color: 0x8f7c57, roughness: 0.95 }); private readonly skin = new THREE.MeshStandardNodeMaterial({ color: 0xa9b9bd, roughness: 0.24, metalness: 0.35, side: THREE.DoubleSide }); private readonly shape = fishShape();
  private readonly joint = new THREE.Vector3(); private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly up = new THREE.Vector3(0, 1, 0); private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3(); private readonly s = new THREE.Vector3(1, 1, 1); private readonly lies = new THREE.Vector3(); private t = 0;
  private constructor(private readonly pole: Pole, full: () => THREE.Mesh) {
    const n = 17, g = new THREE.CylinderGeometry(0.02, 0.02, 2 * REACH + 0.2, 8, n - 1).rotateX(Math.PI / 2), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - SAGS * (p.getZ(i) / REACH) ** 2); g.computeVertexNormals(); this.rod = new THREE.Mesh(g, this.wood);
    this.ropes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.005, 0.005, 1, 5), this.rope, 8); this.ropes.frustumCulled = false; this.rod.castShadow = this.ropes.castShadow = true; this.group.add(this.rod, this.ropes); this.group.name = 'porter';
    for (const i of ENDS) {
      const b = new THREE.Group(), m = full(); m.scale.setScalar(SMALL); b.add(m); this.baskets.push(b); this.group.add(b);
      this.fish.push(Array.from({ length: pole.load.each }, (_, k) => { const f = new THREE.Mesh(this.shape, this.skin); f.position.set((k % 2 - 0.5) * 0.09, 0.135 + (k >> 1) * 0.022, ((k * 3 + i) % 4 - 1.5) * 0.075); f.rotation.y = (k * 1.9 + i) % 3 - 1.2; f.castShadow = true; b.add(f); return f; }));
    }
  }
  static async open(pole: Pole): Promise<PoleLook> { const props = await openWestMarket(); return new PoleLook(pole, () => { const g = new Green(); g.at([0, 0, 0], 0, () => { props.put(g, 'fish-basket'); }); return props.mesh(g); }); }
  /** `feet`, and how fast he goes (m/s): the pole gives with his step */
  draw(dt: number, him: Hero, feet: Vec, facing: number, pace: number): void {
    this.t += dt * (pace > 0.4 ? 5 + pace * 1.1 : 0); const { turn, baskets } = this.pole, sin = Math.sin(turn), cos = Math.cos(turn); him.bones[him.rig.id.armR]!.getWorldPosition(this.joint); const fs = Math.sin(facing), fc = Math.cos(facing), gx = this.joint.x - feet.x, gz = this.joint.z - feet.z;
    // (on top of his shoulder, which goes forward when he leans: to his right, up and ahead of his feet)
    this.a.set(gz * fs - gx * fc, this.joint.y - feet.y, gx * fs + gz * fc); if (this.lies.y) this.lies.lerp(this.a, Math.min(1, dt * 14)); else this.lies.copy(this.a);
    const { x: right, y: up, z: ahead } = this.lies, x = feet.x - fc * right + fs * ahead, z = feet.z + fs * right + fc * ahead, high = feet.y + up + ON, step = Math.min(1, pace / 5) * 0.035 * Math.sin(this.t * 2); this.rod.position.set(x, high, z); this.rod.rotation.y = turn; this.rod.scale.y = 1 - step / SAGS;
    for (const i of ENDS) {
      const b = baskets[i], k = i ? -REACH : REACH, tx = x + sin * k, tz = z + cos * k, ty = high - SAGS + step, dx = Math.sin(b.x) * ROPE, dz = Math.sin(b.z) * ROPE, down = Math.sqrt(Math.max(0.1, ROPE * ROPE - dx * dx - dz * dz)), o = this.baskets[i]!;
      o.position.set(tx + dx, Math.max(feet.y + 0.03, ty - down - RIM), tz + dz); this.b.set(dx, -down, dz).normalize().negate(); this.q.setFromUnitVectors(this.up, this.b); o.quaternion.copy(this.q).multiply(new THREE.Quaternion().setFromAxisAngle(this.up, turn)); o.updateMatrixWorld();
      for (let r = 0; r < 4; r++) {
        this.a.set(tx, ty, tz); this.b.set((r & 1 ? 1 : -1) * 0.21, RIM * 0.8, (r & 2 ? 1 : -1) * 0.15).applyMatrix4(o.matrixWorld); const long = this.a.distanceTo(this.b), mid = this.a.clone().lerp(this.b, 0.5); this.q.setFromUnitVectors(this.up, this.b.sub(this.a).normalize());
        this.ropes.setMatrixAt(i * 4 + r, this.m.compose(mid, this.q, this.s.set(1, long, 1)));
      }
      // (the uppermost goes first, over the side it swings to)
      const has = this.fish[i]!; while (has.length > b.left) { const f = has.pop()!, w = f.getWorldPosition(new THREE.Vector3()), r = f.getWorldQuaternion(new THREE.Quaternion()); this.group.add(f); f.position.copy(w); f.quaternion.copy(r); this.falls.push({ mesh: f, v: new THREE.Vector3(b.vx * 0.7 + dx, 1.4, b.vz * 0.7 + dz), floor: feet.y + 0.01 }); }
    }
    this.ropes.instanceMatrix.needsUpdate = true;
    for (const f of this.falls) { const { mesh, v, floor } = f; if (mesh.position.y <= floor && v.y <= 0) continue; v.y -= 9.81 * dt; mesh.position.addScaledVector(v, dt); mesh.rotation.z += dt * 5; if (mesh.position.y < floor) { mesh.position.y = floor; mesh.rotation.set(0, mesh.rotation.y, 0); v.set(0, 0, 0); } }
  }
  stop(): void { this.group.removeFromParent(); this.group.traverse((o) => { if (o instanceof THREE.Mesh && o.geometry !== this.shape) o.geometry.dispose(); }); this.shape.dispose(); for (const m of [this.wood, this.rope, this.skin]) m.dispose(); }
}

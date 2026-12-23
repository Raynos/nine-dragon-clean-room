// Luk's rice, drawn: sacks laid in stacks, shoulder high, and where they lie once his pole has been through one. One mesh, one draw.
// The rules of it (what is solid, what falls when) are Rice in luk.ts; this only shows them.
import * as THREE from 'three/webgpu';
import { Rng } from '../../core/rng';
import { openWestMarket } from '../../look/catalogue/west-market';
import { Green } from '../../look/green/green';
import type { Rice, Stack } from './luk';

/** layers, sacks in one; how a sack of the catalogue becomes a full one that lies (m: along, thick, across), and how far one layer is over the last: they sink into each other; s a sack flies, and how much flatter it lies on the floor */
const LAY = { layers: 5, wide: 2, size: [0.66, 0.4, 0.92], over: 0.262, flies: 0.62, flat: 0.72 } as const;
const PER = LAY.layers * LAY.wide, UP = new THREE.Vector3(0, 1, 0);
interface Sack { stack: number; /** s until it goes, once the stack does */ waits: number; from: THREE.Vector3; turn: THREE.Quaternion; to: THREE.Vector3; lies: THREE.Quaternion; tumbles: THREE.Vector3; high: number }

export class RiceView {
  private readonly sacks: Sack[] = []; private readonly fell: number[]; private moves = true;
  private readonly m = new THREE.Matrix4(); private readonly p = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly r = new THREE.Quaternion(); private readonly s = new THREE.Vector3(1, 1, 1);
  private constructor(readonly mesh: THREE.InstancedMesh, private readonly rice: Rice) {
    const rng = new Rng('luk-rice'); this.fell = rice.stacks.map(() => (-1)); const [long] = LAY.size;
    rice.stacks.forEach((st, stack) => {
      for (let i = 0; i < PER; i++) {
        const layer = Math.floor(i / LAY.wide), side = i % LAY.wide - (LAY.wide - 1) / 2, x = side * long * 0.84 + (layer % 2 ? 0.05 : -0.05) + rng.range(-0.02, 0.02), z = rng.range(-0.025, 0.025), c = Math.cos(st.yaw), n = Math.sin(st.yaw);
        const from = new THREE.Vector3(st.at.x + x * c + z * n, st.at.y + LAY.size[1] * 0.42 + layer * LAY.over, st.at.z - x * n + z * c);
        // (every second layer lies the other way round, as one lays them so that they hold)
        const turn = new THREE.Quaternion().setFromAxisAngle(UP, st.yaw + (layer % 2 ? Math.PI : 0) + rng.range(-0.05, 0.05));
        this.sacks.push({ stack, waits: (LAY.layers - 1 - layer) * 0.035, from, turn, to: new THREE.Vector3(), lies: new THREE.Quaternion(), tumbles: new THREE.Vector3(rng.range(-1, 1), 0, rng.range(-1, 1)).normalize(), high: 0.1 + layer * 0.05 });
      }
    });
    rice.on((st) => this.goes(st, rng)); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'rice'; this.draw(0);
  }
  static async of(rice: Rice): Promise<RiceView> {
    const props = await openWestMarket(), green = new Green(); green.at([0, 0, 0], 90, () => { props.put(green, 'jute-sack'); }); const one = props.mesh(green), g = one.geometry; g.computeBoundingBox(); const { min, max } = g.boundingBox!, [long, thick, across] = LAY.size;
    // (a full sack that lies. It was a traveller's bag on its back once, and looked like crumpled lumps with air between them)
    g.translate(-(min.x + max.x) / 2, -(min.y + max.y) / 2, -(min.z + max.z) / 2); g.scale(long / (max.x - min.x), thick / (max.y - min.y), across / (max.z - min.z));
    return new RiceView(new THREE.InstancedMesh(g, one.material as THREE.Material, rice.stacks.length * PER), rice);
  }
  private goes(st: Stack, rng: Rng): void {
    const stack = this.rice.stacks.indexOf(st); this.fell[stack] = 0; this.moves = true;
    this.sacks.filter((s) => s.stack === stack).forEach((s, i) => {
      const layer = Math.floor(i / LAY.wide), far = 0.25 + layer * 0.36 + rng.range(-0.1, 0.15), off = rng.range(-0.55, 0.55) * (0.6 + layer * 0.25), on = layer === 0 ? 0 : rng.chance(0.2) ? 1 : 0;
      s.to.set(st.at.x + st.dx * far - st.dz * off, st.at.y + (0.5 + on * 0.85) * LAY.size[1] * LAY.flat, st.at.z + st.dz * far + st.dx * off); s.lies.setFromAxisAngle(UP, st.yaw + rng.range(-1.3, 1.3));
    });
  }
  /** once a picture */
  draw(dt: number): void {
    if (!this.moves) return; this.moves = false; const { p, q, r, m } = this;
    this.fell.forEach((t, i) => { if (t >= 0) this.fell[i] = t + dt; });
    this.sacks.forEach((s, i) => {
      const t = this.fell[s.stack]!, k = t < 0 ? 0 : THREE.MathUtils.clamp((t - s.waits) / LAY.flies, 0, 1); if (t >= 0 && k < 1) this.moves = true;
      p.lerpVectors(s.from, s.to, k); p.y = s.from.y + (s.to.y - s.from.y) * k * k + s.high * 4 * k * (1 - k) * 0.5;
      q.slerpQuaternions(s.turn, s.lies, k).multiply(r.setFromAxisAngle(s.tumbles, Math.sin(k * Math.PI) * 0.9)); this.s.y = k > 0.9 ? 1 - (1 - LAY.flat) * (k - 0.9) * 10 : 1;
      this.mesh.setMatrixAt(i, m.compose(p, q, this.s));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  end(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.dispose(); }
}

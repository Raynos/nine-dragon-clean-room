// What a foe leaves, seen: coins, scrap and things burst out of them, lie on the ground for a breath, and then fly to the
// Courier, who has them already (game/game.ts, `fell`). One mesh of so many pieces, made once; not drawn when none fly.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { GRADES, type Item } from './items';

const MOST = 36, GILT = new THREE.Color('#ffc94a'), STEEL = new THREE.Color('#c8d6dc');
/** how long a piece is in the air, lies there, and flies (s) */
const UP = 0.42, LIES = 0.35, FLIES = 0.38;

interface Piece { on: boolean; t: number; wait: number; from: Vec; to: Vec; high: number; size: number; spin: number }
const hidden = new THREE.Matrix4().makeScale(0, 0, 0);

export class LootView {
  private readonly mesh: THREE.InstancedMesh;
  private readonly pieces: Piece[] = Array.from({ length: MOST }, () => ({ on: false, t: 0, wait: 0, from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0 }, high: 0, size: 0, spin: 0 }));
  private next = 0;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();

  /** `land`: a piece came to the hero */
  constructor(scene: THREE.Scene, private readonly land: () => void) {
    this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicNodeMaterial({ fog: false }), MOST);
    this.mesh.name = 'loot'; this.mesh.frustumCulled = false; this.mesh.visible = false;
    for (let i = 0; i < MOST; i++) { this.mesh.setMatrixAt(i, hidden); this.mesh.setColorAt(i, GILT); }
    scene.add(this.mesh);
  }

  fall(at: Vec, floor: number, coins: number, parts: number, item: Item | null): void {
    const n = Math.min(8, Math.ceil(coins / 3)), list: [THREE.Color, number][] = [...Array.from({ length: n }, (): [THREE.Color, number] => [GILT, 0.055]), ...Array.from({ length: Math.min(4, parts) }, (): [THREE.Color, number] => [STEEL, 0.075])];
    if (item) list.push([new THREE.Color(GRADES[item.grade].colour), 0.16 + 0.02 * item.grade]);
    const turn = Math.random() * 6.28;
    list.forEach(([colour, size], k) => {
      const i = this.next, p = this.pieces[i], a = turn + (k / list.length) * 6.28, r = 0.45 + Math.random() * 0.7;
      this.next = (i + 1) % MOST;
      Object.assign(p, { on: true, t: 0, wait: k * 0.035, high: 0.7 + Math.random() * 0.6, size, spin: 4 + Math.random() * 5 });
      p.from.x = at.x; p.from.y = at.y + 1; p.from.z = at.z;
      p.to.x = at.x + Math.sin(a) * r; p.to.y = floor + size * 1.4; p.to.z = at.z + Math.cos(a) * r;
      this.mesh.setColorAt(i, colour);
    });
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  draw(dt: number, hero: THREE.Vector3Like): void {
    let any = false;
    this.pieces.forEach((p, i) => {
      if (!p.on) return;
      any = true;
      p.t += dt;
      const t = p.t - p.wait;
      if (t < 0) return;
      const { from, to } = p;
      if (t < UP) { const k = t / UP; this.p.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * p.high, from.z + (to.z - from.z) * k); }
      else {
        // (slow off the ground and fast into the hand)
        const k = Math.max(0, t - UP - LIES) / FLIES, e = k * k;
        if (k >= 1) { p.on = false; this.mesh.setMatrixAt(i, hidden); this.land(); return; }
        this.p.set(to.x + (hero.x - to.x) * e, to.y + (hero.y + 1.1 - to.y) * e + Math.sin(k * Math.PI) * 0.35, to.z + (hero.z - to.z) * e);
      }
      this.q.setFromEuler(this.e.set(0, p.t * p.spin, 0.35));
      this.mesh.setMatrixAt(i, this.m.compose(this.p, this.q, this.s.set(p.size * 0.72, p.size, p.size * 0.72)));
    });
    this.mesh.visible = any;
    if (any) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

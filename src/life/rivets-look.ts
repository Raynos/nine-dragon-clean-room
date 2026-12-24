// The row of rivets of a round (rivets.ts): big heads, the one before him with a chalk ring round it, and dust under the bad one when it is tapped.
import * as THREE from 'three/webgpu';
import { headAt, type RoundAt } from './rivets';

const HEAD = 0.055, DUST = 14, /** s it shivers, s the dust falls */ SHAKES = 0.55, FALLS = 0.9;
/** a small bell that hangs from its point: its mouth 9 cm under it */ const bell = (): THREE.BufferGeometry => new THREE.LatheGeometry([[0.05, -0.09], [0.075, -0.085], [0.072, -0.06], [0.052, 0.02], [0.034, 0.07], [0, 0.09]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
export class RivetsLook {
  readonly group = new THREE.Group(); private readonly heads: THREE.InstancedMesh; private readonly ring: THREE.Mesh; private readonly dust: THREE.InstancedMesh; private readonly m = new THREE.Matrix4();
  private shaken: { i: number; t: number } | null = null; private readonly done = new Set<number>(); private t = 0;
  constructor(private readonly at: RoundAt) {
    this.group.name = 'a row of rivets'; this.heads = new THREE.InstancedMesh(at.bells ? bell() : new THREE.SphereGeometry(HEAD, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardNodeMaterial(at.bells ? { color: 0xc08a3a, roughness: 0.36, metalness: 0.8, side: THREE.DoubleSide } : { color: 0x8d7a6c, roughness: 0.42, metalness: 0.75 }), at.heads);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(HEAD * 1.5, HEAD * 1.85, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: 0xfff2d8, transparent: true, opacity: 0.9, depthWrite: false })); this.ring.visible = false;
    this.dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.011, 0), new THREE.MeshBasicNodeMaterial({ color: 0xc9b496 }), DUST); this.dust.frustumCulled = false; this.dust.visible = false; this.heads.frustumCulled = false;
    this.group.add(this.heads, this.ring, this.dust); this.puts();
  }
  private puts(): void { for (let i = 0; i < this.at.heads; i++) { const h = headAt(this.at, i), s = this.shaken?.i === i ? Math.sin(this.shaken.t * 70) * 0.012 * Math.max(0, 1 - this.shaken.t / SHAKES) : 0; this.heads.setMatrixAt(i, this.m.makeTranslation(h.x + s, h.y + Math.abs(s) * 0.6, h.z - s)); this.heads.setColorAt(i, TONE.set(this.done.has(i) ? 0xff8a3c : 0xffffff)); } this.heads.instanceMatrix.needsUpdate = true; if (this.heads.instanceColor) this.heads.instanceColor.needsUpdate = true; }
  /** the one before him, or none */
  before(i: number | null): void { this.ring.visible = i !== null; if (i !== null) { const h = headAt(this.at, i); this.ring.position.set(h.x, h.y + (this.at.bells ? -0.1 : 0.006), h.z); } }
  /** the bad one was tapped */ shakes(i: number): void { this.shaken = { i, t: 0 }; }
  /** a new one is in: it glows for the rest of the round */ changed(i: number): void { this.done.add(i); this.puts(); }
  reset(): void { this.done.clear(); this.shaken = null; this.ring.visible = this.dust.visible = false; this.puts(); }
  draw(dt: number): void {
    this.t += dt; if (this.ring.visible) this.ring.scale.setScalar(1 + Math.sin(this.t * 5) * 0.07); const q = this.shaken; if (!q) return;
    q.t += dt; this.puts(); const h = headAt(this.at, q.i); this.dust.visible = q.t < FALLS;
    for (let j = 0; j < DUST; j++) { const a = j * 2.4, r = 0.04 + (j % 5) * 0.014, t = Math.max(0, q.t - (j % 4) * 0.05); this.dust.setMatrixAt(j, this.m.makeTranslation(h.x + Math.cos(a) * (r + t * 0.06), h.y - 1.6 * t * t, h.z + Math.sin(a) * (r + t * 0.06))); } this.dust.instanceMatrix.needsUpdate = true;
    if (q.t > FALLS) { this.shaken = null; this.dust.visible = false; this.puts(); }
  }
  stop(): void { this.group.removeFromParent(); for (const o of [this.heads, this.ring, this.dust]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }
}
const TONE = new THREE.Color();

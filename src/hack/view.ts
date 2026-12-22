// What the box looks and sounds like (row P17): a dim ring on the machine it would ask, which fills as he holds; a thread of
// light from his hand to it; and over the drone that fights for him a ring that empties. Its colour is the box's own, so that
// what is his is never taken for a warning. A machine outside the picture has its ring at the edge, with an arrow to it. Cost: two draws, and nothing at all when there is nothing to ask.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { SfxId } from '../audio/types';
import type { Box, BoxEvent } from './box';
import { atEdge, onScreen, SCREEN } from './screen';

const PARTS = 28, HIS = new THREE.Color(0.25, 1.5, 1.35), DIM = new THREE.Color(0.05, 0.2, 0.19), MID = new THREE.Color(0.12, 0.8, 0.72);
/** what he hears, so that he need not look: it has it, it lost it. While it listens it ticks, faster and higher as it fills */
const HEARD: Partial<Record<BoxEvent['type'], SfxId>> = { obeys: 'box_has', broken: 'box_lost' };
const BEAT = { far: 0.16, near: 0.09, up: 0.6 };
export class BoxView {
  private readonly bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicNodeMaterial(), PARTS * 2 + 8);
  private n = 0; private t = 0; private flash = 0; private flashAt: Vec | null = null; private beat = 0; private eye: THREE.Camera | null = null;
  private readonly m = new THREE.Matrix4(); private readonly p = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly s = new THREE.Vector3(); private readonly d = new THREE.Vector3(); private readonly spin = new THREE.Quaternion();
  constructor(private readonly box: Box, scene: THREE.Object3D, private readonly play: (id: SfxId, o: { volume: number; pitch: number }) => void) {
    this.bits.frustumCulled = false; this.bits.setColorAt(0, HIS); this.bits.renderOrder = 6; (this.bits.material as THREE.Material).depthTest = false; (this.bits.material as THREE.Material).transparent = true;
    scene.add(this.bits);
    box.sight = (at, now) => !this.eye || onScreen(this.eye, at, now ? SCREEN.slack : 0);
    box.onEvent((e) => { const s = HEARD[e.type] ?? (e.type === 'stops' && box.far > 0.1 ? 'box_lost' : undefined); if (s) play(s, { volume: 1, pitch: 1 }); if (e.type === 'starts') this.beat = 0; if (e.type === 'obeys') { this.flash = 0.35; this.flashAt = { ...e.on!.at }; } });
  }
  private put(c: THREE.Color): void { if (this.n < PARTS * 2 + 8) { this.m.compose(this.p, this.q, this.s); this.bits.setMatrixAt(this.n, this.m); this.bits.setColorAt(this.n++, c); } }
  /** a ring that faces the eye, `far` of it lit; as large from far off as from near. `bold`: nothing else is there to see, so it has to be found */
  private ring(at: Vec, r: number, far: number, eye: THREE.Camera, bold = false): void {
    const k = Math.max(1, eye.position.distanceTo(this.d.set(at.x, at.y, at.z)) / 7) * r;
    for (let i = 0; i < PARTS; i++) {
      const a = (i / PARTS) * Math.PI * 2, lit = i < far * PARTS - 1e-6;
      this.q.copy(eye.quaternion).multiply(this.spin.setFromAxisAngle(this.d.set(0, 0, 1), -a));
      this.p.set(Math.sin(a) * k, Math.cos(a) * k, 0).applyQuaternion(eye.quaternion); this.p.x += at.x; this.p.y += at.y; this.p.z += at.z;
      this.s.set(k * 0.21, k * (bold ? (lit ? 0.26 : 0.12) : lit ? 0.13 : 0.05), 0.004); this.put(lit ? HIS : bold ? MID : DIM);
    }
  }
  /** the ring at the edge of the picture, and two strokes that point on to the machine */
  private edge(e: { x: number; y: number; dx: number; dy: number }, far: number, eye: THREE.Camera): void {
    const p = eye.projectionMatrix.elements, z = SCREEN.off, x = (e.x * z) / p[0], y = (e.y * z) / p[5], on = Math.atan2(e.dy / p[5], e.dx / p[0]), put = (dx: number, dy: number): THREE.Vector3 => this.d.set(x + dx, y + dy, -z).applyQuaternion(eye.quaternion).add(eye.position);
    const c = put(0, 0); this.ring({ x: c.x, y: c.y, z: c.z }, 0.26, far, eye, true);
    for (const side of [-1, 1]) {
      const a = on + side * 0.75, { tip } = SCREEN, l = 0.27;
      this.p.copy(put(Math.cos(on) * tip - Math.cos(a) * l / 2, Math.sin(on) * tip - Math.sin(a) * l / 2));
      this.q.copy(eye.quaternion).multiply(this.spin.setFromAxisAngle(this.d.set(0, 0, 1), a)); this.s.set(l, 0.085, 0.004); this.put(HIS);
    }
  }
  draw(dt: number, hand: Vec, eye: THREE.Camera): void {
    const { box } = this; this.eye = eye; this.t += dt; this.n = 0; this.flash -= dt;
    if (box.asking && (this.beat -= dt) <= 0) { this.play('box_listen', { volume: 1, pitch: 1 + BEAT.up * box.far }); this.beat = box.secs > 2 ? BEAT.far + (BEAT.near - BEAT.far) * box.far : BEAT.near; }
    const out = box.on && atEdge(eye, box.on.at);
    if (out) this.edge(out, box.far, eye);
    else if (box.on) this.ring(box.on.at, 0.3, box.far, eye);
    else if (this.flash > 0 && this.flashAt) this.ring(this.flashAt, 0.3 + (0.35 - this.flash) * 1.6, 1, eye);
    if (box.on && box.asking) {
      const to = box.on.at; this.d.set(to.x - hand.x, to.y - hand.y, to.z - hand.z); const l = this.d.length() || 1;
      this.q.setFromUnitVectors(this.p.set(0, 0, 1), this.d.divideScalar(l)); this.p.set((hand.x + to.x) / 2, (hand.y + to.y) / 2, (hand.z + to.z) / 2);
      const w = 0.012 + 0.006 * Math.sin(this.t * 40); this.s.set(w, w, l); this.put(HIS);
    }
    if (box.taken?.foe.alive) { const f = box.taken.foe; this.ring({ x: f.pos.x, y: f.pos.y + 0.95, z: f.pos.z }, 0.2, box.taken.left, eye); }
    this.bits.count = this.n; this.bits.visible = this.n > 0; this.bits.instanceMatrix.needsUpdate = true; this.bits.instanceColor!.needsUpdate = true;
  }
}

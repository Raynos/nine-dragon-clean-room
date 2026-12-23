// The strap as it moves (its cloth is foes/bosses/shek-body.ts, its rules shek.ts): it runs from his left hand through the right one and trails on the
// stones behind him; it flies out, stands straight as a rod for a moment, and falls. Round the sword it stays, till the sword has gone or he is let go.
import * as THREE from 'three/webgpu';
import { float, vec3 } from 'three/tsl';
import type { Hero } from '../../hero/hero';
import { shekStrap, STRAP } from '../../foes/bosses/shek-body';
import type { ShekFight } from './shek';

const N = 40, SEG = STRAP.long / N, HELD = 3, G = 9.8;
/** it is on its way for so long (s), and stands straight for so long after */
const FLIES = 0.13, STANDS = 0.32;
const ease = (k: number): number => k * k * (3 - 2 * k);

export class StrapView {
  readonly group = new THREE.Group(); private readonly strap = shekStrap();
  private readonly p = Array.from({ length: N + 1 }, () => new THREE.Vector3()); private readonly was = Array.from({ length: N + 1 }, () => new THREE.Vector3());
  private readonly left = new THREE.Vector3(); private readonly right = new THREE.Vector3(); private readonly tip = new THREE.Vector3(); private readonly from = new THREE.Vector3(); private readonly d = new THREE.Vector3(); private readonly e = new THREE.Vector3();
  private laid = false; /** s that it still stands straight */ private straight = 0; private flying = false;
  /** the turns of it round his blade */ private readonly round: THREE.Mesh; private wraps = 0;
  constructor(private readonly body: Hero, private readonly him: Hero) {
    this.group.name = 'the strap'; this.group.add(this.strap.mesh);
    // (dry it has to be white and wet black in this light too, at five metres and on a phone: the dry canvas gives back a little more than falls on it, and the wet one has a cold sheen, or it is lost before the dark hall)
    { const m = this.strap.mesh.material as THREE.MeshStandardNodeMaterial, dry = float(1).sub(this.strap.wet as never) as any; m.emissiveNode = vec3(0.52, 0.47, 0.38).mul(dry.mul(dry)).add(vec3(0.028, 0.042, 0.062).mul(float(1).sub(dry) as never)); m.needsUpdate = true; }
    const pos: number[] = [], idx: number[] = [], uv: number[] = [], T = 3.4, M = 72;
    for (let i = 0; i <= M; i++) { const u = i / M, a = u * T * Math.PI * 2, y = 0.3 + u * 0.36, r = 0.03 + 0.012 * Math.sin(u * Math.PI); for (const k of [-0.042, 0.042]) { pos.push(Math.cos(a) * r, y + k, Math.sin(a) * r * 0.8); uv.push(k > 0 ? 1 : 0, u * 2.4); } if (i < M) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 2, j + 1, j + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    this.round = new THREE.Mesh(g, this.strap.mesh.material); this.round.castShadow = true; this.round.visible = false; him.sockets.gripR.add(this.round);
  }
  /** `fight`: whose it is; `floor`: how high the stones lie */
  draw(dt: number, fight: ShekFight, floor: number): void {
    const { body, p, was, left, right, tip, from, d, e } = this, { foe, mind } = fight, act = foe.act, { hero } = fight.fight; this.strap.wet.value = mind.look.wet;
    body.group.updateMatrixWorld(true); body.sockets.gripL.getWorldPosition(left); body.sockets.gripR.getWorldPosition(right);
    const s = Math.sin(foe.facing), c = Math.cos(foe.facing);
    if (!this.laid) { this.laid = true; for (let i = 0; i <= N; i++) { const k = Math.max(0, i - HELD) * SEG; p[i].set(right.x - s * k, Math.max(floor + 0.02, right.y - k * 1.4), right.z - c * k); was[i].copy(p[i]); } }
    const held = fight.wound !== null || fight.wrapped > 0, until = act && !act.tell.struck ? act.tell.strikeAt - fight.fight.time : 9, throws = act && act.a.id !== 'shoulder';
    // where its end is wanted: the blade; the place his blow goes to; or nowhere
    this.wraps += ((held ? 1 : 0) - this.wraps) * Math.min(1, dt * 16); this.round.visible = this.wraps > 0.03; this.round.scale.set(1 + (1 - this.wraps) * 2.5, 1, 1 + (1 - this.wraps) * 2.5);
    let pinned = false;
    if (held) { this.him.group.updateMatrixWorld(true); tip.set(0, 0.32, 0).applyMatrix4(this.him.sockets.gripR.matrixWorld); pinned = true; this.straight = 0; this.flying = false; }
    else if (throws && until < FLIES) {
      const high = act.a.id === 'high', far = Math.min(STRAP.long - 0.35, Math.max(1.2, Math.hypot(hero.pos.x - foe.pos.x, hero.pos.z - foe.pos.z) + (high ? 0.1 : 0.7)));
      if (!this.flying) { this.flying = true; from.copy(p[N]); }
      const k = ease(1 - Math.max(0, until) / FLIES), y = act.tell.yaw; e.set(foe.pos.x + Math.sin(y) * far, floor + (high ? 1.3 : 0.1), foe.pos.z + Math.cos(y) * far); tip.lerpVectors(from, e, k); tip.y += Math.sin(k * Math.PI) * (high ? 0.9 : 0.12); pinned = true; this.straight = STANDS;
    } else if (this.straight > 0) { this.straight -= dt; pinned = mind.left >= 0; this.flying = false; } else this.flying = false;
    // small steps of the same length, whatever the picture takes
    const n = Math.max(1, Math.min(8, Math.round(dt * 120))), h = dt / n;
    for (let j = 0; j < n && dt > 0; j++) {
      for (let i = HELD + 1; i <= N; i++) {
        d.subVectors(p[i], was[i]).multiplyScalar(p[i].y <= floor + 0.025 ? 0.72 : 0.985); was[i].copy(p[i]); p[i].add(d); p[i].y -= G * h * h;
      }
      if (pinned) { p[N].copy(tip); was[N].copy(tip); }
      for (let r = 0; r < 10; r++) {
        for (let i = 0; i <= HELD; i++) p[i].lerpVectors(left, right, i / HELD);
        // (there is more of it than the way is long: the rest is in his hands)
        const seg = pinned ? Math.min(SEG, (right.distanceTo(tip) / (N - HELD)) * (held ? 1.004 : 1.02)) : SEG;
        for (let i = HELD; i < N; i++) { d.subVectors(p[i + 1], p[i]); const l = d.length() || 1e-5, over = (l - seg) / l; if (over < 0 && !pinned) continue; if (i === HELD) p[i + 1].addScaledVector(d, -over); else if (i + 1 === N && pinned) p[i].addScaledVector(d, over); else { p[i].addScaledVector(d, over * 0.5); p[i + 1].addScaledVector(d, -over * 0.5); } }
        if (pinned) p[N].copy(tip);
      }
      for (let i = HELD + 1; i <= N; i++) if (p[i].y < floor + 0.018) p[i].y = floor + 0.018;
    }
    this.strap.lay((u, out) => { const k = Math.min(N - 1e-4, u * N), i = Math.floor(k); out.lerpVectors(p[i], p[i + 1], k - i); });
  }
  end(): void { this.group.removeFromParent(); this.round.removeFromParent(); this.strap.mesh.geometry.dispose(); this.round.geometry.dispose(); }
}

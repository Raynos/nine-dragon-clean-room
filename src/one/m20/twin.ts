// Mission 20: Zhen with a sword in each hand, as she is drawn in the last duel. The rules are src/duel/both.ts, and this decides nothing. PLAIN, until her own clips for two
// swords come (`zhen two down` and the others): the right hand plays the clips she has, the left hand plays the same ones the other way round. Its place is given to the
// body (`contact.left`), and the second sword is turned here, for the clip format does not know a blade in that hand.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { ZHEN_CLIPS, type ZhenClip } from '../../duel/clips';
import type { BothEvent, BothHands, Side } from '../../duel/both';
import type { Foe } from '../../foes/foe';
import { toward, track } from '../../hero/anim/blows';
import type { HeroState } from '../../hero/state';
import { M } from '../../metrics';
import { bodyOf, rests } from '../m18/her';
import { Doorway } from '../m3/where';
import { blades } from './both-hands';
import { UP } from './up';
import { waterOf } from './water';

const CLIP: Readonly<Record<string, ZhenClip>> = { down: 'zhen rising', shins: 'zhen across', thrust: 'zhen long', sweep: 'zhen round', cross: 'zhen across', other: 'zhen rising', across: 'zhen across', back: 'zhen back', rising: 'zhen rising' };
/** the long part of a blow is over so long after it lands (s) */
const LETS = 0.5, SHARP = 22;
interface Up { clip: ZhenClip; t0: number; at: number }
/** where hand and blade are at phase `u` of a clip, seen from her chest: + is to her left */
const rows = new Map<ZhenClip, number[][]>(), out: number[] = new Array(16).fill(0) as number[];
function handAt(name: ZhenClip, u: number, mirrored: boolean, hand: THREE.Vector3, blade: THREE.Vector3): void {
  let r = rows.get(name); if (!r) rows.set(name, (r = ZHEN_CLIPS[name].keys.map((k) => [k.t, ...k.hand, ...k.blade]))); track(r, u, out); const m = mirrored ? -1 : 1; toward(m * out[0]!, out[1]!, hand).multiplyScalar(out[2]!); toward(m * out[3]!, out[4]!, blade);
}
export class Twin {
  readonly st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true, tied: false }; private readonly up: Record<Side, Up | null> = { right: null, left: null }; private readonly hand = new THREE.Vector3(); private readonly blade = new THREE.Vector3(0, -0.5, 0.8); private readonly to = new THREE.Vector3(); private readonly dir = new THREE.Vector3(); private readonly tips: Record<Side, THREE.Vector3> = { right: new THREE.Vector3(), left: new THREE.Vector3() }; private readonly q = new THREE.Quaternion(); private readonly m = new THREE.Matrix4(); private begun = false; private cut = 9; private from = 0; private last: unknown = null;
  /** where she is and which way she looks, in the roof's own metres */ private get here(): { pos: Vec; facing: number } { return { pos: this.door.from(this.foe.pos), facing: this.foe.facing - this.door.out }; }
  constructor(private readonly game: Game, private readonly foe: Foe, private readonly door = new Doorway()) { const b = bodyOf(game); if (b) b.group.visible = true; const { second } = blades(game); game.scene.attach(second); second.visible = true; }
  private get her(): BothHands { return this.foe.mind as unknown as BothHands; }
  /** what her points do: a ring for each, and a note for each */
  hears(e: BothEvent): void {
    const { her, up, game } = this; if (e.type === 'lifts') { const g = her.going; if (!g) return; const blow = e.first ? g.first : g.second, id = blow?.id ?? (e.shape === 'high' ? 'shins' : 'sweep'); up[e.side] = { clip: CLIP[id] ?? 'zhen across', t0: game.fight.time, at: e.first ? g.at : g.at + g.gap }; waterOf(game).ring(this.point(e.side), UP.water, true, e.side); }
    if (e.type === 'rests') { if (up[e.side]) waterOf(game).ring(this.point(e.side), UP.water, false, e.side); up[e.side] = null; }
  }
  /** where the point of that sword is, or near enough before she has been drawn */
  private point(side: Side): Vec { const t = this.tips[side], { pos, facing } = this.here, a = facing + (side === 'right' ? -0.4 : 0.4); return this.begun && Number.isFinite(t.x) ? { x: t.x, y: 0, z: t.z } : { x: pos.x + Math.sin(a) * 0.8, y: 0, z: pos.z + Math.cos(a) * 0.8 }; }
  private phase(side: Side): { clip: ZhenClip; u: number } {
    const o = this.up[side], now = this.game.fight.time; if (!o) return { clip: 'zhen rest', u: 1 }; const g = this.her.going, at = g && !g.second && g.lead !== side && g.shape !== 'cross' ? g.at : o.at; if (now <= at) return { clip: o.clip, u: clamp((now - o.t0) / Math.max(0.05, at - o.t0), 0, 1) };
    // (while both blades are out in front of her they stay there: that is his turn)
    return { clip: o.clip, u: Math.min(this.her.open || g ? 1.35 : 2.6, 1 + (now - at) / LETS) };
  }
  draw(dt: number, him: Vec): void {
    const b = bodyOf(this.game), { foe, st, hand, blade, to, dir } = this, { second } = blades(this.game); if (!b) return; const held = this.game.fight.holds(foe) ? 0 : dt, { pos: { x, y, z }, facing: f } = this.here, c = Math.cos(f), s = Math.sin(f), H = 1.72 / 1.75;
    if (foe.struck !== this.last) { this.last = foe.struck; if (foe.struck) { this.cut = 0; this.from = Math.atan2(-foe.struck.x, -foe.struck.z) - this.door.out; } } else this.cut += dt;
    const walks = Math.hypot(foe.vel.x, foe.vel.z) > 0.5 && !this.up.right && !this.up.left, right = this.phase('right'), left = this.phase('left'); st.clip = walks ? null : { name: right.clip, u: right.u }; handAt(left.clip, left.u, true, to, dir); const k = this.begun ? 1 - Math.exp(-dt * SHARP) : 1; hand.lerp(to, k); blade.lerp(dir, k).normalize(); this.begun = true;
    // from her chest into the world: her left is (cos, -sin)
    const px = hand.x * H, py = hand.y * H + 1.36, pz = hand.z * H + 0.04, at = { x: x + c * px + s * pz, y: y + py, z: z - s * px + c * pz }; Object.assign(st.pos, { x, y: y - M.bodySkin, z }); st.facing = f; { const v = this.door.from({ x: foe.vel.x + this.door.at.x, y: this.door.at.y, z: foe.vel.z + this.door.at.z }); st.vel.x = v.x; st.vel.z = v.z; } st.lookAt = { x: him.x, y: him.y + 1.5, z: him.z }; st.contact = { weight: 1, left: { ...at, curl: 1 }, lean: 0 } as HeroState['contact']; st.blow = this.cut < 0.45 ? { from: this.from, t: this.cut, power: 0.8 } as never : null; st.tied = false; b.update(held, st);
    b.group.updateMatrixWorld(true); second.position.setFromMatrixPosition(b.sockets.gripL.matrixWorld); this.inner(second.position); dir.set(c * blade.x + s * blade.z, blade.y, -s * blade.x + c * blade.z).normalize(); to.set(0, 1, 0); const e = Math.abs(dir.y) > 0.98 ? to.set(s, 0, c) : to, side = new THREE.Vector3().crossVectors(e, dir).normalize(), edge = new THREE.Vector3().crossVectors(side, dir).normalize(); this.m.makeBasis(new THREE.Vector3().crossVectors(dir, edge), dir, edge); second.quaternion.copy(this.q.setFromRotationMatrix(this.m));
    this.tips.left.copy(second.position).addScaledVector(dir, 0.825); this.tips.right.set(0, 0.825, 0).applyMatrix4(b.sockets.gripR.matrixWorld); this.inner(this.tips.right);
  }
  /** a point of the city, seen from the roof: that is where all of this is drawn */ private inner(p: THREE.Vector3): void { const q = this.door.from(p); p.set(q.x, q.y, q.z); }
  stop(): void { blades(this.game).second.visible = false; this.st.contact = undefined; rests(this.game); }
}

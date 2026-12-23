// The body under a load: somebody on his back, a child on each arm, one corner of a coffin. The weight is in his knees, his
// trunk, his step and his breath, and it is laid over whatever pose he is in. What he can do with it is src/kit/carry.ts's.
//
// Cost: no figure of its own; it is inside the 1.0 to 1.4 ms of all the bodies in a K7 room (people.ts). Nothing for one that carries nothing.
import { Vector3 } from 'three/webgpu';
import { clamp, lerp } from '../rng';
import type { Rig, Side } from '../skeleton';
import type { HeroState } from '../state';
import type { Pose, Solver } from './pose';

/** back: on his back. arm: on the left arm. arms: one on each. front: lying in both. corner: a pole on the right shoulder */
export type LoadHow = 'back' | 'arm' | 'arms' | 'front' | 'corner';
/** and somebody who is carried: astride a back, sitting on an arm (theirs left or right), lying across two. Place them by `seatOf` */
export type RideHow = 'onBack' | 'onArmL' | 'onArmR' | 'across';
export interface LoadPose {
  /** 'limp' is no load: his right leg hurts, and one hand is on his side */
  how: LoadHow | RideHow | 'limp';
  /** 0 nothing, 1 as much as he can walk under */
  heavy: number;
  /** 0 fresh, 1 no breath left */
  tired: number;
  /** 0 to 1: he has planted his feet and holds, and it is all he does */
  brace?: number;
  /** corner: 0 on the shoulder, 1 let down to the hip */
  low?: number;
  /** back: a thing that lies flat against it, a door or a board: he bends less, and has it by its edges beside his shoulders */
  flat?: boolean;
  /** corner: he has the pole alone. It lies on top of his shoulder, askew, and his hand goes up to it, farther out */
  alone?: boolean;
  /** corner: the pole is on the left shoulder: whoever has the other side */
  left?: boolean;
  /** carried: how far whoever carries them leans (rad), and what their free right hand does: it reaches out for something, 0 to 1 */
  lean?: number; reach?: number;
}
/** where the hips of somebody carried are, from the carrier's chest: right, up and forward of it as he stands (m); and which way they face, from his */
export const SEAT: Readonly<Record<RideHow, { at: readonly [number, number, number]; turn: number }>> = {
  onBack: { at: [0, -0.04, -0.245], turn: 0 }, onArmL: { at: [0.235, -0.2, 0.2], turn: -1.15 }, onArmR: { at: [-0.235, -0.2, 0.2], turn: 1.15 }, across: { at: [0.03, -0.17, 0.33], turn: -Math.PI / 2 },
};
const rides = (h: LoadPose['how'] | undefined): h is RideHow => h === 'onBack' || h === 'onArmL' || h === 'onArmR' || h === 'across';

const SIDES: Side[] = ['L', 'R'];
const TAU = Math.PI * 2;
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const _v = new Vector3(), _w = new Vector3();
/** on foot the load has all of him; on a wall, a rope or a lip his arms are his own */
const ON_FOOT: ReadonlySet<string> = new Set(['move', 'stun', 'dodge', 'vault']);

export class Loads {
  private w = 0; private arms = 0;
  private how: LoadHow | 'limp' = 'back';
  private heavy = 0; private tired = 0; private brace = 0; private low = 0; private left = false; private flat = false; private alone = false;
  private breath = 0;

  constructor(private readonly S: Solver, private readonly rig: Rig, private readonly s: number) {}

  /** `th`: where he is in his stride (rad); `amp`: how much of a walk he is in, 0 to 1 */
  pose(dt: number, st: HeroState, p: Pose, th: number, amp: number): void {
    if (rides(st.load?.how)) return this.rider(dt, st.load!, st.load!.how as RideHow, p);
    const l = st.load ?? null, foot = ON_FOOT.has(st.mode);
    this.w = damp(this.w, l ? 1 : 0, l ? 7 : 5, dt);
    if (!l && this.w < 0.004) { this.w = 0; this.arms = 0; return; }
    if (l) { this.how = l.how as LoadHow | 'limp'; this.left = !!l.left; this.flat = !!l.flat; this.alone = !!l.alone; }
    this.arms = damp(this.arms, l && foot ? 1 : 0, 10, dt);
    this.heavy = damp(this.heavy, l?.heavy ?? 0, 8, dt); this.tired = damp(this.tired, l?.tired ?? 0, 2.5, dt);
    this.brace = damp(this.brace, l?.brace ?? 0, l?.brace ? 16 : 5, dt); this.low = damp(this.low, l?.low ?? 0, 9, dt);
    // short of breath he breathes faster, not only deeper
    this.breath += dt * (0.32 + 1.15 * this.tired);
    const S = this.S, s = this.s, w = this.w, k = this.heavy * w, on = this.arms * w, set = this.brace * w;
    const air = Math.sin(this.breath * TAU), step = Math.sin(th - 0.2), fall = Math.max(0, Math.cos(2 * th));

    // ---- the legs and the trunk: he sinks under it, goes from foot to foot, and drops a little on to each
    if (foot && this.how === 'limp') {
      // a sound leg lifts him as he goes over it; the bad one does not: he stays down on it and is off it again, his trunk goes with it and comes back; when he stands his weight is on the other
      const bad = Math.max(0, -Math.sin(th + 0.15)) ** 1.5, good = Math.max(0, step), rest = 1 - amp;
      p.hips.y -= (0.012 * rest + (0.122 * bad - 0.012 * good) * amp) * k * s;
      p.hips.x += (0.045 * rest + (0.03 * good - 0.012 * bad) * amp) * k * s;
      p.hipsRot.z += (0.05 * rest + 0.06 * bad * amp) * k; p.spine.z += (0.09 * bad * amp - 0.05 * rest) * k; p.chest.z += (0.08 * bad * amp - 0.03 * rest) * k; p.head.z -= 0.09 * bad * amp * k;
      p.spine.x += (0.07 + 0.07 * bad * amp) * k; p.chest.x += 0.06 * k; p.neck.x -= 0.05 * k; p.head.x -= 0.04 * k;
    } else if (foot) {
      p.hips.y -= (0.035 * k + 0.045 * k * amp * fall + 0.13 * set + 0.07 * this.low * w) * s;
      p.hips.x += 0.034 * k * amp * step * s;
      p.hipsRot.z += 0.07 * k * amp * step;
      p.chest.z -= 0.05 * k * amp * step;
      // a spread stance when he plants
      for (const sd of SIDES) p.foot(sd).pole.x += (sd === 'L' ? 1 : -1) * 0.5 * set;
    }
    const lean = this.how === 'limp' ? 0 : this.how === 'back' ? (this.flat ? 0.08 + 0.14 * this.heavy : 0.13 + 0.25 * this.heavy) : this.how === 'corner' ? 0.05 + 0.06 * this.heavy : -0.05 - 0.09 * this.heavy;
    if (foot) {
      const down = lean * w + 0.16 * set;
      p.hipsRot.x += down * 0.42; p.spine.x += down * 0.36; p.chest.x += down * 0.22; p.neck.x -= down * 0.5; p.head.x -= down * 0.32;
      if (this.how === 'back') p.hips.z -= 0.05 * k * s;
      // away from the arm that has the child
      if (this.how === 'arm') { p.spine.z -= 0.09 * k; p.chest.z -= 0.06 * k; p.hips.x -= 0.02 * k * s; }
      // the neck out of the pole's way, the far hip out
      if (this.how === 'corner') { const m = this.left ? -1 : 1; p.spine.z += 0.1 * k * m; p.neck.z += 0.13 * w * m; p.hips.x += 0.03 * k * s * m; }
    }
    // ---- breath: the shoulders and the ribs, more the less he has left
    const heave = this.tired * w * (1 - 0.35 * amp);
    p.chest.x -= air * 0.05 * heave; p.spine.x += (0.06 + air * 0.02) * heave; p.head.x += (0.07 - air * 0.03) * heave;
    p.shrugL += (0.02 + 0.075 * air) * heave; p.shrugR += (0.02 + 0.075 * air) * heave;

    // ---- the arms
    if (on < 0.01) return;
    S.trunk(p);
    const jog = 0.02 * amp * Math.cos(2 * th);
    const put = (sd: Side, x: number, y: number, z: number, ex: number, ey: number, ez: number, curl: number) => {
      const h = p.hand(sd), sx = sd === 'L' ? 1 : -1;
      h.pos.lerp(S.fromChest(sx * x * s, (y + jog) * s, z * s, _v), on);
      h.pole.lerp(S.dirFromChest(_v.set(sx * ex, ey, ez)), on);
      h.rotW *= 1 - on; h.curl = lerp(h.curl, curl, on);
    };
    switch (this.how) {
      // hands under the knees that go round him
      case 'back': if (this.flat) { for (const sd of SIDES) put(sd, 0.37, 0.08, 0, 0.75, -0.75, 0.1, 0.8); break; } for (const sd of SIDES) put(sd, 0.23, -0.2, 0.17, 0.8, -0.35, -0.6, 0.62); break;
      // a seat of the forearm, the hand round the far knee
      case 'arm': put('L', 0.1, -0.24, 0.25, 0.85, -0.6, -0.1, 0.55); break;
      case 'arms': for (const sd of SIDES) put(sd, 0.13, -0.25, 0.24, 0.9, -0.5, -0.1, 0.55); break;
      // the free hand on his side
      case 'limp': put('L', 0.13, -0.27, 0.13, 0.95, -0.2, -0.35, 0.35); break;
      case 'front': for (const sd of SIDES) put(sd, 0.24, -0.25, 0.34, 0.7, -0.7, -0.2, 0.4); break;
      case 'corner': {
        const l0 = clamp(this.low, 0, 1);
        const on: Side = this.left ? 'L' : 'R', off: Side = this.left ? 'R' : 'L';
        put(on, lerp(this.alone ? 0.36 : 0.2, 0.25, l0), lerp(this.alone ? 0.27 : 0.12, -0.46, l0), lerp(0.17, 0.08, l0), 0.8, -0.7, lerp(0.35, -0.5, l0), 0.85);
        // the free arm out for balance, or both hands to it when he must hold
        put(off, lerp(0.34, 0.02, set), lerp(-0.3, 0.02, set), lerp(0.12, 0.24, set), 0.8, -0.5, -0.3, lerp(0.3, 0.85, set));
        break;
      }
      default:
    }
  }

  /**
   * Somebody who is carried: the trunk and the legs. Their hips stay where they stand at rest, and whoever draws them puts those
   * on the carrier, and the hands where they hold on to him, as contacts (src/kit/people.ts, seat())
   */
  private rider(dt: number, l: LoadPose, how: RideHow, p: Pose): void {
    const S = this.S, lean = l.lean ?? 0, reach = l.reach ?? 0;
    this.breath += dt * 0.35;
    const air = Math.sin(this.breath * TAU) * 0.02;
    p.hips.set(0, 0, 0); p.shrugL = p.shrugR = 0.12;
    if (how === 'across') { p.hipsRot.set(-0.85, 0, 0); p.spine.set(0.3, 0, 0); p.chest.set(0.25 + air, 0.1, 0); p.neck.set(0.12, 0.15, 0); p.head.set(0.12, 0.35, 0.1); }
    else if (how === 'onBack') { p.hipsRot.set(lean * 0.75, 0, 0); p.spine.set(0.1, 0, 0); p.chest.set(0.14 + air, 0, 0); p.neck.set(-0.12 - lean * 0.4, 0.1, 0.08); p.head.set(-0.08 - lean * 0.3, 0.12, 0.12); }
    // upright, a leg each side of his ribs, looking back over his shoulder
    else { const sx = how === 'onArmL' ? -1 : 1; p.hipsRot.set(-0.06, 0, 0); p.spine.set(0.1, 0, 0); p.chest.set(0.12 + air, 0, 0); p.neck.set(0.05, sx * 0.25, 0); p.head.set(0.08, sx * 0.4, 0); }
    S.trunk(p);
    for (const sd of SIDES) {
      // where the thigh goes and where the shin hangs, right and left alike (out, up, forward)
      const near = how === 'across' && sd === 'R' ? 0.06 : 0;
      if (how === 'across') this.limb(p, sd, 0.05, 0.1 + near, 1, 0, -1, 0.35 - near);
      else if (how === 'onBack') this.limb(p, sd, 0.42, -0.34, 0.9, -0.12, -1, -0.12);
      else this.limb(p, sd, 0.5, -0.3, 0.8, -0.1, -1, -0.1);
      S.arm(p, sd, how === 'across' ? 0.55 : 0.9, 0.14, 1.4, 0.6); p.hand(sd).curl = 0.5;
    }
    // the hook in the free hand, out towards what it is thrown at
    if (reach > 0.01) { const h = p.handR, at = h.pos.clone(); S.arm(p, 'R', 2.2, 0.3, 0.25, 0); h.pos.lerp(at, 1 - reach); }
  }
  /** a leg by the ways its thigh and its shin point, from the hips: out, up, forward */
  private limb(p: Pose, sd: Side, tx: number, ty: number, tz: number, sx: number, sy: number, sz: number): void {
    const S = this.S, out = sd === 'L' ? 1 : -1, f = p.foot(sd), hips = S.wq[this.rig.id.hips];
    const thigh = _v.set(tx * out, ty, tz).normalize(), shin = _w.set(sx * out, sy, sz).normalize();
    f.pole.copy(thigh).sub(shin).normalize().applyQuaternion(hips);
    f.pos.copy(thigh).multiplyScalar(S.thigh).addScaledVector(shin, S.shin).applyQuaternion(hips).add(S.wp[this.rig.id['thigh' + sd]]);
    f.pitch = 0.45; f.yaw = 0; f.roll = 0; f.spread = 0;
  }
}

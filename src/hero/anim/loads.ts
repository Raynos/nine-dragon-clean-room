// The body under a load: somebody on his back, a child on each arm, one corner of a coffin. The weight is in his knees, his
// trunk, his step and his breath, and it is laid over whatever pose he is in. What he can do with it is src/kit/carry.ts's.
//
// Cost: about 0.01 ms a body, and nothing at all for one that carries nothing.
import { Vector3 } from 'three/webgpu';
import { clamp, lerp } from '../rng';
import type { Rig, Side } from '../skeleton';
import type { HeroState } from '../state';
import type { Pose, Solver } from './pose';

/** back: on his back. arm: on the left arm. arms: one on each. front: lying in both. corner: a pole on the right shoulder */
export type LoadHow = 'back' | 'arm' | 'arms' | 'front' | 'corner';
export interface LoadPose {
  how: LoadHow;
  /** 0 nothing, 1 as much as he can walk under */
  heavy: number;
  /** 0 fresh, 1 no breath left */
  tired: number;
  /** 0 to 1: he has planted his feet and holds, and it is all he does */
  brace?: number;
  /** corner: 0 on the shoulder, 1 let down to the hip */
  low?: number;
}

const SIDES: Side[] = ['L', 'R'];
const TAU = Math.PI * 2;
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const _v = new Vector3();
/** on foot the load has all of him; on a wall, a rope or a lip his arms are his own */
const ON_FOOT: ReadonlySet<string> = new Set(['move', 'stun', 'dodge', 'vault']);

export class Loads {
  private w = 0; private arms = 0;
  private how: LoadHow = 'back';
  private heavy = 0; private tired = 0; private brace = 0; private low = 0;
  private breath = 0;

  constructor(private readonly S: Solver, _rig: Rig, private readonly s: number) {}

  /** `th`: where he is in his stride (rad); `amp`: how much of a walk he is in, 0 to 1 */
  pose(dt: number, st: HeroState, p: Pose, th: number, amp: number): void {
    const l = st.load ?? null, foot = ON_FOOT.has(st.mode);
    this.w = damp(this.w, l ? 1 : 0, l ? 7 : 5, dt);
    if (!l && this.w < 0.004) { this.w = 0; this.arms = 0; return; }
    if (l) this.how = l.how;
    this.arms = damp(this.arms, l && foot ? 1 : 0, 10, dt);
    this.heavy = damp(this.heavy, l?.heavy ?? 0, 8, dt); this.tired = damp(this.tired, l?.tired ?? 0, 2.5, dt);
    this.brace = damp(this.brace, l?.brace ?? 0, l?.brace ? 16 : 5, dt); this.low = damp(this.low, l?.low ?? 0, 9, dt);
    // short of breath he breathes faster, not only deeper
    this.breath += dt * (0.32 + 1.15 * this.tired);
    const S = this.S, s = this.s, w = this.w, k = this.heavy * w, on = this.arms * w, set = this.brace * w;
    const air = Math.sin(this.breath * TAU), step = Math.sin(th - 0.2), fall = Math.max(0, Math.cos(2 * th));

    // ---- the legs and the trunk: he sinks under it, goes from foot to foot, and drops a little on to each
    if (foot) {
      p.hips.y -= (0.035 * k + 0.045 * k * amp * fall + 0.13 * set + 0.07 * this.low * w) * s;
      p.hips.x += 0.034 * k * amp * step * s;
      p.hipsRot.z += 0.07 * k * amp * step;
      p.chest.z -= 0.05 * k * amp * step;
      // a spread stance when he plants
      for (const sd of SIDES) p.foot(sd).pole.x += (sd === 'L' ? 1 : -1) * 0.5 * set;
    }
    const lean = this.how === 'back' ? 0.13 + 0.25 * this.heavy : this.how === 'corner' ? 0.05 + 0.06 * this.heavy : -0.05 - 0.09 * this.heavy;
    if (foot) {
      const down = lean * w + 0.16 * set;
      p.hipsRot.x += down * 0.42; p.spine.x += down * 0.36; p.chest.x += down * 0.22; p.neck.x -= down * 0.5; p.head.x -= down * 0.32;
      if (this.how === 'back') p.hips.z -= 0.05 * k * s;
      // away from the arm that has the child
      if (this.how === 'arm') { p.spine.z -= 0.09 * k; p.chest.z -= 0.06 * k; p.hips.x -= 0.02 * k * s; }
      // the neck out of the pole's way, the far hip out
      if (this.how === 'corner') { p.spine.z += 0.1 * k; p.neck.z += 0.13 * w; p.hips.x += 0.03 * k * s; }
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
      case 'back': for (const sd of SIDES) put(sd, 0.245, -0.36, 0.1, 0.75, -0.25, -0.75, 0.62); break;
      // a seat of the forearm, the hand round the far knee
      case 'arm': put('L', 0.1, -0.24, 0.25, 0.85, -0.6, -0.1, 0.55); break;
      case 'arms': for (const sd of SIDES) put(sd, 0.13, -0.25, 0.24, 0.9, -0.5, -0.1, 0.55); break;
      case 'front': for (const sd of SIDES) put(sd, 0.24, -0.25, 0.34, 0.7, -0.7, -0.2, 0.4); break;
      case 'corner': {
        const l0 = clamp(this.low, 0, 1);
        put('R', lerp(0.2, 0.25, l0), lerp(0.12, -0.46, l0), lerp(0.17, 0.08, l0), 0.8, -0.7, lerp(0.35, -0.5, l0), 0.85);
        // the free arm out for balance, or both hands to it when he must hold
        put('L', lerp(0.34, 0.02, set), lerp(-0.3, 0.02, set), lerp(0.12, 0.24, set), 0.8, -0.5, -0.3, lerp(0.3, 0.85, set));
        break;
      }
      default:
    }
  }
}

// What people do with their hands and heads in a street at night, over whatever their legs do. The street's older jobs are in
// town/jobs.ts and stay as they are. A pose never repeats on a short loop: `t` runs on, and two people have two times.
import { Quaternion, Vector3 } from 'three/webgpu';
import type { Doll } from '../town/jobs';

/** eat: at a table, sitting. bowl: the same, standing. umbrella: over the head, in the right hand. listen and talk: two who have stopped */
export type Pose = 'eat' | 'bowl' | 'umbrella' | 'talk' | 'listen' | 'phone' | 'up' | 'bag' | 'fold' | 'pockets' | 'rain';

const _r = new Quaternion(), _w = new Quaternion(), _p = new Vector3(), _b = new Vector3(), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);
/** turns one bone, and all that hangs on it: over 0 is down and forward, and to their left */
function tip(d: Doll, bone: string, down: number, left = 0): void {
  const i = d.rig.id[bone], p = d.rig.parent[i];
  _r.setFromAxisAngle(X, down); if (left) _r.premultiply(_w.setFromAxisAngle(Y, left));
  _w.copy(d.wq[i]).premultiply(_r);
  d.q[i].copy(p < 0 ? _w : _r.copy(d.wq[p]).invert().multiply(_w));
}
/** a pose of somebody else's making, in place of one of these: it bends a solved doll (solve() after every bone that others hang on) */
export type Bend = (doll: Doll, t: number) => void;
/** a hand to that point of the person's own space (x is their left, y up, z ahead), the elbow out and down */
function hand(d: Doll, side: 'L' | 'R', x: number, y: number, z: number, out = 0.5): void {
  const s = side === 'L' ? 1 : -1;
  d.reach('arm' + side, 'fore' + side, 'hand' + side, _p.set(x, y, z), _b.set(out * s, -1, -0.25));
}
const ease = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** 0 to 1 and back within `every` seconds: up between a and b, down between c and e (parts of it) */
const lift = (t: number, every: number, a: number, b: number, c: number, e: number): number => { const u = (t / every) % 1; return ease((u - a) / (b - a)) * (1 - ease((u - c) / (e - c))); };

/** bends a solved doll. `t`: seconds of their own */
export function bend(d: Doll, pose: Pose, t: number): void {
  const { rig } = d, s = Math.sin, tall = (rig.m.H + rig.m.sole) / 1.7;
  switch (pose) {
    case 'eat': case 'bowl': {
      // from the bowl to the mouth, chewing, and now and then a rest
      const sits = pose === 'eat', bite = lift(t, 3.4, 0.12, 0.3, 0.42, 0.62), low = sits ? 0.2 + 0.09 * bite : 0.05 + 0.05 * bite;
      tip(d, 'spine', low); d.solve(); tip(d, 'chest', low * 0.6); d.solve(); tip(d, 'neck', 0.14 + 0.1 * bite); d.solve(); tip(d, 'head', 0.12 + 0.02 * s(t * 9) * (1 - bite), 0.05 * s(t * 0.31)); d.solve();
      const mouth = d.wp[rig.id.head], my = mouth.y + 0.005, mz = mouth.z + 0.15, by = sits ? 0.86 : my - 0.34, bz = sits ? 0.4 : mz + 0.08;
      hand(d, 'L', 0.09, by, bz); hand(d, 'R', -0.07 - 0.05 * bite, by + 0.1 + (my - 0.14 - by - 0.1) * bite, bz - 0.06 + (mz + 0.07 - bz + 0.06) * bite, 0.55);
      return;
    }
    case 'umbrella': hand(d, 'R', -0.13, 1.17 * tall + 0.008 * s(t * 1.7), 0.27, 0.35); return;
    case 'talk': {
      // a hand that means it, then both down again; the head goes along
      const say = lift(t, 5.3, 0.05, 0.14, 0.5, 0.66), also = lift(t + 1.1, 8.7, 0.2, 0.3, 0.44, 0.55);
      tip(d, 'head', 0.05 * s(t * 2.3) * say, 0.09 * s(t * 0.9)); d.solve();
      d.arm('R', [0.16, -0.95 + 0.2 * say, 0.1 + 0.45 * say], [-0.12 * say + 0.12 * s(t * 3.1) * say, -1 + 1.15 * say + 0.12 * s(t * 4.7) * say, 0.12 + 0.9 * say]);
      d.arm('L', [0.16, -0.95 + 0.15 * also, 0.08 + 0.3 * also], [0.1 * also, -1 + 0.9 * also, 0.12 + 0.8 * also]);
      return;
    }
    case 'listen': {
      const nod = lift(t, 4.1, 0.1, 0.16, 0.18, 0.26);
      tip(d, 'head', 0.13 * nod, 0.05 * s(t * 0.7)); d.solve();
      hand(d, 'L', 0.03, 0.98 * tall, 0.19); hand(d, 'R', -0.04, 0.95 * tall, 0.22);
      return;
    }
    case 'phone': tip(d, 'neck', 0.2); d.solve(); tip(d, 'head', 0.24 + 0.02 * s(t * 0.6)); d.solve(); hand(d, 'R', -0.06, 1.16 * tall, 0.3); d.arm('L', [0.13, -1, 0.02], [0.03, -1, 0.12]); return;
    case 'up':
      tip(d, 'spine', -0.05); d.solve(); tip(d, 'chest', -0.09); d.solve(); tip(d, 'neck', -0.14); d.solve(); tip(d, 'head', -0.2 - 0.03 * s(t * 0.5), 0.1 * s(t * 0.23)); d.solve();
      d.arm('L', [0.14, -1, -0.02], [0.03, -1, 0.1]); d.arm('R', [0.14, -1, -0.02], [0.03, -1, 0.1]);
      return;
    case 'bag': d.arm('L', [0.13, -1, 0.02 + 0.03 * s(t * 2)], [0.02, -1, 0.07]); return;
    // both hands deep in the coat, the shoulders up
    case 'pockets': tip(d, 'chest', 0.07); d.solve(); tip(d, 'head', 0.06, 0.12 * s(t * 0.41)); d.solve(); hand(d, 'L', 0.17, 0.93 * tall, 0.1, 1.1); hand(d, 'R', -0.17, 0.93 * tall, 0.1, 1.1); return;
    // into the rain: bent, the chin in, one hand at the collar
    case 'rain': tip(d, 'spine', 0.1); d.solve(); tip(d, 'chest', 0.1); d.solve(); tip(d, 'neck', 0.12); d.solve(); tip(d, 'head', 0.1 + 0.03 * s(t * 0.8), 0.08 * s(t * 0.5)); d.solve(); hand(d, 'R', -0.02, 1.27 * tall, 0.2, 0.6); return;
    case 'fold': tip(d, 'head', 0.05, 0.35 * s(t * 0.37)); d.solve(); hand(d, 'L', -0.13, 1.13 * tall, 0.18, 0.9); hand(d, 'R', 0.12, 1.08 * tall, 0.21, 0.9); return;
  }
}

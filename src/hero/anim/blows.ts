// One clip format for everybody who fights: the hero, the foes, Zhen.
//
// A clip's clock is a phase, not seconds: 0 to 1 is the wind-up, 1 is the hit, 1 to 2 the strike going through, 2 to 3
// the recovery. Whoever plays it stretches each part to the blow it belongs to (`phaseOf`), so the picture and the rules
// can never disagree about when it lands.
//
// Everything is written from where the fighter faces, not from his chest: the hand sits on a ball round a point between
// the shoulders, and the blade has a direction of its own. Both are angles, and they run through every key on one curve.
// So a cut that is to pass in front of him does: between two blade directions written as arrows, the short way round may
// be behind his back, and the old cuts went that way.
import { Vector3 } from 'three/webgpu';
import type { Pose, Solver } from './pose';

/** degrees and metres (for somebody 1.75 m tall). Azimuth 0 is straight ahead, + is to his left; elevation + is up. */
export interface BlowKey {
  t: number;
  /** the right hand: azimuth, elevation, how far out */
  hand: readonly [number, number, number];
  /** where the blade points: azimuth, elevation */
  blade: readonly [number, number];
  /** which way its edge faces: 0 to his left, 90 down, 180 to his right */
  roll: number;
  /** the hips' turn, the chest's turn on top of it (+ left), the bend forward, the lean (+ left side up) */
  trunk: readonly [number, number, number, number];
  /** the pelvis: forward, down, to the left */
  hips: readonly [number, number, number];
  /** the left hand, in the chest's own space: left, up, forward */
  off: readonly [number, number, number];
}
/** One foot goes from the floor to a new place: between these two phases, to there from the body [left, forward, turned out]. */
export interface Step { foot: 'L' | 'R'; from: number; to: number; at: readonly [number, number, number]; lift?: number; /** not taken at all by a foot that stands this near there already (m) */ near?: number }
export interface Blow { keys: readonly BlowKey[]; steps: readonly Step[]; /** the left hand: two fingers out as a sword's twin, or a fist, or open */ free?: 'sword' | 'fist' | 'open' }

const key = (t: number, hand: BlowKey['hand'], blade: BlowKey['blade'], roll: number, trunk: BlowKey['trunk'], hips: BlowKey['hips'], off: BlowKey['off']): BlowKey => ({ t, hand, blade, roll, trunk, hips, off });

/** how the sword is carried between blows: where every cut begins and ends */
const REST = [[-42, -34, 0.42], [-6, -12], 80, [-6, -10, 5, 0], [0, 0.05, 0], [0.24, -0.26, 0.2]] as const;

export const BLOWS = {
  /** from over the right shoulder down across him to the left hip, the right foot landing under it */
  cut: {
    keys: [
      key(0, ...REST),
      key(0.22, [-88, 8, 0.42], [-72, 48], 40, [-18, -34, 0, 0], [-0.02, 0.04, -0.02], [0.2, -0.02, 0.36]),
      key(0.48, [-112, 34, 0.44], [-132, 52], 24, [-28, -50, -5, -3], [-0.03, 0.03, -0.03], [0.16, 0.08, 0.44]),
      key(0.76, [-70, 28, 0.54], [-82, 38], 28, [-8, -20, 6, 0], [0.07, 0.05, 0], [0.24, -0.02, 0.3]),
      key(1, [-20, 9, 0.62], [-4, 8], 34, [14, 20, 14, 2], [0.25, 0.12, 0.02], [0.36, -0.14, 0.04]),
      key(1.3, [22, -8, 0.6], [56, -12], 34, [24, 38, 18, 3], [0.29, 0.15, 0.03], [0.42, -0.18, -0.12]),
      key(1.7, [50, -22, 0.52], [100, -27], 30, [29, 48, 19, 3], [0.3, 0.16, 0.03], [0.43, -0.2, -0.2]),
      key(2.1, [60, -27, 0.48], [116, -31], 30, [30, 50, 17, 2], [0.28, 0.15, 0.03], [0.42, -0.2, -0.2]),
      key(2.5, [50, -31, 0.46], [98, -28], 44, [22, 36, 12, 1], [0.13, 0.1, 0.02], [0.36, -0.22, -0.02]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'L', from: 0.02, to: 0.5, at: [0.17, -0.3, 0.5], near: 0.26 }, { foot: 'R', from: 0.24, to: 0.96, at: [-0.13, 0.6, -0.05], lift: 0.08 }, { foot: 'L', from: 2.25, to: 2.8, at: [0.17, -0.12, 0.25] }],
    free: 'sword',
  },
  /** back again, flat, from the left hip to wide on the right, the left foot walking through */
  back: {
    keys: [
      key(0, [56, -28, 0.46], [108, -28], 40, [26, 42, 14, 1], [0.18, 0.13, 0.02], [0.38, -0.2, -0.1]),
      key(0.22, [76, -8, 0.42], [138, -4], 100, [32, 52, 8, 0], [0.06, 0.08, 0.03], [0.32, -0.12, 0.02]),
      key(0.48, [80, 5, 0.42], [146, 14], 160, [32, 54, 4, -2], [0.04, 0.07, 0.03], [0.26, -0.04, 0.12]),
      key(0.76, [44, 8, 0.52], [82, 13], 178, [12, 22, 6, 0], [0.1, 0.08, 0], [0.3, -0.06, 0.1]),
      key(1, [-6, 7, 0.63], [5, 6], 184, [-10, -14, 9, 2], [0.26, 0.13, -0.02], [0.4, -0.02, 0.02]),
      key(1.3, [-44, 5, 0.64], [-54, 3], 186, [-22, -34, 9, 3], [0.3, 0.15, -0.03], [0.46, 0.04, -0.08]),
      key(1.7, [-74, 6, 0.6], [-98, 4], 186, [-28, -46, 7, 3], [0.3, 0.15, -0.03], [0.46, 0.06, -0.12]),
      key(2.1, [-84, 6, 0.57], [-114, 6], 182, [-29, -48, 5, 2], [0.28, 0.14, -0.03], [0.44, 0.04, -0.1]),
      key(2.5, [-72, -10, 0.5], [-82, 2], 140, [-20, -34, 5, 1], [0.11, 0.08, -0.01], [0.34, -0.1, 0.08]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'R', from: 0.02, to: 0.5, at: [-0.16, -0.28, -0.5], near: 0.26 }, { foot: 'L', from: 0.24, to: 0.96, at: [0.15, 0.6, 0.1], lift: 0.08 }, { foot: 'R', from: 2.25, to: 2.8, at: [-0.16, 0.12, -0.2] }],
    free: 'sword',
  },
  /** drawn back to the hip, the free hand marking the man; then the whole body behind the point */
  thrust: {
    keys: [
      key(0, [-74, -2, 0.52], [-82, 8], 130, [-22, -36, 5, 1], [0.1, 0.08, -0.01], [0.32, -0.08, 0.1]),
      key(0.25, [-104, -14, 0.4], [-34, 10], 104, [-32, -44, 5, 0], [-0.02, 0.09, -0.02], [0.14, 0.06, 0.46]),
      key(0.52, [-122, -20, 0.36], [-6, 5], 92, [-38, -48, 7, 0], [-0.07, 0.12, -0.02], [0.06, 0.1, 0.52]),
      key(0.78, [-92, -10, 0.4], [-2, 3], 90, [-16, -20, 9, 0], [0.12, 0.15, 0], [0.16, 0.02, 0.4]),
      key(1, [-14, 5, 0.68], [0, 2], 90, [26, 34, 13, 0], [0.38, 0.17, 0.02], [0.42, -0.06, -0.12]),
      key(1.3, [-8, 6, 0.72], [1, 1], 90, [31, 42, 14, 0], [0.44, 0.19, 0.02], [0.44, 0.02, -0.3]),
      key(1.7, [-8, 6, 0.72], [1, 0], 90, [31, 43, 14, 0], [0.45, 0.2, 0.02], [0.43, 0.04, -0.34]),
      key(2.1, [-10, 4, 0.7], [1, 0], 90, [29, 40, 13, 0], [0.43, 0.19, 0.02], [0.43, 0.02, -0.32]),
      key(2.5, [-28, -14, 0.52], [-2, 0], 88, [12, 16, 9, 0], [0.22, 0.17, 0.01], [0.36, -0.14, -0.02]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'L', from: 0.05, to: 0.42, at: [0.16, -0.34, 0.6], near: 0.2 }, { foot: 'R', from: 0.42, to: 0.98, at: [-0.1, 0.76, 0], lift: 0.1 }, { foot: 'R', from: 2.3, to: 2.9, at: [-0.15, 0.16, -0.15] }],
    free: 'sword',
  },
  /** the heavy: wound right round to the right and down over a deep stance, then the whole of him unwinds through the man at the waist */
  sweep: {
    keys: [
      key(0, ...REST),
      key(0.24, [-92, -12, 0.42], [-96, 4], 20, [-26, -40, 4, 0], [-0.04, 0.09, -0.02], [0.12, 0.02, 0.42]),
      key(0.56, [-124, -16, 0.46], [-158, 6], 8, [-42, -58, 10, -2], [-0.1, 0.18, -0.04], [0, 0.08, 0.46]),
      key(0.8, [-104, -14, 0.5], [-142, 5], 4, [-30, -44, 12, -2], [0.02, 0.2, -0.02], [0.08, 0.04, 0.42]),
      key(0.92, [-58, -10, 0.58], [-78, 3], 2, [2, -6, 13, 0], [0.2, 0.2, 0], [0.26, -0.04, 0.24]),
      key(1, [-20, -6, 0.64], [-4, 1], 0, [24, 20, 13, 2], [0.32, 0.2, 0.02], [0.38, -0.08, 0.04]),
      key(1.35, [34, -2, 0.62], [78, 3], -4, [40, 48, 12, 3], [0.38, 0.21, 0.03], [0.44, -0.08, -0.16]),
      key(1.75, [72, 4, 0.54], [136, 9], -8, [46, 60, 11, 3], [0.38, 0.2, 0.03], [0.44, -0.06, -0.24]),
      key(2.15, [80, 5, 0.5], [148, 11], -8, [44, 58, 10, 2], [0.34, 0.19, 0.03], [0.43, -0.08, -0.22]),
      key(2.55, [54, -20, 0.46], [98, -18], 40, [22, 32, 9, 1], [0.16, 0.13, 0.02], [0.36, -0.18, -0.02]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'L', from: 0.05, to: 0.4, at: [0.2, -0.3, 0.6], near: 0.2 }, { foot: 'R', from: 0.55, to: 0.97, at: [-0.16, 0.72, -0.1], lift: 0.1 }, { foot: 'L', from: 2.3, to: 2.85, at: [0.17, -0.1, 0.25] }],
    free: 'open',
  },
  /** dropped low on the right, then up the front of him with the legs under it: what throws a man off his feet */
  rise: {
    keys: [
      key(0, ...REST),
      key(0.3, [-72, -46, 0.44], [-62, -26], 230, [-20, -28, 14, 1], [0, 0.17, -0.02], [0.24, -0.1, 0.34]),
      key(0.62, [-84, -54, 0.48], [-88, -30], 250, [-28, -36, 20, 2], [0.04, 0.27, -0.03], [0.22, -0.06, 0.36]),
      key(0.84, [-46, -42, 0.56], [-34, -26], 266, [-10, -10, 16, 1], [0.16, 0.22, 0], [0.3, -0.16, 0.16]),
      key(1, [-14, -4, 0.64], [-3, 16], 270, [12, 14, 6, 0], [0.28, 0.1, 0.02], [0.4, -0.24, -0.04]),
      key(1.35, [-4, 46, 0.6], [4, 82], 270, [20, 26, -8, -2], [0.3, -0.01, 0.03], [0.44, -0.26, -0.18]),
      key(1.75, [2, 60, 0.54], [40, 100], 266, [22, 30, -12, -3], [0.28, -0.02, 0.03], [0.44, -0.24, -0.2]),
      key(2.2, [-6, 52, 0.5], [30, 92], 240, [16, 22, -7, -2], [0.2, 0.02, 0.02], [0.4, -0.24, -0.1]),
      key(2.6, [-34, -4, 0.44], [-4, 30], 130, [2, 4, 3, 0], [0.08, 0.05, 0.01], [0.3, -0.26, 0.1]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'L', from: 0, to: 0.6, at: [0.17, -0.24, 0.45], near: 0.24, lift: 0.03 }, { foot: 'R', from: 0.45, to: 0.95, at: [-0.14, 0.56, -0.05], lift: 0.07 }, { foot: 'L', from: 2.25, to: 2.8, at: [0.17, -0.1, 0.25] }],
    free: 'open',
  },
} as const satisfies Record<string, Blow>;
export type BlowName = keyof typeof BLOWS;

/** Where a blow is in its clip, from the fight's own clock. `late`: how long the step in holds the wind-up back. */
export function phaseOf(t: number, wind: number, active: number, end: number, late = 0): number {
  if (t < wind) return Math.max(0, t + late) / (wind + late);
  const live = wind + active;
  if (t < live) return 1 + (t - wind) / active;
  return Math.min(3, 2 + (t - live) / Math.max(0.01, end - live));
}

const W = 16;
const flat = new Map<Blow, number[][]>();
function rows(b: Blow): number[][] {
  let r = flat.get(b);
  if (!r) flat.set(b, r = b.keys.map((k) => [k.t, ...k.hand, ...k.blade, k.roll, ...k.trunk, ...k.hips, ...k.off]));
  return r;
}
/** Through every key, one smooth curve, its slope at a key set by the time to the keys on either side (Showcase's `track`). */
export function track(keys: readonly (readonly number[])[], t: number, out: number[]): number[] {
  const n = keys.length, w = keys[0].length - 1;
  const still = t <= keys[0][0] ? keys[0] : t >= keys[n - 1][0] ? keys[n - 1] : null;
  if (still) { for (let j = 0; j < w; j++) out[j] = still[j + 1]; return out; }
  let i = 0;
  while (i < n - 2 && keys[i + 1][0] <= t) i++;
  const a = keys[i], b = keys[i + 1], before = keys[Math.max(0, i - 1)], after = keys[Math.min(n - 1, i + 2)];
  const span = b[0] - a[0], u = (t - a[0]) / span, u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = 3 * u2 - 2 * u3, h11 = u3 - u2;
  const d0 = Math.max(1e-4, b[0] - before[0]), d1 = Math.max(1e-4, after[0] - a[0]);
  for (let j = 1; j <= w; j++) out[j - 1] = h00 * a[j] + h10 * ((b[j] - before[j]) / d0) * span + h01 * b[j] + h11 * ((after[j] - a[j]) / d1) * span;
  return out;
}

const RAD = Math.PI / 180;
/** an azimuth and an elevation (degrees) as a direction */
export const toward = (az: number, el: number, out: Vector3): Vector3 => out.set(Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), Math.cos(az * RAD) * Math.cos(el * RAD));
/** the edge's direction for a blade along (az, el): 0 to the left along its arc, 90 down */
function edgeOf(az: number, el: number, roll: number, out: Vector3): Vector3 {
  const a = az * RAD, e = el * RAD, c = Math.cos(roll * RAD), s = Math.sin(roll * RAD);
  return out.set(c * Math.cos(a) + s * Math.sin(e) * Math.sin(a), -s * Math.cos(e), -c * Math.sin(a) + s * Math.sin(e) * Math.cos(a));
}

const v: number[] = new Array(W).fill(0), _at = new Vector3(), _dir = new Vector3(), _edge = new Vector3(), _pole = new Vector3();
const FREE = { sword: { curl: 0.42, shape: [-0.42, -0.42, 0.5, 0.5], thumb: 0.95 }, fist: { curl: 1, shape: [-0.07, 0, 0.07, 0.15], thumb: 0.9 }, open: { curl: 0.15, shape: [-0.07, 0, 0.07, 0.15], thumb: 0.3 } } as const;

/** The clip's pose at phase `u`, into `p`: the trunk, the arms and the head. The feet in `p` are left as they are. */
export function poseBlow(b: Blow, u: number, p: Pose, S: Solver): void {
  const s = S.rig.m.H / 1.75;
  track(rows(b), u, v);
  const [az, el, reach, baz, bel, roll, hy, cy, bend, lean, fwd, down, side, ox, oy, oz] = v;
  p.hips.set(side * s, -down * s, fwd * s);
  p.hipsRot.set(bend * 0.3 * RAD, hy * RAD, lean * 0.4 * RAD);
  p.spine.set(bend * 0.3 * RAD, cy * 0.4 * RAD, lean * 0.3 * RAD);
  p.chest.set(bend * 0.4 * RAD, cy * 0.6 * RAD, lean * 0.3 * RAD);
  // the eyes stay on the man
  p.neck.set(-bend * 0.35 * RAD, -(hy + cy) * 0.4 * RAD, -lean * 0.4 * RAD);
  p.head.set(-bend * 0.45 * RAD, -(hy + cy) * 0.52 * RAD, -lean * 0.4 * RAD);
  p.shrugL = p.shrugR = 0.03;
  S.trunk(p);
  toward(az, el, _at).multiplyScalar(reach * s).add(S.wp[S.rig.id.chest]);
  _at.y += 0.14 * s;
  S.grip(p, 'R', _at, toward(baz, bel, _dir), edgeOf(baz, bel, roll, _edge));
  p.handR.pole.copy(S.dirFromChest(_pole.set(-0.6, -0.55, -0.5)));
  p.handR.curl = 1; p.handR.thumb = 0.9; p.handR.spread = 0; p.handR.pinch = 0;
  S.fromChest(ox * s, oy * s, oz * s, p.handL.pos);
  p.handL.pole.copy(S.dirFromChest(_pole.set(0.65, -0.5, -0.5)));
  p.handL.rotW = 0; p.handL.spread = 0; p.handL.pinch = 0;
  const f = FREE[b.free ?? 'open'];
  p.handL.curl = f.curl; p.handL.thumb = f.thumb;
  for (let i = 0; i < 4; i++) p.handL.shape[i] = f.shape[i];
}

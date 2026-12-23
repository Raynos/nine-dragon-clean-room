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
/** One foot goes from the floor to a new place: between these two phases, to there from the body [left, forward, turned out], or home, to where it stands when nothing is going on. */
export interface Step { foot: 'L' | 'R'; from: number; to: number; at: readonly [number, number, number] | 'home'; lift?: number; /** its toe stays on the floor: drawn after him */ drag?: boolean; /** not taken at all by a foot that stands this near there already (m) */ near?: number }
export interface Blow { keys: readonly BlowKey[]; steps: readonly Step[]; /** held eye to eye: he looks at whom he looks at from where his head is then, and not from where it is when he stands */ faces?: true; /** begun out of a walk, he stops himself on the foot in front first (a foe's blow; the player's own go on as he runs) */ braces?: true; /** when it is over he goes straight to how he stands then, and does not get up out of it in his own time */ brief?: true; /** whoever comes running in it for several metres: till the hit his feet are the run's, and only then the clip's */ runs?: true; /** the left hand: two fingers out as a sword's twin, or a fist, or open */ free?: 'sword' | 'fist' | 'open'; /** with `both`: what he holds is round and has no edge, so either hand turns about it as its forearm comes; 'in': with both thumbs towards his neck */ round?: true | 'in'; /** his right wrist folds no further than a wrist does: what he holds is turned about its own length for it. For a stance: in a blow the edge has to lead. Not for a gun, which has an upper side */ eases?: boolean; /** with `both`: drawn to the line through his right wrist, 8 cm beside the shaft (the two blows with a gun's butt, whose left wrist turns over on the true one) */ wrist?: boolean; /** where the elbows point, the right one (out to its side, up, forward); left out: down and behind */ elbows?: readonly [number, number, number]; /** nothing in his right hand either: it hangs open, and `blade` says nothing */ empty?: boolean; /** both hands on it: the left one so far along from the right (m; less than 0 is behind it), and `off` says nothing */ both?: number; /** a way to stand in one spot, at a lever: his hips go where the keys have them, over feet that stay */ rooted?: true; /** no blow but a way to stand: it goes round in so many seconds, its last key its first */ loop?: number }

const key = (t: number, hand: BlowKey['hand'], blade: BlowKey['blade'], roll: number, trunk: BlowKey['trunk'], hips: BlowKey['hips'], off: BlowKey['off']): BlowKey => ({ t, hand, blade, roll, trunk, hips, off });

/** how the sword is carried between blows: where every cut begins and ends */
const REST = [[-42, -34, 0.42], [-6, -12], 80, [-6, -10, 5, 0], [0, 0.05, 0], [0.24, -0.26, 0.2]] as const;

export const BLOWS = {
  /** from over the right shoulder down across him to the left hip, the right foot landing under it */
  cut: {
    keys: [
      key(0, ...REST),
      key(0.22, [-88, 8, 0.42], [-72, 48], 40, [-32, -34, 2, 0], [-0.05, 0.09, -0.03], [0.2, -0.02, 0.36]),
      key(0.46, [-112, 34, 0.44], [-132, 52], 24, [-46, -46, 0, -3], [-0.07, 0.17, -0.04], [0.16, 0.08, 0.44]),
      key(0.76, [-70, 28, 0.54], [-82, 38], 28, [-14, -22, 14, 0], [0.12, 0.23, 0], [0.24, -0.02, 0.3]),
      key(1, [-20, 11, 0.6], [-4, 8], 34, [16, 20, 30, 2], [0.25, 0.27, 0.02], [0.36, -0.14, 0.04]),
      key(1.3, [22, -4, 0.58], [56, -12], 34, [26, 38, 35, 3], [0.24, 0.31, 0.03], [0.42, -0.18, -0.12]),
      key(1.7, [50, -16, 0.52], [100, -25], 30, [30, 48, 37, 3], [0.22, 0.33, 0.03], [0.43, -0.2, -0.2]),
      key(2.2, [60, -18, 0.48], [116, -26], 30, [30, 50, 34, 2], [0.2, 0.32, 0.03], [0.42, -0.2, -0.2]),
      key(2.5, [54, -24, 0.46], [100, -26], 44, [24, 38, 24, 1], [0.02, 0.2, 0.03], [0.36, -0.22, -0.02]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'R', from: 0.1, to: 0.76, at: [-0.13, 0.56, -0.05], lift: 0.08 }, { foot: 'L', from: 0.3, to: 0.98, at: [0.17, -0.28, 0.5], near: 0.3, drag: true }, { foot: 'R', from: 2.4, to: 2.72, at: 'home', lift: 0.1 }, { foot: 'L', from: 2.68, to: 2.98, at: 'home', lift: 0.08 }],
    free: 'sword',
  },
  /** back again, flat, from the left hip to wide on the right, the left foot walking through */
  back: {
    keys: [
      key(0, [58, -18, 0.47], [112, -26], 40, [29, 47, 33, 1], [0.27, 0.27, 0.02], [0.4, -0.2, -0.15]),
      key(0.22, [74, -6, 0.42], [136, -8], 100, [34, 53, 28, 0], [0.2, 0.25, 0.03], [0.32, -0.12, 0.02]),
      key(0.5, [80, 7, 0.42], [146, 12], 160, [35, 55, 21, -2], [0.12, 0.22, 0.03], [0.26, -0.04, 0.12]),
      key(0.76, [44, 10, 0.52], [82, 13], 178, [12, 22, 23, 0], [0.19, 0.24, 0], [0.3, -0.06, 0.1]),
      key(1, [-6, 10, 0.61], [5, 6], 184, [-10, -14, 28, 2], [0.29, 0.27, -0.02], [0.4, -0.02, 0.02]),
      key(1.3, [-44, 9, 0.62], [-54, 3], 186, [-22, -34, 32, 3], [0.34, 0.28, -0.03], [0.46, 0.04, -0.08]),
      key(1.7, [-74, 10, 0.58], [-98, 4], 186, [-28, -46, 33, 3], [0.34, 0.34, -0.03], [0.46, 0.06, -0.12]),
      key(2.2, [-84, 10, 0.56], [-114, 6], 182, [-29, -48, 30, 2], [0.28, 0.33, -0.03], [0.44, 0.04, -0.1]),
      key(2.5, [-74, -4, 0.5], [-90, 2], 150, [-22, -38, 22, 1], [0.02, 0.2, 0.02], [0.36, -0.06, 0.04]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'R', from: 0.12, to: 0.78, at: [-0.12, 0.6, 0.05], lift: 0.08, near: 0.12 }, { foot: 'L', from: 0.4, to: 1, at: [0.17, -0.28, 0.5], near: 0.36, drag: true }, { foot: 'R', from: 2.4, to: 2.72, at: 'home', lift: 0.1 }, { foot: 'L', from: 2.68, to: 2.98, at: 'home', lift: 0.08 }],
    free: 'sword',
  },
  /** the answer, out of a blow slipped or parried: gathered at the left hip while he is still going, then flat and wide across the man with the whole lunge behind it, and he ends low and long */
  counter: {
    keys: [
      key(0, ...REST),
      key(0.32, [62, -10, 0.42], [128, -14], 120, [22, 36, 18, 0], [0, 0.16, 0.03], [0.26, -0.1, 0.1]),
      key(0.62, [78, 2, 0.42], [146, 6], 165, [32, 50, 22, -2], [0.05, 0.22, 0.03], [0.24, -0.04, 0.14]),
      key(0.84, [58, 8, 0.5], [104, 11], 174, [16, 28, 25, -1], [0.15, 0.26, 0.01], [0.28, -0.04, 0.1]),
      key(1, [20, 11, 0.6], [38, 10], 181, [-2, -2, 29, 1], [0.23, 0.29, -0.01], [0.37, -0.02, 0.04]),
      key(1.15, [-6, 12, 0.65], [2, 8], 184, [-14, -20, 32, 3], [0.27, 0.31, -0.02], [0.43, 0, -0.02]),
      key(1.42, [-48, 14, 0.64], [-58, 10], 186, [-26, -38, 35, 4], [0.28, 0.34, -0.03], [0.46, 0.06, -0.1]),
      key(1.7, [-78, 16, 0.6], [-102, 14], 186, [-32, -50, 36, 4], [0.27, 0.37, -0.03], [0.46, 0.08, -0.14]),
      key(2.2, [-88, 14, 0.57], [-118, 12], 184, [-32, -51, 33, 3], [0.23, 0.36, -0.03], [0.45, 0.06, -0.12]),
      key(2.5, [-74, -4, 0.5], [-90, 2], 150, [-22, -38, 22, 1], [0.02, 0.2, 0.02], [0.36, -0.06, 0.04]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'R', from: 0.08, to: 0.78, at: [-0.12, 0.62, 0.05], lift: 0.08 }, { foot: 'L', from: 0.3, to: 1, at: [0.17, -0.27, 0.5], near: 0.34, drag: true }, { foot: 'R', from: 2.4, to: 2.72, at: 'home', lift: 0.1 }, { foot: 'L', from: 2.68, to: 2.98, at: 'home', lift: 0.08 }],
    free: 'open',
  },
  /** drawn back to the hip, the free hand marking the man; then the whole body behind the point */
  thrust: {
    keys: [
      key(0, [-78, 6, 0.54], [-98, 6], 150, [-27, -44, 30, 1], [0.27, 0.27, -0.02], [0.4, 0, 0]),
      key(0.25, [-104, -8, 0.42], [-40, 8], 104, [-36, -46, 24, 0], [0.16, 0.25, -0.02], [0.14, 0.06, 0.42]),
      key(0.54, [-122, -18, 0.36], [-6, 5], 92, [-42, -48, 15, 0], [0.03, 0.22, -0.02], [0.06, 0.1, 0.5]),
      key(0.78, [-92, -10, 0.4], [-2, 3], 90, [-16, -20, 20, 0], [0.19, 0.25, 0], [0.16, 0.02, 0.4]),
      key(1, [-14, 9, 0.66], [0, 1], 90, [26, 34, 31, 0], [0.39, 0.29, 0.02], [0.42, -0.06, -0.12]),
      key(1.3, [-8, 11, 0.7], [1, 0], 90, [31, 42, 36, 0], [0.44, 0.31, 0.02], [0.44, 0.02, -0.3]),
      key(1.7, [-8, 12, 0.7], [1, -1], 90, [31, 43, 38, 0], [0.45, 0.33, 0.02], [0.43, 0.04, -0.34]),
      key(2.2, [-10, 10, 0.68], [1, -1], 90, [29, 40, 35, 0], [0.4, 0.3, 0.02], [0.43, 0.02, -0.32]),
      key(2.5, [-24, -4, 0.56], [-2, 0], 88, [14, 20, 25, 0], [0.06, 0.22, 0.03], [0.38, -0.1, -0.1]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'L', from: 0.05, to: 0.42, at: [0.16, -0.24, 0.6], near: 0.26 }, { foot: 'R', from: 0.1, to: 0.44, at: [-0.14, 0.38, -0.2], lift: 0.07, near: 0.14 }, { foot: 'R', from: 0.46, to: 0.84, at: [-0.1, 0.76, 0], lift: 0.1 }, { foot: 'L', from: 0.5, to: 1, at: [0.16, -0.27, 0.6], near: 0.36, drag: true }, { foot: 'R', from: 2.4, to: 2.72, at: 'home', lift: 0.1 }, { foot: 'L', from: 2.68, to: 2.98, at: 'home', lift: 0.08 }],
    free: 'sword',
  },
  /** the heavy: up tall on the back leg with the blade behind his head, then all of him comes down through the man and round low to his left, nearly to one knee, and he stays there */
  cleave: {
    keys: [
      key(0, ...REST),
      key(0.24, [-74, 24, 0.42], [-58, 62], 56, [-30, -32, 0, 0], [-0.08, 0.03, -0.03], [0.2, 0.02, 0.36]),
      key(0.54, [-62, 64, 0.46], [-52, 118], 66, [-40, -40, -12, -3], [-0.14, -0.04, -0.05], [0.12, 0.24, 0.34]),
      key(0.72, [-60, 66, 0.48], [-52, 124], 68, [-36, -38, -12, -3], [-0.06, -0.03, -0.04], [0.12, 0.24, 0.34]),
      key(0.88, [-42, 48, 0.56], [-34, 72], 66, [-8, -12, 12, 0], [0.16, 0.12, 0], [0.24, 0.04, 0.26]),
      key(1, [-16, 18, 0.62], [-6, 14], 58, [18, 18, 31, 1], [0.32, 0.26, 0.02], [0.36, -0.1, 0.06]),
      key(1.35, [24, -2, 0.6], [56, -14], 44, [34, 36, 41, 3], [0.38, 0.38, 0.03], [0.43, -0.12, -0.14]),
      key(1.75, [52, -8, 0.54], [104, -16], 34, [40, 46, 43, 3], [0.38, 0.42, 0.03], [0.44, -0.1, -0.24]),
      key(2.3, [58, -8, 0.52], [112, -16], 32, [38, 45, 41, 2], [0.35, 0.42, 0.03], [0.43, -0.12, -0.22]),
      key(2.58, [44, -20, 0.48], [84, -20], 48, [20, 26, 29, 1], [0.05, 0.28, 0.03], [0.36, -0.18, -0.04]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'L', from: 0.05, to: 0.4, at: [0.2, -0.2, 0.6], near: 0.2 }, { foot: 'R', from: 0.5, to: 0.97, at: [-0.16, 0.74, -0.1], lift: 0.13 }, { foot: 'L', from: 0.56, to: 1, at: [0.2, -0.29, 0.6], near: 0.34, drag: true }, { foot: 'R', from: 2.5, to: 2.78, at: 'home', lift: 0.1 }, { foot: 'L', from: 2.74, to: 2.98, at: 'home', lift: 0.08 }],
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
    steps: [{ foot: 'R', from: 0.3, to: 0.84, at: [-0.14, 0.56, -0.05], lift: 0.07 }, { foot: 'L', from: 0.5, to: 1, at: [0.17, -0.28, 0.5], near: 0.36, drag: true }, { foot: 'R', from: 2.4, to: 2.72, at: 'home', lift: 0.1 }, { foot: 'L', from: 2.68, to: 2.98, at: 'home', lift: 0.08 }],
    free: 'open',
  },
} as const satisfies Record<string, Blow>;
export type BlowName = keyof typeof BLOWS;
/** blows somebody else has learnt, by name: src/moves puts his bosses' lessons in here */
export const MORE: Record<string, Blow> = {};

/** The rules are done with a blow when he may act again; his body is only this far through getting up by then, and takes its own time over the rest. */
export const LET_GO = 0.6;
/** Where a blow is in its clip, from the fight's own clock. `late`: how long the step in holds the wind-up back. */
export function phaseOf(t: number, wind: number, active: number, end: number, late = 0): number {
  if (t < wind) return Math.max(0, t + late) / (wind + late);
  const live = wind + active;
  if (t < live) return 1 + (t - wind) / active;
  return 2 + LET_GO * Math.min(1, (t - live) / Math.max(0.01, end - live));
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

/** how far his right hand turns about what it holds from where the forearm would have it (rad) */
const EASY = 1.1;
const soft = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const _free = new Vector3(), _turn = new Vector3(), v: number[] = new Array(W).fill(0), _at = new Vector3(), _dir = new Vector3(), _edge = new Vector3(), _pole = new Vector3(), _reach = new Vector3(), _side = new Vector3();
const FREE = { sword: { curl: 0.42, shape: [-0.42, -0.42, 0.5, 0.5], thumb: 0.95 }, fist: { curl: 1, shape: [-0.07, 0, 0.07, 0.15], thumb: 0.9 }, open: { curl: 0.15, shape: [-0.07, 0, 0.07, 0.15], thumb: 0.3 } } as const;

/** where the pelvis is at phase `u`: how far forward, how far down (m, for somebody 1.75 m tall) */
export function hipsOf(b: Blow, u: number): [number, number] { track(rows(b), u, v); return [v[10], v[11]]; }
/** Where on the shaft his left hand is: at its place, but a long shaft slides through it when his arm is too short (along it from the right hand; m, on this body). */
function along(both: number, S: Solver): number {
  const s = S.rig.m.H / 1.75, want = both * s;
  if (both < 0.2) return want;
  const far = (S.upper + S.fore) * 0.93, x = _reach.subVectors(_at, S.wp[S.rig.id.armL]).dot(_dir), left = x * x - _reach.lengthSq() + far * far;
  return Math.max(0.12 * s, left < 0 ? Math.min(want, -x) : Math.min(want, Math.sqrt(left) - x));
}
/** Which way the knuckles of his left hand point on a shaft along `dir`: on from his forearm, across the shaft, so that the wrist stays straight and the fingers close round it. */
function knuckles(at: Vector3, dir: Vector3, pole: Vector3, S: Solver, out: Vector3, right = false): Vector3 {
  const { wp, rig, upper, fore } = S, a = wp[right ? rig.id.armR : rig.id.armL], d = _reach.subVectors(at, a).length() || 1e-3, to = _reach.divideScalar(d);
  const x = Math.min(d, (upper * upper - fore * fore + d * d) / (2 * d)), off = Math.sqrt(Math.max(0, upper * upper - x * x));
  // (from the elbow to the hand. Where the arm runs along the shaft there is no across: then to his right and up, as a hand comes under a spear)
  out.copy(pole).addScaledVector(to, -pole.dot(to)).normalize().multiplyScalar(-off).addScaledVector(to, d - x).divideScalar(fore);
  out.add(S.dirFromChest(_side.set(right ? 0.4 : -0.4, 0.15, 0)));
  return out.addScaledVector(dir, -out.dot(dir)).normalize();
}
/** What goes on in a stance while he stands or walks in it, on top of the clip: degrees and metres as in a key. `hand`, `blade`: added to its azimuth, elevation (and reach) */
export interface Life { hand: [number, number, number]; blade: [number, number]; trunk: [number, number]; lean: number; off: [number, number, number]; shrug: number }
/** The clip's pose at phase `u`, into `p`: the trunk, the arms and the head. The feet in `p` are left as they are.
 *  `walks`: how he carries himself while his legs do something else: they keep his hips, and he only stands lower. */
export function poseBlow(b: Blow, u: number, p: Pose, S: Solver, walks = false, life: Life | null = null): void {
  const s = S.rig.m.H / 1.75;
  track(rows(b), u, v);
  if (life) { for (let i = 0; i < 3; i++) { v[i] += life.hand[i]; v[13 + i] += life.off[i]; } v[3] += life.blade[0]; v[4] += life.blade[1]; v[7] += life.trunk[0]; v[8] += life.trunk[1]; v[9] += life.lean; }
  const [az, el, reach, baz, bel, roll, hy, cy, bend, lean, fwd, down, side, ox, oy, oz] = v;
  const stays = walks && !!b.rooted;
  if (stays) { p.hips.x += side * s; p.hips.y -= down * s; p.hips.z += fwd * s; p.hipsRot.set(bend * 0.3 * RAD, hy * RAD, lean * 0.4 * RAD); }
  else if (walks) p.hips.y -= down * 0.7 * s;
  else { p.hips.set(side * s, -down * s, fwd * s); p.hipsRot.set(bend * 0.3 * RAD, hy * RAD, lean * 0.4 * RAD); }
  p.spine.set(bend * 0.3 * RAD, (cy * 0.4 + (walks && !stays ? hy * 0.6 : 0)) * RAD, lean * 0.3 * RAD);
  p.chest.set(bend * 0.4 * RAD, cy * 0.6 * RAD, lean * 0.3 * RAD);
  // the eyes stay on the man
  p.neck.set(-bend * 0.35 * RAD, -(hy + cy) * 0.4 * RAD, -lean * 0.4 * RAD);
  p.head.set(-bend * 0.45 * RAD, -(hy + cy) * 0.52 * RAD, -lean * 0.4 * RAD);
  p.shrugL = p.shrugR = 0.03 + (life?.shrug ?? 0);
  S.trunk(p);
  toward(az, el, _at).multiplyScalar(reach * s).add(S.wp[S.rig.id.chest]);
  _at.y += 0.14 * s;
  toward(baz, bel, _dir); edgeOf(baz, bel, roll, _edge); p.handR.pole.copy(S.dirFromChest(_pole.set(-0.6, -0.55, -0.5)));
  if (b.eases) {
    // (over the limit the turn goes down again, to nothing where it would be the wrong way round altogether: so it never jumps from one side to the
    // other. And where the arm runs along the blade no turn is better than another)
    const free = knuckles(_at, _dir, p.handR.pole, S, _free, true), far = Math.atan2(_turn.crossVectors(free, _edge).dot(_dir), free.dot(_edge)), by = Math.abs(far);
    const across = Math.sqrt(Math.max(0, 1 - _turn.subVectors(_at, S.wp[S.rig.id.armR]).normalize().dot(_dir) ** 2));
    if (by > EASY) _edge.applyAxisAngle(_dir, (Math.sign(far) * EASY * (Math.PI - by) / (Math.PI - EASY) - far) * soft((across - 0.15) / 0.4));
  }
  S.grip(p, 'R', _at, _dir, _edge);
  p.handR.curl = 1; p.handR.thumb = 0.9; p.handR.spread = 0; p.handR.pinch = 0;
  if (b.empty) { p.handR.pos.copy(_at); p.handR.rotW = 0; p.handR.curl = b.free === 'fist' ? 1 : 0.3; p.handR.thumb = b.free === 'fist' ? 0.9 : 0.35; }
  S.fromChest(ox * s, oy * s, oz * s, p.handL.pos);
  p.handL.pole.copy(S.dirFromChest(_pole.set(0.65, -0.5, -0.5)));
  if (b.elbows) { const [x, y, z] = b.elbows; p.handR.pole.copy(S.dirFromChest(_pole.set(-x, y, z))); p.handL.pole.copy(S.dirFromChest(_pole.set(x, y, z))); }
  p.handL.rotW = 0; p.handL.spread = 0; p.handL.pinch = 0;
  const f = FREE[b.free ?? 'open'];
  if (b.both !== undefined) {
    // (the shaft runs through his right palm, and not through the wrist that was put there)
    if (!b.wrist) S.palm(p, 'R', _at);
    if (b.round) S.hold(p, 'R', _at, _dir, knuckles(_at, _dir, p.handR.pole, S, _edge, true));
    _at.addScaledVector(_dir, along(b.both, S)); if (!b.elbows) p.handL.pole.copy(S.dirFromChest(_pole.set(0.65, -0.6, -0.3)));
    if (b.round) S.hold(p, 'L', _at, b.round === 'in' ? _dir.negate() : _dir, knuckles(_at, _dir, p.handL.pole, S, _edge));
    else S.hold(p, 'L', _at, _dir, knuckles(_at, _dir, p.handL.pole, S, _edge));
    p.handL.curl = 1; p.handL.thumb = 0.9;
    for (let i = 0; i < 4; i++) p.handL.shape[i] = 0;
    return;
  }
  p.handL.curl = f.curl; p.handL.thumb = f.thumb;
  for (let i = 0; i < 4; i++) p.handL.shape[i] = f.shape[i];
}

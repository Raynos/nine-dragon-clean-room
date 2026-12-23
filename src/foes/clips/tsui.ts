// Tsui (rules: foes/bosses/tsui.ts). She has shown people how to do this for twenty years, so each of her own blows is as clear as a drawing of it, and her wooden sword is a pointer first.
//   down: up over the right shoulder, and down.   across: flat, from far out on her right.   sham: the same, and it stops half way.   late: it comes after all.
//   rap: no more than a wrist, for a cut she had written down.   there: one long step to where he is about to be.
//   furniture: what she lifts is told by her knees. Oak: she squats for it with a straight back, and carries it low. Balsa: she stoops for it on straight legs, and it is up at once.
// In the third round she stands as he does and strikes as he does: those are his own clips (hero/anim/blows.ts), wound up for as long as a foe has to be, and then as quick as he is.
import { type Blow, type BlowKey, BLOWS } from '../../hero/anim/blows';
import { key } from './key';

/** the left hand: on her hip; before her, to show the way; at a chair's other side */
const HIP = [0.25, -0.38, 0.04] as const, SHOWS = [0.18, -0.06, 0.42] as const;
const REST = [[-20, -22, 0.46], [-3, 6], 88, [-14, -16, 4, 0], [0, 0.05, 0], HIP] as const;
const goes = (far: number, wide = -0.13): Blow['steps'] => [{ foot: 'R', from: 0.56, to: 0.94, at: [wide, far, -0.05], lift: 0.05 }, { foot: 'L', from: 0.62, to: 1.45, at: [0.16, -0.26, 0.45], near: 0.34, drag: true }, { foot: 'R', from: 2.2, to: 2.55, at: 'home', lift: 0.05 }, { foot: 'L', from: 2.5, to: 2.9, at: 'home', lift: 0.04 }];
const loop = (keys: Blow['keys'], secs: number, more: Partial<Blow> = {}): Blow & { loop: number } => ({ keys, steps: [], loop: secs, free: 'fist', ...more });
const still = (secs: number, ...k: readonly [BlowKey['hand'], BlowKey['blade'], number, BlowKey['trunk'], BlowKey['hips'], BlowKey['off']]): Blow & { loop: number } => { const [h, b, r, [a, c, bend, lean], p, o] = k; return loop([key(0, ...k), key(1.5, h, b, r, [a, c, bend + 2, lean], [p[0], p[1] + 0.012, p[2]], o), key(3, ...k)], secs); };

/** how he carries his sword: where every one of his cuts begins (hero/anim/blows.ts) */
const HIS = BLOWS.cut.keys[0];
/** two keys of a clip, so far on the way from one to the other */
const between = (a: BlowKey, b: BlowKey, k: number): BlowKey => { const m = <T extends readonly number[]>(p: T, q: T): T => p.map((v, i) => v + (q[i]! - v) * k) as unknown as T; return { t: a.t, hand: m(a.hand, b.hand), blade: m(a.blade, b.blade), roll: a.roll + (b.roll - a.roll) * k, trunk: m(a.trunk, b.trunk), hips: m(a.hips, b.hips), off: m(a.off, b.off) }; };
/** One of his, given back: to where he winds up, held there, and from there on as he does it. `wound`: which of his keys that is. `late`: a flat one of his meets the man a little
 *  further along its way than where his clip has the hit (his blade cuts all the while, hers in one moment) */
function given(b: Blow, wound: number, late = 0): Blow {
  const set = b.keys[wound]!, [hit] = b.keys.filter((k) => k.t === 1), ahead = Math.min(set.hips[0], hit!.hips[0] - 0.25), held = { ...set, hips: [ahead, set.hips[1], set.hips[2]] as const }, right = b.steps.filter((s) => s.foot === 'R' && s.at !== 'home').at(-1)!;
  const via = b.keys.slice(1, wound), after = b.keys.slice(wound + 1).filter((k) => k.t < 1), last = after.at(-1);
  return { free: b.free, steps: [{ ...right, from: 0.56, to: 0.94 }, ...goes(0).slice(1)], keys: [{ ...HIS, t: 0 }, ...via.slice(-1).map((k) => ({ ...k, t: 0.2 })), { ...held, t: 0.45 }, { ...held, t: 0.8 }, ...(last ? [{ ...last, t: 0.91 }] : []), ...b.keys.filter((k) => k.t >= 1).map((k, i, all) => (i ? k : between(k, all[1]!, late)))] };
}
/** two hands at what she has lifted: right, up, ahead, and the left one across from it */
const lifts = (t: number, el: number, r: number, trunk: BlowKey['trunk'], hips: BlowKey['hips'], off: BlowKey['off'], az = -24): BlowKey => key(t, [az, el, r], [az, 60], 90, trunk, hips, off);

export const TSUI_CLIPS = {
  tsui_plan: loop([key(0, ...REST), key(1.5, [-14, -20, 0.47], [4, 8], 88, [-13, -14, 4, 0], [0, 0.055, 0], HIP), key(3, ...REST)], 3.6),
  tsui_down: {
    free: 'open',
    keys: [
      key(0, ...REST),
      key(0.2, [-62, 20, 0.44], [-40, 74], 60, [-22, -22, 0, 0], [-0.03, 0.05, -0.02], SHOWS),
      key(0.45, [-70, 56, 0.5], [-78, 108], 50, [-30, -32, -5, -2], [-0.1, 0.06, -0.03], SHOWS),
      key(0.8, [-71, 58, 0.5], [-82, 110], 50, [-31, -34, -6, -2], [-0.11, 0.06, -0.03], SHOWS),
      key(0.91, [-42, 36, 0.56], [-34, 56], 50, [-8, -12, 9, 0], [0.09, 0.15, 0], [0.24, -0.06, 0.26]),
      key(1, [-14, 8, 0.61], [-2, 6], 50, [14, 14, 23, 1], [0.27, 0.21, 0.01], [0.32, -0.16, 0.06]),
      key(1.4, [16, -10, 0.55], [44, -16], 44, [20, 26, 27, 2], [0.29, 0.25, 0.02], [0.36, -0.2, -0.06]),
      key(2, [24, -14, 0.5], [64, -18], 46, [20, 28, 24, 1], [0.27, 0.23, 0.02], [0.36, -0.22, -0.06]),
      key(2.6, [-10, -24, 0.46], [8, -4], 72, [0, 0, 11, 0], [0.09, 0.12, 0], [0.28, -0.32, 0]),
      key(3, ...REST),
    ],
    steps: goes(0.5),
  },
  tsui_across: {
    free: 'open',
    keys: [
      key(0, ...REST),
      key(0.2, [-84, -4, 0.48], [-84, 6], 20, [-20, -24, 2, 0], [-0.03, 0.07, 0.02], SHOWS),
      key(0.45, [-112, 6, 0.56], [-134, 8], 4, [-32, -40, 2, 1], [-0.09, 0.1, 0.03], SHOWS),
      key(0.8, [-113, 6, 0.56], [-138, 8], 2, [-33, -42, 2, 1], [-0.1, 0.11, 0.03], SHOWS),
      key(0.91, [-62, 8, 0.58], [-70, 8], 2, [-10, -14, 9, 0], [0.07, 0.17, 0], [0.24, -0.04, 0.22]),
      key(1, [-14, 8, 0.61], [-2, 5], 4, [14, 14, 17, -1], [0.24, 0.2, -0.02], [0.32, -0.08, 0]),
      key(1.4, [30, 5, 0.54], [58, 0], 6, [24, 30, 18, -1], [0.26, 0.22, -0.03], [0.38, -0.12, -0.12]),
      key(2, [40, 0, 0.5], [78, -4], 12, [22, 32, 15, -1], [0.24, 0.2, -0.02], [0.36, -0.16, -0.1]),
      key(2.6, [-10, -20, 0.46], [10, 0], 66, [0, 0, 8, 0], [0.09, 0.11, 0], [0.28, -0.32, 0]),
      key(3, ...REST),
    ],
    steps: goes(0.48, -0.16),
  },
  /** all of it but the last: her hips stay where they are, and the sword stands in the air beside him */
  tsui_sham: {
    free: 'open',
    keys: [
      key(0, ...REST),
      key(0.2, [-84, -4, 0.48], [-84, 6], 20, [-20, -24, 2, 0], [-0.03, 0.07, 0.02], SHOWS),
      key(0.45, [-112, 6, 0.56], [-134, 8], 4, [-32, -40, 2, 1], [-0.09, 0.1, 0.03], SHOWS),
      key(0.8, [-113, 6, 0.56], [-138, 8], 2, [-33, -42, 2, 1], [-0.1, 0.11, 0.03], SHOWS),
      key(0.91, [-82, 8, 0.56], [-98, 8], 4, [-24, -30, 4, 0], [-0.03, 0.12, 0.02], SHOWS),
      key(1, [-66, 8, 0.55], [-78, 9], 6, [-20, -25, 5, 0], [0.01, 0.12, 0.01], SHOWS),
      key(1.4, [-68, 9, 0.55], [-80, 12], 8, [-21, -26, 5, 0], [0, 0.12, 0.01], SHOWS),
      key(2, [-86, 7, 0.55], [-102, 9], 5, [-26, -32, 3, 0], [-0.05, 0.11, 0.02], SHOWS),
      key(2.6, [-110, 6, 0.56], [-132, 8], 3, [-32, -40, 2, 1], [-0.09, 0.1, 0.03], SHOWS),
      key(3, [-112, 6, 0.56], [-134, 8], 3, [-32, -40, 2, 1], [-0.09, 0.1, 0.03], SHOWS),
    ],
    steps: [{ foot: 'R', from: 0.5, to: 0.86, at: [-0.15, 0.4, -0.05], lift: 0.05 }, { foot: 'L', from: 0.54, to: 0.94, at: [0.16, -0.26, 0.45], near: 0.2, drag: true }],
  },
  tsui_late: {
    free: 'open',
    keys: [
      key(0, [-96, 6, 0.54], [-112, 8], 6, [-26, -33, 3, 0], [-0.05, 0.1, 0.02], SHOWS),
      key(0.2, [-110, 7, 0.56], [-132, 9], 4, [-32, -40, 2, 1], [-0.09, 0.11, 0.03], SHOWS),
      key(0.45, [-114, 8, 0.56], [-140, 10], 2, [-34, -43, 2, 1], [-0.11, 0.12, 0.03], SHOWS),
      key(0.8, [-114, 8, 0.56], [-141, 10], 2, [-34, -43, 2, 1], [-0.11, 0.12, 0.03], SHOWS),
      key(0.91, [-62, 8, 0.58], [-70, 8], 2, [-10, -14, 11, 0], [0.07, 0.19, 0], [0.24, -0.04, 0.22]),
      key(1, [-14, 8, 0.62], [-2, 5], 4, [16, 16, 20, -1], [0.27, 0.23, -0.02], [0.32, -0.08, 0]),
      key(1.4, [32, 5, 0.54], [62, 0], 6, [26, 34, 21, -1], [0.29, 0.25, -0.03], [0.38, -0.12, -0.12]),
      key(2, [42, 0, 0.5], [82, -4], 12, [24, 34, 17, -1], [0.26, 0.22, -0.02], [0.36, -0.16, -0.1]),
      key(2.6, [-10, -20, 0.46], [10, 0], 66, [0, 0, 8, 0], [0.09, 0.11, 0], [0.28, -0.32, 0]),
      key(3, ...REST),
    ],
    steps: [goes(0.52, -0.16)[0]!, { foot: 'L', from: 0.86, to: 1.95, at: [0.16, -0.26, 0.45], drag: true }, ...goes(0).slice(2)],
  },
  tsui_rap: {
    free: 'fist',
    keys: [
      key(0, ...REST),
      key(0.2, [-24, 4, 0.4], [-14, 62], 88, [-14, -16, 1, 0], [-0.03, 0.05, 0], HIP),
      key(0.45, [-24, 28, 0.38], [-16, 116], 90, [-16, -18, -4, 0], [-0.08, 0.05, 0], HIP),
      key(0.8, [-24, 30, 0.38], [-16, 122], 90, [-16, -19, -5, 0], [-0.09, 0.05, 0], HIP),
      key(0.91, [-16, 24, 0.5], [-6, 66], 90, [0, -2, 6, 0], [0.09, 0.11, 0], HIP),
      key(1, [-10, 8, 0.61], [0, 6], 90, [10, 8, 14, 0], [0.24, 0.16, 0], HIP),
      key(1.4, [-9, 0, 0.6], [0, -2], 88, [11, 10, 15, 0], [0.24, 0.17, 0], HIP),
      key(2, [-10, -4, 0.57], [0, 0], 88, [10, 8, 12, 0], [0.21, 0.15, 0], HIP),
      key(2.6, [-16, -18, 0.48], [-2, 4], 88, [-8, -8, 6, 0], [0.07, 0.08, 0], HIP),
      key(3, ...REST),
    ],
    steps: goes(0.5),
  },
  /** the point first, along the floor to where his dash ends */
  tsui_there: {
    free: 'open',
    keys: [
      key(0, ...REST),
      key(0.2, [-84, -12, 0.42], [-24, 8], 96, [-30, -34, 10, 0], [-0.04, 0.13, -0.02], SHOWS),
      key(0.45, [-108, -14, 0.38], [-6, 5], 92, [-42, -46, 12, 0], [-0.1, 0.2, -0.02], [0.08, 0.06, 0.5]),
      key(0.8, [-109, -14, 0.38], [-6, 5], 92, [-43, -47, 12, 0], [-0.11, 0.21, -0.02], [0.08, 0.06, 0.5]),
      key(0.91, [-62, -4, 0.48], [-2, 3], 90, [-6, -8, 21, 0], [0.16, 0.25, 0], [0.24, 0, 0.24]),
      key(1, [-14, 8, 0.66], [0, 1], 90, [24, 30, 28, 0], [0.38, 0.28, 0.02], [0.34, -0.04, 0.08]),
      key(1.4, [-9, 10, 0.69], [1, 0], 90, [28, 38, 33, 0], [0.42, 0.31, 0.02], [0.4, -0.06, -0.08]),
      key(2, [-10, 9, 0.67], [1, 0], 90, [27, 36, 31, 0], [0.38, 0.29, 0.02], [0.42, -0.06, -0.12]),
      key(2.6, [-18, -12, 0.52], [-2, 4], 88, [4, 4, 14, 0], [0.09, 0.15, 0], [0.32, -0.24, -0.02]),
      key(3, ...REST),
    ],
    steps: goes(0.72, -0.11),
  },

  // ---- furniture
  /** oak: down with the knees, the back straight, and up again with a push */
  tsui_lifts: loop([lifts(0, -42, 0.52, [0, 0, 16, 0], [-0.1, 0.4, 0], [0.24, -0.34, 0.4]), lifts(1.5, -44, 0.52, [0, 0, 18, 0], [-0.1, 0.44, 0], [0.24, -0.36, 0.4]), lifts(3, -42, 0.52, [0, 0, 16, 0], [-0.1, 0.4, 0], [0.24, -0.34, 0.4])], 1.5, { empty: true, free: 'open' }),
  /** balsa: she only stoops for it, on straight legs */
  tsui_takes: loop([lifts(0, -62, 0.54, [0, 0, 62, 0], [-0.16, 0.05, 0], [0.24, -0.2, 0.46]), lifts(1.5, -64, 0.54, [0, 0, 65, 0], [-0.16, 0.06, 0], [0.24, -0.22, 0.46]), lifts(3, -62, 0.54, [0, 0, 62, 0], [-0.16, 0.05, 0], [0.24, -0.2, 0.46])], 1.5, { empty: true, free: 'open' }),
  /** the weight of it hangs at her right side, low, her knees bent under it, until all of her heaves it round */
  tsui_oak: {
    free: 'open',
    keys: [
      lifts(0, -40, 0.46, [-10, -14, 14, 0], [-0.08, 0.32, 0], [0.02, -0.32, 0.36], -46),
      lifts(0.2, -40, 0.46, [-20, -24, 8, 0], [-0.12, 0.3, -0.02], [-0.02, -0.28, 0.34], -66),
      lifts(0.45, -38, 0.48, [-30, -34, 4, 0], [-0.18, 0.33, -0.03], [-0.04, -0.24, 0.32], -84),
      lifts(0.8, -38, 0.48, [-31, -35, 4, 0], [-0.19, 0.34, -0.03], [-0.04, -0.24, 0.32], -86),
      lifts(0.91, -14, 0.54, [-8, -12, 14, 0], [0.06, 0.24, 0], [0.12, -0.04, 0.46], -46),
      lifts(1, 14, 0.62, [10, 10, 24, 0], [0.26, 0.18, 0], [0.2, 0.12, 0.54], -14),
      lifts(1.4, 6, 0.6, [22, 24, 32, 0], [0.32, 0.24, 0], [0.26, 0, 0.5], 2),
      lifts(2, -10, 0.54, [18, 20, 30, 0], [0.28, 0.24, 0], [0.26, -0.16, 0.38], -4),
      key(2.6, [-20, -26, 0.48], [-6, 4], 88, [-4, -4, 14, 0], [0.1, 0.13, 0], [0.26, -0.34, 0.08]),
      key(3, ...REST),
    ],
    steps: goes(0.5),
  },
  /** up over her head at once, with straight legs, on her toes */
  tsui_balsa: {
    free: 'open',
    keys: [
      lifts(0, -40, 0.5, [0, 0, 34, 0], [-0.1, 0.04, 0], [0.24, -0.16, 0.44]),
      lifts(0.2, 40, 0.52, [-4, -4, 2, 0], [-0.04, 0.02, 0], [0.24, 0.3, 0.32]),
      lifts(0.45, 74, 0.58, [-6, -8, -10, 0], [-0.08, -0.01, 0], [0.24, 0.5, 0.08]),
      lifts(0.8, 75, 0.58, [-6, -8, -11, 0], [-0.09, -0.01, 0], [0.24, 0.5, 0.07]),
      lifts(0.91, 52, 0.6, [0, 0, 8, 0], [0.06, 0.06, 0], [0.22, 0.38, 0.34]),
      lifts(1, 28, 0.62, [6, 6, 22, 0], [0.22, 0.12, 0], [0.2, 0.18, 0.54], -18),
      lifts(1.4, 4, 0.6, [8, 8, 28, 0], [0.24, 0.15, 0], [0.22, 0, 0.54], -18),
      lifts(2, -12, 0.55, [6, 6, 22, 0], [0.2, 0.12, 0], [0.24, -0.16, 0.42], -18),
      key(2.6, [-20, -26, 0.48], [-6, 4], 88, [-4, -4, 9, 0], [0.08, 0.08, 0], [0.26, -0.32, 0.1]),
      key(3, ...REST),
    ],
    steps: goes(0.4),
  },

  // ---- his own
  tsui_as_him: loop([{ ...HIS, t: 0 }, { ...HIS, t: 1.5, trunk: [-6, -10, 7, 0], hips: [0, 0.06, 0] }, { ...HIS, t: 3 }], 3, { free: 'sword' }),
  tsui_as_cut: given(BLOWS.cut, 2), tsui_as_back: given(BLOWS.back, 2, -0.2), tsui_as_thrust: given(BLOWS.thrust, 2), tsui_as_heavy: given(BLOWS.cleave, 2), tsui_as_counter: given(BLOWS.counter, 2, 0.65),

  // ---- how she stands
  /** both hands up at her ear and then at the brim: the pencil goes, and later the hat comes on */
  tsui_hat: loop([lifts(0, 50, 0.4, [0, 0, 2, 0], [0, 0.04, 0], [0.16, 0.24, 0.16], -30), lifts(1.5, 54, 0.4, [0, 0, 4, 0], [0, 0.05, 0], [0.16, 0.27, 0.15], -28), lifts(3, 50, 0.4, [0, 0, 2, 0], [0, 0.04, 0], [0.16, 0.24, 0.16], -30)], 1.2, { empty: true, free: 'open' }),
  /** she had not seen that: the sword hangs, and she looks at where it came from */
  tsui_open: still(1.5, [-46, -58, 0.5], [-18, -52], 84, [4, 8, 16, 0], [-0.05, 0.13, 0], [0.26, -0.16, 0.3]),
  /** the sword over her shoulder, a hand on her hip */
  tsui_done: still(4.5, [-34, -2, 0.36], [-150, 62], 90, [-8, -8, 1, 2], [0, 0.03, 0.02], HIP),
} satisfies Readonly<Record<string, Blow>>;

// Luk, head of the stair porters, and his pole (rules: foes/bosses/luk.ts). Thirty years under it: it lies across his neck, on one
// shoulder, or in both fists, and he goes with it, not it with him. The pole is the line of his right hand's grip, always: whoever
// draws it lays its middle MIDDLE[clip] along from there. The heavy can is at the end the grip points to.
// His knees are not in here: he dips by `look.k` (state.ts, `dips`), whatever he is doing, because that is all there is to read.
import type { Blow, BlowKey } from '../../hero/anim/blows';

type P3 = readonly [number, number, number];
interface At { t: number; /** the right hand on the pole and which way the pole runs, in the chest's own space (left, up, forward) */ hand: P3; to: P3; /** the hips and the chest turned to his left, bent forward, over to the left (degrees) */ trunk: readonly [number, number, number, number]; /** forward, down, left (m) */ hips: P3; /** the left hand, when it is not on the pole */ off?: P3 }
const DEG = 180 / Math.PI;
/** the chest's own space, turned and bent, as the format's azimuth and elevation */
function sees([x, y, z]: P3, yaw: number, bend: number): P3 {
  const b = bend / DEG, a = yaw / DEG, y1 = y * Math.cos(b) - z * Math.sin(b), z1 = y * Math.sin(b) + z * Math.cos(b);
  return [x * Math.cos(a) + z1 * Math.sin(a), y1, -x * Math.sin(a) + z1 * Math.cos(a)];
}
const polar = ([x, y, z]: P3): P3 => { const r = Math.hypot(x, y, z) || 1e-6; return [Math.atan2(x, z) * DEG, Math.asin(y / r) * DEG, r]; };
function keys(all: readonly At[]): BlowKey[] {
  let last = [0, 0];
  return all.map(({ t, hand, to, trunk, hips, off }, i) => {
    const yaw = trunk[0] + trunk[1], h = sees(hand, yaw, trunk[2]), a = polar([h[0], h[1] - 0.14, h[2]]), d = polar(sees(to, yaw, trunk[2]));
    // (the short way round from key to key)
    const near = (v: number, k: number): number => (i ? v + 360 * Math.round((last[k] - v) / 360) : v), az = near(a[0], 0), baz = near(d[0], 1); last = [az, baz];
    return { t, hand: [az, a[1], a[2]], blade: [baz, d[1]], roll: 90, trunk, hips, off: off ?? [0, 0, 0.3] };
  });
}

// ---- across his neck, a can at each end
const ACROSS: Pick<At, 'hand' | 'to'> = { hand: [-0.35, 0.2, -0.07], to: [1, 0, 0] };
const yoke = (t: number, trunk: At['trunk'], hips: P3 = [0, 0.05, 0], tilt = 0): At => ({ t, hand: [ACROSS.hand[0], ACROSS.hand[1] - tilt * 0.35, ACROSS.hand[2]], to: [1, tilt, 0], trunk, hips });
// ---- on one shoulder, `m` 1 his left: the can before him, low, his hands on the short end
const over = (m: 1 | -1, t: number, trunk: At['trunk'], hips: P3 = [0, 0.05, 0], lift = 0): At => ({ t, hand: [m * 0.13, 0.12 + lift, 0.32], to: [m * -0.04, Math.tan((trunk[2] - 3) / DEG) + lift * 2, 1], trunk, hips });
// ---- in both fists before him, one end at your face
const held = (t: number, trunk: At['trunk'], hips: P3 = [0, 0.08, 0], up = 0): At => ({ t, hand: [-0.16, -0.12 + up, 0.24], to: [0.42, 0.42 - up, 0.8], trunk, hips });

const hammer = (m: 1 | -1): Blow => ({
  both: m > 0 ? -0.17 : 0.24,
  keys: keys([
    over(m, 0, [m * -6, m * -4, 14, 0]),
    { t: 0.22, hand: [m * 0.12, 0.2, 0.32], to: [m * -0.05, 0.25, 1], trunk: [m * 6, m * 8, 8, 0], hips: [-0.04, 0.05, 0] },
    { t: 0.45, hand: [m * 0.1, 0.42, 0.22], to: [m * 0.1, 1, 0.12], trunk: [m * 12, m * 16, -4, m * -2], hips: [-0.1, 0.05, m * 0.02] },
    { t: 0.8, hand: [m * 0.1, 0.5, 0.14], to: [m * 0.14, 1, -0.45], trunk: [m * 14, m * 18, -10, m * -3], hips: [-0.13, 0.04, m * 0.02] },
    { t: 0.91, hand: [m * 0.05, 0.36, 0.34], to: [m * 0.05, 0.7, 0.8], trunk: [m * 2, m * 2, 12, 0], hips: [0.08, 0.08, 0] },
    { t: 1, hand: [0, 0.02, 0.44], to: [m * -0.03, 0.66, 1], trunk: [m * -8, m * -10, 34, m * 1], hips: [0.2, 0.18, 0] },
    { t: 1.4, hand: [0, -0.1, 0.42], to: [m * -0.05, 0.84, 1], trunk: [m * -10, m * -12, 46, m * 1], hips: [0.2, 0.25, 0] },
    { t: 2.4, hand: [0, -0.1, 0.42], to: [m * -0.05, 0.84, 1], trunk: [m * -9, m * -11, 46, m * 1], hips: [0.18, 0.25, 0] },
    { t: 3, hand: [m * 0.03, -0.06, 0.4], to: [m * -0.05, 0.74, 1], trunk: [m * -8, m * -8, 40, 0], hips: [0.14, 0.22, 0] },
  ]),
  steps: [{ foot: 'R', from: 0.6, to: 0.95, at: [-0.2, 0.46, -0.1], lift: 0.07 }, { foot: 'R', from: 2.6, to: 2.97, at: 'home', lift: 0.05 }],
});
/** the light end, low: it goes out to that side and comes round behind your knee */
const hook = (m: 1 | -1): Blow => ({
  both: m > 0 ? -0.18 : 0.2,
  keys: keys([
    over(m, 0, [m * -6, m * -4, 14, 0]),
    { t: 0.22, hand: [m * 0.08, 0, 0.32], to: [m * -0.35, 0.1, 1], trunk: [m * 4, m * 6, 16, 0], hips: [-0.02, 0.09, 0] },
    { t: 0.45, hand: [m * 0.04, -0.2, 0.3], to: [m * -0.95, 0.08, 0.25], trunk: [m * 16, m * 20, 22, m * 2], hips: [-0.06, 0.15, m * 0.03] },
    { t: 0.8, hand: [m * 0.06, -0.24, 0.28], to: [m * -0.9, 0.1, 0], trunk: [m * 22, m * 26, 26, m * 3], hips: [-0.08, 0.18, m * 0.04] },
    { t: 1, hand: [0, -0.28, 0.34], to: [m * -0.15, -0.36, -0.95], trunk: [m * -4, m * -6, 32, 0], hips: [0.12, 0.24, 0] },
    { t: 1.4, hand: [m * -0.06, -0.26, 0.32], to: [m * 0.6, -0.26, -0.75], trunk: [m * -20, m * -24, 30, m * -2], hips: [0.14, 0.24, 0] },
    { t: 2.1, hand: [m * -0.04, -0.2, 0.3], to: [m * 0.4, -0.2, -0.85], trunk: [m * -18, m * -20, 26, m * -1], hips: [0.1, 0.2, 0] },
    { t: 3, hand: [m * 0.08, 0, 0.32], to: [m * -0.35, 0.1, 1], trunk: [m * -4, m * -2, 18, 0], hips: [0, 0.1, 0] },
  ]),
  steps: [{ foot: 'R', from: 0.58, to: 0.95, at: [-0.2, 0.42, -0.1], lift: 0.06 }, { foot: 'R', from: 2.4, to: 2.85, at: 'home', lift: 0.05 }],
});

/** round on the spot: his feet go after him one by one, short and quick */
const ROUND: Blow['steps'] = [{ foot: 'R', from: 0.8, to: 1.02, at: [-0.2, 0.06, -0.1], lift: 0.05 }, { foot: 'L', from: 1.02, to: 1.3, at: [0.2, -0.02, 0.2], lift: 0.05 }, { foot: 'R', from: 1.3, to: 1.62, at: [-0.2, 0.06, -0.1], lift: 0.05 }, { foot: 'L', from: 1.62, to: 1.95, at: [0.2, 0, 0.2], lift: 0.05 }, { foot: 'R', from: 1.95, to: 2.3, at: [-0.2, 0.06, -0.1], lift: 0.05 }, { foot: 'L', from: 2.3, to: 2.65, at: 'home', lift: 0.04 }, { foot: 'R', from: 2.65, to: 2.98, at: 'home', lift: 0.04 }];

export const LUK_CLIPS = {
  /** he walks in time with it: the cans pull one shoulder down and then the other */
  luk_cans: { both: 0.66, keys: keys([yoke(0, [0, 0, 13, 0]), yoke(0.75, [4, 4, 15, 2], [0, 0.065, 0.02], 0.03), yoke(1.5, [0, 0, 12, 0], [0, 0.045, 0]), yoke(2.25, [-4, -4, 15, -2], [0, 0.065, -0.02], -0.03), yoke(3, [0, 0, 13, 0])]), steps: [], loop: 3.2 },
  /** both cans out, once round: he winds himself up against them, and then goes after them */
  luk_round: {
    both: 0.66,
    keys: keys([yoke(0, [0, 0, 13, 0]), yoke(0.2, [-6, -6, 14, 0]), yoke(0.42, [-14, -16, 18, -2], [-0.03, 0.07, -0.02], -0.04), yoke(0.62, [-14, -16, 10, -1], [-0.03, 0.04, -0.02]), yoke(0.8, [-22, -26, 16, -3], [-0.05, 0.08, -0.03], -0.07),
      yoke(1, [14, 12, 16, 3], [0.06, 0.1, 0.02], 0.08), yoke(1.5, [24, 24, 9, 4], [0.03, 0.08, 0.03], 0.1), yoke(2.2, [16, 14, 14, 2], [0.02, 0.09, 0.02], 0.04), yoke(3, [0, 0, 22, 0], [0, 0.1, 0])]),
    steps: ROUND,
  },
  /** out of breath under it */
  luk_cans_spent: { both: 0.66, keys: keys([yoke(0, [0, 0, 34, 1], [-0.03, 0.15, 0.01], 0.05), yoke(0.8, [2, 2, 29, 0], [-0.02, 0.12, 0], 0.03), yoke(1.5, [-1, -1, 35, -1], [-0.03, 0.15, -0.01], -0.04), yoke(2.3, [0, 0, 29, 0], [-0.02, 0.12, 0], -0.02), yoke(3, [0, 0, 34, 1], [-0.03, 0.15, 0.01], 0.05)]), steps: [], loop: 2.2 },
  luk_can_l: { both: -0.17, keys: keys([over(1, 0, [-6, -4, 13, 2]), over(1, 1.5, [-8, -6, 15, 3], [0, 0.065, 0.01], -0.015), over(1, 3, [-6, -4, 13, 2])]), steps: [], loop: 2.8 },
  luk_can_r: { both: 0.24, keys: keys([over(-1, 0, [6, 4, 13, -2]), over(-1, 1.5, [8, 6, 15, -3], [0, 0.065, -0.01], -0.015), over(-1, 3, [6, 4, 13, -2])]), steps: [], loop: 2.8 },
  luk_can_spent_l: { both: -0.17, keys: keys([over(1, 0, [-6, -6, 36, 3], [-0.03, 0.16, 0]), over(1, 1.5, [-4, -4, 30, 2], [-0.02, 0.13, 0]), over(1, 3, [-6, -6, 36, 3], [-0.03, 0.16, 0])]), steps: [], loop: 1.5 },
  luk_can_spent_r: { both: 0.24, keys: keys([over(-1, 0, [6, 6, 36, -3], [-0.03, 0.16, 0]), over(-1, 1.5, [4, 4, 30, -2], [-0.02, 0.13, 0]), over(-1, 3, [6, 6, 36, -3], [-0.03, 0.16, 0])]), steps: [], loop: 1.5 },
  luk_hammer_l: hammer(1), luk_hammer_r: hammer(-1), luk_hook_l: hook(1), luk_hook_r: hook(-1),
  /** over his bent head from the right shoulder to the left, and back again (played backwards) */
  luk_shift: {
    both: 0.24,
    keys: keys([over(-1, 0, [6, 4, 14, -2]), { t: 0.8, hand: [-0.1, 0.3, 0.3], to: [0.1, 0, 1], trunk: [4, 4, 16, -2], hips: [0, 0.1, -0.01] }, { t: 1.5, hand: [0, 0.4, 0.28], to: [0, 0.05, 1], trunk: [0, 0, 20, 0], hips: [0, 0.13, 0] }, { t: 2.2, hand: [0.1, 0.3, 0.3], to: [-0.1, 0, 1], trunk: [-4, -4, 16, 2], hips: [0, 0.1, 0.01] }, over(1, 3, [-6, -4, 14, 2])]),
    steps: [],
  },
  /** nothing hangs on it any more: he is up straight, and quick */
  luk_bare: { both: 0.5, keys: keys([held(0, [-14, -10, 6, 0]), held(1.5, [-16, -12, 8, 1], [0, 0.1, 0.01], -0.02), held(3, [-14, -10, 6, 0])]), steps: [], loop: 1.9 },
  luk_bare_spent: { both: 0.3, keys: keys([{ t: 0, hand: [-0.06, 0.02, 0.36], to: [0, 1, -0.5], trunk: [-4, -4, 34, 0], hips: [-0.04, 0.15, 0] }, { t: 1.5, hand: [-0.06, 0.02, 0.36], to: [0, 1, -0.46], trunk: [-4, -4, 28, 0], hips: [-0.03, 0.12, 0] }, { t: 3, hand: [-0.06, 0.02, 0.36], to: [0, 1, -0.5], trunk: [-4, -4, 34, 0], hips: [-0.04, 0.15, 0] }]), steps: [], loop: 1.3 },
  luk_cut: {
    both: 0.5,
    keys: keys([held(0, [-14, -10, 6, 0]),
      { t: 0.22, hand: [-0.26, -0.02, 0.18], to: [0.1, 0.5, 0.85], trunk: [-20, -18, 6, 0], hips: [-0.04, 0.1, 0] },
      { t: 0.45, hand: [-0.32, 0.02, 0.06], to: [-0.3, 0.45, -0.1], trunk: [-32, -32, 4, -2], hips: [-0.1, 0.12, -0.03] },
      { t: 0.8, hand: [-0.33, 0.04, 0.02], to: [-0.3, 0.4, -0.3], trunk: [-36, -36, 2, -3], hips: [-0.13, 0.12, -0.03] },
      { t: 0.91, hand: [-0.2, 0, 0.3], to: [-0.5, 0.15, 0.8], trunk: [-6, -10, 14, 0], hips: [0.08, 0.14, 0] },
      { t: 1, hand: [-0.06, -0.04, 0.36], to: [0, 0, 1], trunk: [14, 12, 20, 1], hips: [0.24, 0.17, 0.02] },
      { t: 1.4, hand: [0, -0.08, 0.34], to: [0.6, -0.05, 0.7], trunk: [30, 32, 22, 3], hips: [0.28, 0.2, 0.03] },
      { t: 2, hand: [-0.02, -0.1, 0.32], to: [0.6, 0.05, 0.7], trunk: [28, 30, 20, 2], hips: [0.24, 0.19, 0.03] },
      held(3, [-14, -10, 6, 0])]),
    steps: [{ foot: 'R', from: 0.56, to: 0.94, at: [-0.2, 0.46, -0.1], lift: 0.07 }, { foot: 'L', from: 0.62, to: 1, at: [0.2, -0.26, 0.5], near: 0.36, drag: true }, { foot: 'R', from: 2.3, to: 2.65, at: 'home', lift: 0.05 }, { foot: 'L', from: 2.62, to: 2.95, at: 'home', lift: 0.04 }],
  },
  /** you are at his chest: up it goes over his head, down across his neck, and round with both its ends */
  luk_yoke: {
    both: 0.66,
    keys: keys([
      { t: 0, hand: [-0.3, -0.12, 0.24], to: [1, 0.1, 0.1], trunk: [-6, -6, 6, 0], hips: [0, 0.08, 0] }, { t: 0.22, hand: [-0.34, 0.22, 0.26], to: [1, 0, 0], trunk: [-6, -6, 0, 0], hips: [-0.02, 0.05, 0] }, { t: 0.42, hand: [-0.35, 0.38, 0.06], to: [1, 0, 0], trunk: [-10, -12, 2, 0], hips: [-0.02, 0.05, 0] },
      yoke(0.62, [-14, -16, 10, 0], [-0.02, 0.06, 0]), yoke(0.8, [-22, -26, 16, -2], [-0.03, 0.1, -0.02]), yoke(1, [16, 14, 18, 2], [0.05, 0.12, 0.02]), yoke(1.5, [24, 24, 12, 3], [0.03, 0.1, 0.02]), yoke(2.2, [14, 12, 20, 0], [0, 0.12, 0]), yoke(3, [0, 0, 28, 0], [-0.02, 0.14, 0])]),
    steps: ROUND,
  },
  /** after the Yoke it still lies there, and so nearly does he */
  luk_yoke_spent: { both: 0.66, keys: keys([yoke(0, [0, 0, 38, 2], [-0.04, 0.18, 0.02]), yoke(1.5, [2, 2, 31, -1], [-0.02, 0.14, -0.01]), yoke(3, [0, 0, 38, 2], [-0.04, 0.18, 0.02])]), steps: [], loop: 1.6 },
} as const satisfies Record<string, Blow>;

/** how far the middle of the pole is along his grip from the right hand (m, on a man of 1.75 m) */
export const MIDDLE = { across: 0.35, shoulder: -0.15, held: 0.3 } as const;
/** how far he has turned round on the spot by then (radians, to his left): against it first, and then all the way */
export function turned(clip: string, u: number): number {
  if (clip !== 'luk_round' && clip !== 'luk_yoke') return 0;
  const s = (a: number, b: number): number => { const k = Math.min(1, Math.max(0, (u - a) / (b - a))); return k * k * (3 - 2 * k); }, back = 0.55;
  // (the ends are over the man at the blow, a third of the way round; the rest runs out)
  return u < 0.8 ? -back * s(0.45, 0.8) : u < 1 ? -back + (back + 0.9) * ((u - 0.8) / 0.2) ** 1.5 : 0.9 + (2 * Math.PI - 0.9) * (1 - (1 - Math.min(1, (u - 1) / 1.75)) ** 2.2);
}

/** what of his mind a body goes by */
export interface LukSeen { stance: string; side: number; part: number; /** his last blow */ after: string }
/** how he stands */
export function lukStands({ stance, side, part, after }: LukSeen): keyof typeof LUK_CLIPS {
  const s = side > 0 ? 'l' : 'r', spent = stance === 'spent';
  if (part === 1) return spent ? 'luk_cans_spent' : 'luk_cans';
  if (part === 2) return spent ? `luk_can_spent_${s}` : `luk_can_${s}`;
  return spent ? (after === 'yoke' ? 'luk_yoke_spent' : 'luk_bare_spent') : 'luk_bare';
}
/** which clip a blow of his is */
export function lukBlow(id: string, side: number): keyof typeof LUK_CLIPS | null {
  const s = side > 0 ? 'l' : 'r';
  return id === 'cans' ? 'luk_round' : id === 'hammer' ? `luk_hammer_${s}` : id === 'hook' ? `luk_hook_${s}` : id === 'bare' ? 'luk_cut' : id === 'yoke' ? 'luk_yoke' : null;
}

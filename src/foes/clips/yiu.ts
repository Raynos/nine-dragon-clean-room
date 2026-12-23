// Mrs Yiu (rules: foes/bosses/yiu.ts). Sixty-one, forty-two years at one lever, and she moves as her lift does: at one speed from beginning to end, never faster, and
// all of her at once. Her left hand says what the floor will do: over and away from her, and everybody is light; in against her hip, and everybody is heavy.
// The lever itself, the chains and the hook in her right hand are not in here (they belong to her fight).
import type { Blow } from '../../hero/anim/blows';
import { facing, inChest, type At, type P3 } from './key';

/** hands as she faces (left, up, ahead), and which way the hook's iron end lies */
const at = (t: number, hand: P3, to: P3, trunk: At['trunk'], hips: P3, off: P3, roll = 90): At => ({ t, hand: facing(hand, trunk), to: facing(to, trunk), roll, trunk, hips, off: facing(off, trunk) });
const UP: P3 = [-0.08, 1, 0.36];
/** at the lever: the hook upright in her right hand like a staff; the left one on the grip */
const light = (t: number, d = 0): At => at(t, [-0.3, -0.13 + d, 0.33], UP, [8, 2, 3, -10], [0, 0.015 - d, 0.085], [0.9, 0.0, 0.13]);
const heavy = (t: number, d = 0): At => at(t, [-0.31, -0.12 + d, 0.32], UP, [-4, -4, 16, 4], [-0.03, 0.2 - d, -0.02], [0.25, 0.02, 0.16]);
/** away from it: the hook level at her hip, both hands on it */
const level = (t: number, d = 0): At => at(t, [-0.27, -0.38 + d, 0.14], [0.62, 0.03, 0.78], [-16, -10, 9, 0], [-0.01, 0.07 - d, 0], [0.12, -0.36, 0.42]);
const spent = (t: number, d = 0): At => at(t, [-0.05, -0.1 + d, 0.44], [0.02, -0.86, 0.5], [4, 2, 32, 3], [-0.05, 0.13 - d, 0.03], [0.02, 0.0 + d, 0.4]);
const loop = (keys: readonly At[], secs: number, steps: Blow['steps'] = []): Blow & { loop: number } => ({ keys: inChest(keys), steps, free: 'fist', loop: secs });

export const YIU_CLIPS = {
  yiu_stands: { both: 0.4, ...loop([level(0), level(1.5, -0.012), level(3)], 3.4) },
  yiu_lever: loop([light(0), light(1.5, -0.01), light(3)], 3, [{ foot: 'L', from: 0, to: 0.02, at: [0.2, 0.02, 0.3], lift: 0 }, { foot: 'R', from: 0, to: 0.02, at: [-0.12, -0.04, -0.4], lift: 0 }]),
  yiu_heavy: loop([heavy(0), heavy(1.5, -0.014), heavy(3)], 3, [{ foot: 'L', from: 0, to: 0.02, at: [0.2, 0.08, 0.4], lift: 0 }, { foot: 'R', from: 0, to: 0.02, at: [-0.18, -0.12, -0.5], lift: 0 }]),
  /** her hand off the lever, the hook out wide to her right, and then all of her comes round like the lift: one speed, and at the end the floor is heavy and she goes down into it */
  yiu_hook: {
    free: 'open',
    keys: inChest([
      at(0, [-0.3, -0.16, 0.31], [-0.2, 0.9, 0.4], [2, 0, 6, 0], [0, 0.05, 0.02], [0.4, -0.2, 0.2], 60),
      at(0.18, [-0.44, -0.2, 0.18], [-0.7, 0.62, 0.3], [-16, -12, 6, -2], [-0.03, 0.09, -0.02], [0.3, -0.16, 0.34], 30),
      at(0.42, [-0.56, -0.12, -0.08], [-0.86, 0.2, -0.46], [-36, -32, 7, -3], [-0.07, 0.13, -0.05], [0.22, -0.12, 0.4], 8),
      // (from here to the hit every fifth of a second brings her round by as much; the last fifth of the clip is no quicker than what went before)
      at(0.55, [-0.6, -0.1, 0.02], [-0.97, 0.12, -0.18], [-24, -28, 9, -2], [-0.04, 0.13, -0.04], [0.25, -0.13, 0.36], 4),
      at(0.68, [-0.58, -0.09, 0.2], [-0.94, 0.06, 0.34], [-11, -20, 12, -1], [0.02, 0.13, -0.02], [0.29, -0.14, 0.31], 0),
      at(0.8, [-0.49, -0.09, 0.37], [-0.72, 0.02, 0.7], [1, -11, 14, 0], [0.08, 0.14, 0], [0.33, -0.16, 0.25], 0),
      at(0.9, [-0.36, -0.1, 0.49], [-0.42, 0, 0.9], [10, -3, 17, 0], [0.13, 0.16, 0.01], [0.36, -0.18, 0.18], 0),
      at(1, [-0.2, -0.12, 0.54], [-0.06, -0.03, 1], [18, 5, 20, 0], [0.17, 0.2, 0.02], [0.38, -0.2, 0.1], 0),
      at(1.4, [-0.02, -0.18, 0.46], [0.34, -0.06, 0.94], [26, 14, 26, 1], [0.16, 0.31, 0.03], [0.38, -0.24, 0.02], 0),
      at(2, [0.03, -0.22, 0.36], [0.5, -0.06, 0.86], [27, 16, 28, 1], [0.12, 0.33, 0.03], [0.36, -0.26, 0.02], 0),
      at(2.5, [-0.08, -0.3, 0.32], [0.55, 0, 0.83], [8, 4, 24, 0], [0.05, 0.22, 0.02], [0.2, -0.3, 0.26], 45), level(3),
    ]),
    steps: [{ foot: 'R', from: 0.06, to: 0.42, at: [-0.2, -0.24, -0.8], lift: 0.04 }, { foot: 'L', from: 0.46, to: 0.88, at: [0.15, 0.36, 0.1], lift: 0.05 }, { foot: 'R', from: 0.6, to: 1, at: [-0.18, -0.28, -0.8], near: 0.4, drag: true }, { foot: 'L', from: 2.3, to: 2.62, at: 'home', lift: 0.04 }, { foot: 'R', from: 2.6, to: 2.95, at: 'home', lift: 0.04 }],
  },
  /** she pushes it over and takes her hand away: nothing holds anybody, her arms come up by themselves and her soles leave the boards; then the grip again, and the brake goes through her knees */
  yiu_brake: {
    free: 'open',
    keys: inChest([
      light(0), at(0.11, [-0.3, -0.12, 0.34], UP, [14, 6, 6, -14], [0.02, 0.05, 0.12], [0.94, -0.03, 0.17]),
      at(0.2, [-0.36, -0.08, 0.34], [-0.18, 0.95, 0.34], [2, 0, 0, -3], [0, -0.01, 0.03], [0.56, 0.02, 0.24]),
      at(0.4, [-0.5, 0.05, 0.3], [-0.34, 0.9, 0.3], [-3, -2, -5, 1], [-0.01, -0.05, 0], [0.56, 0.12, 0.2]),
      at(0.6, [-0.52, 0.08, 0.28], [-0.38, 0.9, 0.26], [-1, 1, -6, 0], [0.005, -0.055, 0], [0.57, 0.15, 0.17]),
      at(0.71, [-0.42, -0.02, 0.32], [-0.22, 0.95, 0.32], [4, 4, 2, -4], [0, -0.02, 0.03], [0.8, 0.06, 0.15]),
      at(0.76, [-0.36, -0.1, 0.33], UP, [4, 2, 9, -8], [-0.01, 0.09, 0.06], [0.84, 0.08, 0.14]), at(0.8, [-0.33, -0.13, 0.32], UP, [0, 0, 14, -4], [-0.02, 0.16, 0.03], [0.66, 0.16, 0.15]),
      at(0.92, [-0.32, -0.12, 0.32], UP, [-5, -4, 20, 3], [-0.04, 0.29, -0.02], [0.36, 0.19, 0.16]), at(1, [-0.32, -0.11, 0.31], UP, [-6, -5, 24, 4], [-0.05, 0.36, -0.03], [0.29, 0.22, 0.16]),
      at(1.5, [-0.32, -0.1, 0.31], UP, [-6, -5, 25, 4], [-0.05, 0.37, -0.03], [0.29, 0.23, 0.16]), heavy(2), heavy(3),
    ]),
    steps: [{ foot: 'L', from: 0.17, to: 0.77, at: [0.2, 0.08, 0.4], lift: 0.06, near: -1 }, { foot: 'R', from: 0.2, to: 0.75, at: [-0.18, -0.12, -0.5], lift: 0.075, near: -1 }],
  },
  /** spent: the iron end on the boards and both hands on top of it */
  yiu_open: loop([spent(0), spent(1.5, -0.03), spent(3)], 1.9),
} satisfies Readonly<Record<string, Blow & { loop?: number }>>;

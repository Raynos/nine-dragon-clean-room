// Brother Shek and his strap (rules: one/m8/shek.ts). Thirty years of letting coffins down: he works from the hips, with straight arms, and he is never in a hurry.
// The strap runs through both his hands; whoever draws it (one/m8/strap.ts) begins at the left one and goes on from the right.
// High and low must be told apart from five metres off, on a phone: for the blade his arm goes up behind his head, for the ankles he sinks and it goes out low.
import type { Blow } from '../../hero/anim/blows';
import { inChest as keys, type At, type P3 } from './key';

const SIDE: P3 = [1, 0, 0];
const rest = (t: number, bend = 9, hips: P3 = [0, 0.07, 0]): At => ({ t, hand: [-0.17, -0.2, 0.36], to: SIDE, trunk: [-8, -6, bend, 0], hips });
const steps = (far: number): Blow['steps'] => [{ foot: 'R', from: 0.14, to: 0.46, at: [-0.22, -0.3, -0.5], lift: 0.05 }, { foot: 'L', from: 0.78, to: 1, at: [0.17, far, 0.1], lift: 0.05 }, { foot: 'L', from: 2.2, to: 2.55, at: 'home', lift: 0.05 }, { foot: 'R', from: 2.55, to: 2.9, at: 'home', lift: 0.05 }];

export const SHEK_CLIPS = {
  /** between two throws: the strap before him in both hands, and he runs it through them */
  shek_rest: { both: 0.34, keys: keys([rest(0), { ...rest(1.5, 11, [0, 0.085, 0.012]), hand: [-0.2, -0.22, 0.35] }, rest(3)]), steps: [], loop: 3.2 },
  /** for the blade */
  shek_high: {
    empty: true, free: 'fist',
    keys: keys([
      { ...rest(0), off: [0.16, -0.2, 0.34] },
      { t: 0.2, hand: [-0.36, -0.02, 0.2], to: [-0.3, 0.6, 0.4], trunk: [-14, -14, 6, 0], hips: [-0.05, 0.08, -0.02], off: [0.14, -0.12, 0.38] },
      { t: 0.42, hand: [-0.345, 0.47, -0.05], to: [-0.12, 0.7, -0.7], trunk: [-28, -28, -6, -4], hips: [-0.14, 0.105, -0.045], off: [0.09, 0.04, 0.45] },
      { t: 0.8, hand: [-0.34, 0.5, -0.1], to: [-0.1, 0.6, -0.8], trunk: [-30, -30, -7, -4], hips: [-0.15, 0.11, -0.05], off: [0.08, 0.06, 0.46] },
      { t: 0.91, hand: [-0.26, 0.42, 0.34], to: [0, 0.4, 1], trunk: [-2, -4, 8, 0], hips: [0.06, 0.12, 0], off: [0.16, -0.08, 0.32] },
      { t: 1, hand: [-0.1, 0.2, 0.6], to: [0, 0, 1], trunk: [18, 16, 16, 1], hips: [0.2, 0.17, 0.01], off: [0.24, -0.2, 0.12] },
      { t: 1.5, hand: [-0.1, 0.12, 0.58], to: [0, 0, 1], trunk: [18, 16, 14, 1], hips: [0.16, 0.17, 0.01], off: [0.22, -0.18, 0.16] },
      { t: 2.2, hand: [-0.16, -0.05, 0.46], to: [0.3, 0, 1], trunk: [6, 5, 12, 0], hips: [0.08, 0.12, 0], off: [0.18, -0.16, 0.28] },
      { ...rest(3), off: [0.16, -0.2, 0.34] },
    ]),
    steps: steps(0.4),
  },
  /** for the ankles */
  shek_low: {
    empty: true, free: 'fist',
    keys: keys([
      { ...rest(0), off: [0.16, -0.2, 0.34] },
      { t: 0.2, hand: [-0.4, -0.26, 0.14], to: [-0.8, -0.3, 0.3], trunk: [-14, -14, 20, 0], hips: [-0.03, 0.16, -0.02], off: [0.14, -0.2, 0.36] },
      { t: 0.42, hand: [-0.49, -0.27, -0.1], to: [-0.85, -0.3, -0.5], trunk: [-28, -30, 34, -4], hips: [-0.09, 0.3, -0.055], off: [0.07, -0.2, 0.41] },
      { t: 0.8, hand: [-0.5, -0.26, -0.14], to: [-0.8, -0.3, -0.6], trunk: [-30, -32, 36, -4], hips: [-0.1, 0.32, -0.06], off: [0.06, -0.2, 0.42] },
      { t: 0.91, hand: [-0.36, -0.34, 0.3], to: [-0.4, -0.3, 0.8], trunk: [-4, -6, 38, 0], hips: [0.06, 0.32, 0], off: [0.16, -0.18, 0.3] },
      { t: 1, hand: [-0.04, -0.3, 0.52], to: [0.1, -0.3, 1], trunk: [18, 18, 40, 1], hips: [0.18, 0.33, 0.01], off: [0.26, -0.16, 0.1] },
      { t: 1.5, hand: [-0.04, -0.28, 0.5], to: [0.1, -0.2, 1], trunk: [18, 18, 36, 1], hips: [0.15, 0.3, 0.01], off: [0.24, -0.16, 0.14] },
      { t: 2.2, hand: [-0.14, -0.22, 0.42], to: [0.4, 0, 1], trunk: [6, 5, 20, 0], hips: [0.08, 0.18, 0], off: [0.18, -0.18, 0.28] },
      { ...rest(3), off: [0.16, -0.2, 0.34] },
    ]),
    steps: steps(0.42),
  },
  /** before it all: the yard with a broom, from his right to his left, as every evening */
  shek_sweeps: { both: 0.36, keys: keys([{ t: 0, hand: [-0.14, -0.1, 0.32], to: [-0.3, -0.88, 0.36], trunk: [-16, -12, 14, 0], hips: [0, 0.08, 0] }, { t: 1.2, hand: [-0.1, -0.1, 0.34], to: [0.42, -0.84, 0.36], trunk: [14, 12, 17, 0], hips: [0.02, 0.1, 0] }, { t: 1.7, hand: [-0.1, -0.04, 0.33], to: [0.4, -0.8, 0.46], trunk: [12, 10, 13, 0], hips: [0.02, 0.08, 0] }, { t: 3, hand: [-0.14, -0.1, 0.32], to: [-0.3, -0.88, 0.36], trunk: [-16, -12, 14, 0], hips: [0, 0.08, 0] }]), steps: [], loop: 2.6 },
  /** on the edge of the trough, and it goes together as it should: over, and over again */
  shek_sits: { both: 0.2, keys: keys([{ t: 0, hand: [-0.1, -0.24, 0.3], to: SIDE, trunk: [0, 0, 30, 0], hips: [-0.42, 0.27, 0] }, { t: 1, hand: [-0.02, -0.14, 0.32], to: [0.9, 0.1, -0.2], trunk: [4, 4, 27, 0], hips: [-0.42, 0.27, 0] }, { t: 2, hand: [-0.12, -0.24, 0.29], to: SIDE, trunk: [-3, -3, 31, 0], hips: [-0.42, 0.27, 0] }, { t: 3, hand: [-0.1, -0.24, 0.3], to: SIDE, trunk: [0, 0, 30, 0], hips: [-0.42, 0.27, 0] }]), steps: [], loop: 2.8 },
  /** somebody is too near: both fists on the strap, and all of him behind them */
  shek_shoulder: {
    both: 0.3,
    keys: keys([rest(0), { t: 0.45, hand: [-0.15, 0.1, 0.27], to: SIDE, trunk: [-12, -10, -4, 0], hips: [-0.15, 0.17, 0] }, { t: 0.8, hand: [-0.15, 0.12, 0.25], to: SIDE, trunk: [-14, -12, -6, 0], hips: [-0.18, 0.2, 0] },
      { t: 1, hand: [-0.15, 0.1, 0.46], to: SIDE, trunk: [6, 6, 20, 0], hips: [0.24, 0.16, 0] }, { t: 1.6, hand: [-0.15, 0.07, 0.44], to: SIDE, trunk: [5, 5, 18, 0], hips: [0.2, 0.16, 0] }, rest(3)]),
    steps: [{ foot: 'R', from: 0.7, to: 1, at: [-0.18, 0.4, 0], lift: 0.05 }, { foot: 'R', from: 2.3, to: 2.7, at: 'home', lift: 0.05 }],
  },
  /** his shoulder against a wall that gives: all his weight in it, a foot far behind him */
  shek_pushes: { both: 0.3, keys: keys([{ t: 0, hand: [-0.15, 0.1, 0.4], to: SIDE, trunk: [12, 12, 24, 0], hips: [0.2, 0.18, 0] }, { t: 0.7, hand: [-0.15, 0.08, 0.42], to: SIDE, trunk: [16, 15, 26, 0], hips: [0.25, 0.21, 0] }, { t: 1.4, hand: [-0.15, 0.1, 0.4], to: SIDE, trunk: [12, 12, 24, 0], hips: [0.2, 0.18, 0] }]), steps: [], loop: 0.7 },
  /** at full stretch: he sits back against it */
  shek_taut: { both: 0.26, keys: keys([{ t: 0, hand: [-0.18, -0.06, 0.4], to: [0.75, 0, -0.65], trunk: [-24, -20, -7, 0], hips: [-0.15, 0.24, 0] }, { t: 1.5, hand: [-0.18, -0.05, 0.38], to: [0.75, 0, -0.65], trunk: [-26, -22, -9, -1], hips: [-0.18, 0.26, 0] }, { t: 3, hand: [-0.18, -0.06, 0.4], to: [0.75, 0, -0.65], trunk: [-24, -20, -7, 0], hips: [-0.15, 0.24, 0] }]), steps: [], loop: 0.9 },
  /** he looks at what he has in his hands */
  shek_hands: { both: 0.24, keys: keys([{ t: 0, hand: [-0.12, -0.14, 0.32], to: SIDE, trunk: [0, 0, 26, 0], hips: [-0.03, 0.09, 0] }, { t: 1.5, hand: [-0.12, -0.12, 0.3], to: SIDE, trunk: [0, 0, 29, 0], hips: [-0.03, 0.1, 0] }, { t: 3, hand: [-0.12, -0.14, 0.32], to: SIDE, trunk: [0, 0, 26, 0], hips: [-0.03, 0.09, 0] }]), steps: [], loop: 2.6 },
  /** bent over the trough, and through the water with it, once this way and once that */
  shek_soaks: { both: 0.36, keys: keys([{ t: 0, hand: [-0.3, -0.16, 0.48], to: SIDE, trunk: [-6, -6, 52, 0], hips: [-0.08, 0.2, 0] }, { t: 1.5, hand: [-0.06, -0.18, 0.48], to: SIDE, trunk: [8, 8, 56, 0], hips: [-0.08, 0.22, 0] }, { t: 3, hand: [-0.3, -0.16, 0.48], to: SIDE, trunk: [-6, -6, 52, 0], hips: [-0.08, 0.2, 0] }]), steps: [], loop: 1.3 },
  /** his own strap has him by both hands */
  shek_caught: { both: 0.16, keys: keys([{ t: 0, hand: [-0.08, 0, 0.56], to: SIDE, trunk: [4, 4, 34, 2], hips: [0.16, 0.16, 0] }, { t: 1.5, hand: [-0.08, -0.05, 0.54], to: SIDE, trunk: [-4, -4, 38, -2], hips: [0.17, 0.19, 0.01] }, { t: 3, hand: [-0.08, 0, 0.56], to: SIDE, trunk: [4, 4, 34, 2], hips: [0.16, 0.16, 0] }]), steps: [], loop: 0.8 },
} as const satisfies Readonly<Record<string, Blow & { loop?: number }>>;

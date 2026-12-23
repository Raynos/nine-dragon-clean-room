// Doctor Lin (rules: one/m14/lin.ts). A surgeon: her elbows never leave her sides, nothing is lifted higher than it has to be, and she is not angry. What there
// is to read is small, so it is said with all of her: she stands with her heels together and her hands before her as over a table. Then her weight goes on
// to the front foot and the hand with the knife comes up to her eye: that is the warning. The one large shape she has is the mistake: a cut that found nothing.
import type { Blow } from '../../hero/anim/blows';
import { facing, inChest, type At, type P3 } from './key';

/** hands as he sees them (left, up, ahead); her left one holds the syringe, needle up */
const at = (t: number, hand: P3, to: P3, roll: number, trunk: At['trunk'], hips: P3, off: P3): At => ({ t, hand: facing(hand, trunk), to: facing(to, trunk), roll, trunk, hips, off: facing(off, trunk) });
const still = (t: number, d = 0): At => at(t, [-0.12, -0.2 + d, 0.3], [0.32, 0.3, 0.9], 90, [-6, -4, 5, 0], [0, 0.02, 0], [0.13, -0.18 + d, 0.27]);
/** the knife on end beside her eye, her chin down behind it */
const sees = (t: number, d = 0): At => at(t, [-0.2, 0.2 + d, 0.26], [0.12, 0.85, 0.5], 90, [-26, -15, 14, 0], [0.15, 0.1 + d, 0.01], [0.1, -0.17, 0.27]);
const loop = (a: At, b: At, secs: number, steps: Blow['steps'] = []): Blow & { loop: number } => ({ keys: inChest([{ ...a, t: 0 }, { ...b, t: 1.5 }, { ...a, t: 3 }]), steps, loop: secs });

export const LIN_CLIPS = {
  /** hands before her, still, while the machine breathes in */
  lin_stands: loop(still(0), still(1.5, -0.008), 4.2),
  /** the warning */
  lin_sees: loop(sees(0), sees(1.5, -0.008), 1.6, [{ foot: 'R', from: 0, to: 0.02, at: [-0.1, 0.24, 0], lift: 0 }]),
  /** one short cut, from the elbow, level, from her right to her left; she is as near as at an operation */
  lin_cut: {
    runs: true,
    keys: inChest([
      sees(0), at(0.3, [-0.27, 0.15, 0.23], [-0.2, 0.75, 0.62], 50, [-28, -18, 12, 0], [0.09, 0.1, 0], [0.09, -0.15, 0.28]), at(0.55, [-0.32, 0.05, 0.2], [-0.5, 0.12, 0.85], 8, [-34, -22, 11, 0], [0.05, 0.12, 0], [0.09, -0.12, 0.3]), at(0.8, [-0.33, 0.05, 0.19], [-0.55, 0.12, 0.82], 5, [-35, -23, 11, 0], [0.05, 0.13, 0], [0.09, -0.12, 0.3]),
      at(1, [-0.05, 0.05, 0.5], [0.1, 0.04, 1], 0, [10, 10, 16, 0], [0.26, 0.17, 0.01], [0.16, -0.2, 0.16]), at(1.4, [0.2, 0.03, 0.4], [0.85, 0, 0.5], 0, [20, 18, 17, 0], [0.27, 0.17, 0.02], [0.2, -0.22, 0.1]), at(2, [0.24, 0, 0.36], [0.95, 0, 0.3], 0, [22, 20, 16, 0], [0.25, 0.16, 0.02], [0.2, -0.22, 0.1]),
      at(2.6, [-0.02, -0.12, 0.32], [0.6, 0.15, 0.75], 60, [4, 4, 9, 0], [0.09, 0.07, 0], [0.15, -0.2, 0.22]), still(3),
    ]),
    steps: [{ foot: 'R', from: 0.58, to: 0.94, at: [-0.1, 0.44, 0], lift: 0.04 }, { foot: 'L', from: 0.66, to: 1.4, at: [0.14, -0.24, 0.4], near: 0.34, drag: true }, { foot: 'R', from: 2.25, to: 2.6, at: 'home', lift: 0.04 }, { foot: 'L', from: 2.56, to: 2.97, at: 'home', lift: 0.04 }],
  },
  /** the syringe: her shoulder first, and her thumb on it. Over before one has seen it */
  lin_jab: {
    keys: inChest([
      still(0), at(0.5, [-0.2, -0.16, 0.24], [0.2, 0.3, 0.9], 90, [16, 14, 8, 0], [0, 0.07, 0], [0.24, -0.08, 0.16]), at(0.8, [-0.2, -0.16, 0.24], [0.2, 0.3, 0.9], 90, [17, 15, 8, 0], [0, 0.07, 0], [0.24, -0.07, 0.15]),
      at(1, [-0.22, -0.18, 0.18], [0.2, 0.3, 0.9], 90, [-18, -16, 18, 0], [0.2, 0.13, 0], [0.06, 0.06, 0.56]), at(1.7, [-0.22, -0.18, 0.18], [0.2, 0.3, 0.9], 90, [-20, -18, 19, 0], [0.21, 0.14, 0], [0.05, 0.05, 0.57]), still(3),
    ]),
    steps: [{ foot: 'R', from: 0.45, to: 0.94, at: [-0.1, 0.38, 0], lift: 0.04 }, { foot: 'R', from: 2.3, to: 2.8, at: 'home', lift: 0.04 }],
  },
  /** it found nothing: she has gone past her own feet, her knife arm all the way over, her back to him, and for once her elbow is out */
  lin_open: loop(at(0, [0.46, 0.06, 0.1], [0.95, 0.2, -0.3], 0, [40, 32, 26, -10], [0.12, 0.2, 0.08], [0.34, -0.36, -0.12]), at(1.5, [0.45, 0, 0.13], [0.95, 0.1, -0.25], 0, [38, 30, 32, -9], [0.12, 0.225, 0.08], [0.33, -0.4, -0.08]), 0.9, [{ foot: 'R', from: 0, to: 0.02, at: [-0.02, 0.36, 0.4], lift: 0 }]),
  /** turned aside: thrown back on her heels, both arms off her sides. Worse */
  lin_met: loop(at(0, [-0.56, 0.2, -0.04], [-0.8, 0.5, -0.3], 0, [-18, -14, -16, 9], [-0.16, 0.12, -0.07], [0.5, 0.02, 0.16]), at(1.5, [-0.53, 0.1, 0.02], [-0.85, 0.3, -0.25], 0, [-16, -12, -8, 6], [-0.12, 0.15, -0.06], [0.48, -0.1, 0.18]), 1.1, [{ foot: 'R', from: 0, to: 0.02, at: [-0.22, -0.32, -0.5], lift: 0 }]),
  /** his sword is at her collar: her hands are open, and nothing in her moves */
  lin_done: { ...loop(at(0, [-0.33, -0.2, 0.2], [-0.2, 0.2, 0.95], 90, [0, 0, -5, 0], [-0.04, 0.02, 0], [0.33, -0.2, 0.2]), at(1.5, [-0.33, -0.202, 0.2], [-0.2, 0.2, 0.95], 90, [0, 0, -5.5, 0], [-0.04, 0.02, 0], [0.33, -0.202, 0.2]), 5), free: 'open' as const },
} satisfies Readonly<Record<string, Blow & { loop?: number }>>;

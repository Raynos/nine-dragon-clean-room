// Mak (rules: foes/bosses/mak.ts). Forty-seven, and he has hung ten thousand doors: he goes at a man as at a hinge that sticks, one blow in the right place. The mallet is in his right
// hand, short and heavy; the chisel in his left, held as one holds it at a lock, its edge ahead.
import type { Blow } from '../../hero/anim/blows';
import { facing, inChest, type At, type P3 } from './key';

/** hands as he faces (left, up, ahead of the middle of his chest), and which way the mallet's head lies from his fist */
const at = (t: number, hand: P3, to: P3, trunk: At['trunk'], hips: P3, off: P3 = [0.2, -0.16, 0.36]): At => ({ t, hand: facing(hand, trunk), to: facing(to, trunk), roll: 90, trunk, hips, off: facing(off, trunk) });
const guard = (t: number, d = 0): At => at(t, [-0.3, -0.16 + d, 0.2], [-0.12, 0.72, 0.68], [-16, -12, 9, 0], [0, 0.07 - d, 0]);
/** under the lintel: the elbow in, the mallet close over his shoulder, for there is no room beside him */
const frame = (t: number, d = 0): At => at(t, [-0.2, 0.06 + d, 0.18], [0.02, 0.9, 0.42], [-8, -6, 6, 0], [0, 0.05 - d, 0], [0.12, -0.12, 0.4]);
const spent = (t: number, d = 0): At => at(t, [-0.2, -0.52 + d, 0.26], [0.1, -0.86, 0.5], [6, 6, 34, 4], [-0.05, 0.17 - d, 0.02], [0.16, -0.46 + d, 0.34]);
const loop = (keys: readonly At[], secs: number, more: Partial<Blow> = {}): Blow & { loop: number } => ({ keys: inChest(keys), steps: [], free: 'fist', loop: secs, ...more });
const goes = (far: number, back = 2.35): Blow['steps'] => [{ foot: 'L', from: 0.62, to: 0.94, at: [0.14, far, 0], lift: 0.07 }, { foot: 'R', from: 0.68, to: 1, at: [-0.16, -0.22, -0.5], near: 0.36, drag: true }, { foot: 'L', from: back, to: back + 0.32, at: 'home', lift: 0.05 }, { foot: 'R', from: back + 0.26, to: 2.95, at: 'home', lift: 0.05 }];

export const MAK_CLIPS = {
  mak_guard: loop([guard(0), guard(1.5, -0.012), guard(3)], 1.6),
  mak_frame: loop([frame(0), frame(1.5, -0.01), frame(3)], 2.6),
  mak_spent: loop([spent(0), spent(1.5, -0.03), spent(3)], 1.1),
  /** in at the door and down on him, from over his own right shoulder */
  mak_mallet: {
    free: 'fist',
    keys: inChest([
      guard(0), at(0.2, [-0.34, 0.2, 0.02], [-0.18, 0.8, -0.5], [-30, -22, 0, -2], [-0.05, 0.08, -0.02], [0.22, 0, 0.36]), at(0.45, [-0.33, 0.32, -0.1], [-0.12, 0.42, -0.9], [-40, -28, -5, -3], [-0.13, 0.11, -0.03], [0.24, 0.08, 0.34]), at(0.8, [-0.33, 0.33, -0.12], [-0.12, 0.38, -0.92], [-42, -30, -6, -3], [-0.16, 0.13, -0.03], [0.24, 0.1, 0.34]),
      at(0.91, [-0.26, 0.28, 0.24], [-0.02, 0.94, 0.3], [-14, -8, 10, 0], [0.12, 0.16, 0], [0.26, -0.1, 0.24]), at(1, [-0.1, -0.02, 0.5], [0.04, 0.12, 0.99], [12, 10, 26, 0], [0.4, 0.24, 0.01], [0.28, -0.24, 0.08]), at(1.4, [-0.04, -0.3, 0.44], [0.08, -0.5, 0.86], [18, 14, 32, 0], [0.42, 0.28, 0.01], [0.28, -0.26, 0.04]),
      at(2, [-0.08, -0.32, 0.4], [0.08, -0.46, 0.88], [12, 10, 28, 0], [0.36, 0.25, 0.01], [0.28, -0.24, 0.08]), at(2.5, [-0.24, -0.22, 0.26], [-0.04, 0.4, 0.9], [-8, -4, 16, 0], [0.12, 0.14, 0], [0.22, -0.18, 0.28]), guard(3),
    ]),
    steps: goes(0.72),
  },
  /** everything he has: far back over his shoulder, and all of him comes with it */
  mak_all: {
    free: 'fist',
    keys: inChest([
      guard(0), at(0.2, [-0.38, 0.16, -0.08], [-0.4, 0.7, -0.6], [-40, -30, 2, -4], [-0.08, 0.14, -0.03], [0.3, 0.06, 0.36]), at(0.45, [-0.36, 0.38, -0.2], [-0.2, 0.1, -0.98], [-52, -38, -9, -5], [-0.2, 0.2, -0.05], [0.3, 0.2, 0.36]), at(0.8, [-0.36, 0.39, -0.22], [-0.2, 0.06, -0.98], [-54, -40, -10, -5], [-0.23, 0.22, -0.05], [0.3, 0.22, 0.36]),
      at(0.91, [-0.26, 0.36, 0.2], [-0.04, 0.96, 0.2], [-18, -12, 12, 0], [0.14, 0.24, 0], [0.32, -0.08, 0.2]), at(1, [-0.06, -0.04, 0.52], [0.04, 0.02, 1], [16, 14, 32, 0], [0.5, 0.32, 0.02], [0.3, -0.28, -0.02]), at(1.4, [0, -0.36, 0.42], [0.1, -0.62, 0.78], [24, 20, 40, 0], [0.52, 0.36, 0.02], [0.3, -0.28, -0.08]),
      at(2, [-0.04, -0.38, 0.38], [0.1, -0.58, 0.8], [18, 14, 36, 0], [0.44, 0.32, 0.02], [0.3, -0.26, 0]), at(2.5, [-0.24, -0.26, 0.24], [-0.02, 0.3, 0.95], [-6, -2, 18, 0], [0.14, 0.17, 0], [0.22, -0.18, 0.28]), guard(3),
    ]),
    steps: goes(0.88),
  },
  /** out of the frame, where the mallet has no room: the chisel, straight from his ribs */
  mak_poke: {
    free: 'fist',
    keys: inChest([
      frame(0), at(0.2, [-0.24, 0, 0.26], [-0.02, 0.9, 0.42], [18, 12, 4, 0], [-0.05, 0.08, 0], [0.34, -0.22, 0.02]), at(0.45, [-0.22, 0.02, 0.32], [-0.02, 0.92, 0.38], [34, 24, 2, 0], [-0.14, 0.12, 0], [0.34, -0.2, -0.2]), at(0.8, [-0.22, 0.02, 0.33], [-0.02, 0.92, 0.38], [36, 26, 1, 0], [-0.16, 0.14, 0], [0.34, -0.2, -0.23]),
      at(0.91, [-0.28, -0.08, 0.2], [-0.04, 0.9, 0.42], [8, 4, 10, 0], [0.12, 0.14, 0], [0.18, -0.1, 0.24]), at(1, [-0.32, -0.16, 0.06], [-0.06, 0.88, 0.46], [-22, -18, 20, 0], [0.38, 0.18, 0], [0.03, -0.04, 0.62]), at(1.4, [-0.32, -0.18, 0.02], [-0.06, 0.88, 0.46], [-26, -20, 22, 0], [0.4, 0.2, 0], [0.02, -0.05, 0.63]),
      at(2, [-0.3, -0.14, 0.08], [-0.04, 0.88, 0.46], [-18, -14, 18, 0], [0.3, 0.17, 0], [0.05, -0.06, 0.55]), at(2.5, [-0.22, 0, 0.16], [0, 0.9, 0.42], [-10, -8, 10, 0], [0.1, 0.09, 0], [0.12, -0.12, 0.42]), frame(3),
    ]),
    steps: goes(0.62),
  },
} satisfies Readonly<Record<string, Blow>>;

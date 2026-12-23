// Fok, the night watchman (rules: foes/bosses/fok.ts). Sixty-six, and forty of those years up and down the same street with a stave and a lantern: he goes round
// whoever does not belong there with the stave level before him, and never hurries. Only a lamp that burns for nobody makes him forget that: over that he bends.
// The stave is in his right hand, a third of it below the fist; the lantern hangs from his left (foes/bosses/fok-body.ts).
import type { Blow } from '../../hero/anim/blows';
import { facing, inChest, type At, type P3 } from './key';

/** hands as he faces (left, up, ahead of the middle of his chest), and which way the long end of the stave lies */
const at = (t: number, hand: P3, to: P3, trunk: At['trunk'], hips: P3, off: P3 = [0.2, -0.2, 0.3], roll = 90): At => ({ t, hand: facing(hand, trunk), to: facing(to, trunk), roll, trunk, hips, off: facing(off, trunk) });
/** its long end on the stones: he leans on it. (A third of the stave below the fist does not reach the ground of a man who stands) */
const DOWN: P3 = [-0.12, -0.93, 0.34];
const level = (t: number, d = 0): At => at(t, [-0.27, -0.27 + d, 0.1], [0.3, 0.08, 0.95], [-20, -14, 11, 0], [0, 0.1 - d, 0]);
/** on his way: the stave slung low at his side */
const walks = (t: number, d = 0): At => at(t, [-0.3, -0.4 + d, 0.08], [-0.06, 0.2, 0.98], [-3, -2, 9, 0], [0, 0.03 - d, 0], [0.29, -0.3, 0.16]);
const looks = (t: number, turn: number): At => at(t, [-0.32, -0.05, 0.25], DOWN, [turn * 0.5, turn, 6, 0], [0, 0.04, 0], [0.3, -0.24, 0.2]);
const bends = (t: number, d = 0, x = 0): At => at(t, [-0.38, 0.24 + d, 0.3], DOWN, [-14, -10, 60, 2], [0.1, 0.42 - d, 0], [0.02 + x, -0.5 + d, 0.42]);
const reaches = (t: number, d = 0, x = 0): At => at(t, [-0.33, -0.1 + d, 0.22], DOWN, [-10, -8, -4, 3], [0.06, 0.0 - d, 0], [0.1 + x, 0.5 + d, 0.42]);
/** the lantern before him in his outstretched hand, his own face turned from it */
const glares = (t: number, d = 0): At => at(t, [-0.36, -0.03 + d, 0.18], DOWN, [-24, -16, -3, -3], [-0.04, 0.1 - d, 0], [0.12, 0.3 + d, 0.52]);
const stands = (t: number, d = 0): At => at(t, [-0.12, -0.04 + d, 0.36], [0, -0.96, 0.28], [2, 2, -2, 0], [0, 0.02 - d, 0]);
const loop = (keys: readonly At[], secs: number, more: Partial<Blow> = {}): Blow & { loop: number } => ({ keys: inChest(keys), steps: [], free: 'fist', loop: secs, ...more });

export const FOK_CLIPS = {
  /** round him in the dark, at the length of the stave */
  fok_dark: { both: 0.42, round: true, ...loop([level(0), level(1.5, -0.01), level(3)], 2.8) },
  fok_comes: loop([walks(0), walks(1.5, -0.01), walks(3)], 1.2),
  /** down the street, and up the street */
  fok_looks: loop([looks(0, 0), looks(0.7, 34), looks(1.4, 30), looks(2.2, -34), looks(3, 0)], 1.8),
  /** over a lamp that somebody left on the ground: leaning on the stave, two fingers at the wick, a little at a time */
  fok_bends: loop([bends(0), bends(0.8, -0.012, 0.025), bends(1.5, 0, 0), bends(2.2, -0.012, 0.025), bends(3)], 1.5, { free: 'open', steps: [{ foot: 'L', from: 0, to: 0.02, at: [0.14, 0.3, 0.1], lift: 0 }, { foot: 'R', from: 0, to: 0.02, at: [-0.16, -0.1, -0.4], lift: 0 }] }),
  /** the same at a window */
  fok_window: loop([reaches(0), reaches(0.8, -0.01, 0.03), reaches(1.5), reaches(2.2, -0.01, 0.03), reaches(3)], 1.5, { free: 'open' }),
  fok_glares: loop([glares(0), glares(1.5, -0.015), glares(3)], 2.4),
  /** five windows burn, and he stands and looks at them */
  fok_done: { both: -0.13, ...loop([stands(0), stands(1.5, -0.008), stands(3)], 4.2) },
  /** out of the dark, along the ground with his whole weight and then through him at the breast */
  fok_stave: {
    both: 0.42, round: true,
    keys: inChest([
      level(0), at(0.2, [-0.34, -0.2, -0.04], [0.16, 0.06, 0.98], [-42, -26, 6, 0], [-0.07, 0.17, 0]), at(0.45, [-0.35, -0.16, -0.2], [0.08, 0.05, 1], [-52, -34, 3, 0], [-0.17, 0.24, 0]), at(0.8, [-0.35, -0.16, -0.24], [0.06, 0.05, 1], [-54, -36, 2, 0], [-0.2, 0.27, 0]),
      at(0.91, [-0.28, -0.12, 0.06], [0.04, 0.05, 1], [-30, -18, 14, 0], [0.1, 0.23, 0]), at(1, [-0.14, -0.06, 0.42], [0.02, 0.04, 1], [-4, 4, 24, 0], [0.5, 0.27, 0.01]), at(1.4, [-0.12, -0.05, 0.47], [0.02, 0.03, 1], [4, 10, 28, 0], [0.56, 0.31, 0.01]),
      at(2, [-0.14, -0.07, 0.42], [0.03, 0.03, 1], [-2, 6, 26, 0], [0.5, 0.31, 0.01]), at(2.5, [-0.25, -0.2, 0.2], [0.18, 0.06, 0.98], [-14, -8, 17, 0], [0.12, 0.2, 0]), level(3),
    ]),
    steps: [{ foot: 'L', from: 0.6, to: 0.94, at: [0.12, 0.9, 0], lift: 0.07 }, { foot: 'R', from: 0.66, to: 1, at: [-0.17, -0.28, -0.5], near: 0.36, drag: true }, { foot: 'L', from: 2.35, to: 2.68, at: 'home', lift: 0.05 }, { foot: 'R', from: 2.62, to: 2.95, at: 'home', lift: 0.05 }],
  },
  /** one-handed, the lantern held up out of the way: from far out on his right, a hand's breadth over the stones, and across both shins */
  fok_sweep: {
    free: 'fist', elbows: [0.35, -1, -0.05],
    keys: inChest([
      level(0), at(0.2, [-0.45, -0.16, 0.08], [-0.6, 0.02, 0.8], [-26, -18, 12, -2], [-0.03, 0.14, -0.02], [0.32, 0.02, 0.24]), at(0.45, [-0.5, -0.2, -0.16], [-0.9, -0.12, -0.42], [-42, -36, 16, -4], [-0.1, 0.22, -0.05], [0.32, 0.12, 0.28]), at(0.8, [-0.49, -0.22, -0.19], [-0.86, -0.13, -0.5], [-45, -39, 17, -4], [-0.12, 0.25, -0.05], [0.32, 0.13, 0.28]),
      at(0.91, [-0.44, -0.3, 0.2], [-0.8, -0.3, 0.52], [-12, -14, 28, -2], [0.08, 0.3, -0.02], [0.4, 0.06, 0.26]), at(1, [-0.16, -0.32, 0.44], [0, -0.36, 0.93], [16, 12, 34, 0], [0.2, 0.32, 0.01], [0.46, 0.04, 0.18]),
      at(1.4, [0.12, -0.28, 0.42], [0.8, -0.28, 0.53], [32, 28, 34, 1], [0.2, 0.32, 0.03], [0.48, 0.02, 0.1]), at(2, [0.14, -0.26, 0.38], [0.9, -0.2, 0.38], [34, 30, 32, 1], [0.17, 0.31, 0.03], [0.47, 0, 0.1]),
      at(2.5, [-0.14, -0.26, 0.3], [0.5, 0, 0.86], [4, 0, 20, 0], [0.05, 0.19, 0.01], [0.3, -0.06, 0.2]), level(3),
    ]),
    steps: [{ foot: 'R', from: 0.6, to: 0.96, at: [-0.14, 0.42, 0], lift: 0.05 }, { foot: 'R', from: 2.3, to: 2.8, at: 'home', lift: 0.04 }],
  },
  /** the stave's long end set down, the lantern up from his side into the other's face; the shutter opens at the very end */
  fok_glare: {
    free: 'fist', eases: true,
    keys: inChest([
      level(0), at(0.2, [-0.34, -0.12, 0.2], [0.1, -0.5, 0.85], [-12, -8, 10, 0], [-0.02, 0.1, 0], [0.3, -0.12, 0.3]), at(0.45, [-0.36, 0.01, 0.16], DOWN, [-24, -18, 2, -2], [-0.05, 0.12, 0], [0.24, 0.2, 0.28]), at(0.8, [-0.36, 0.01, 0.16], DOWN, [-26, -20, 0, -2], [-0.06, 0.13, 0], [0.22, 0.26, 0.28]),
      at(1, [-0.35, 0, 0.2], DOWN, [-14, -8, 10, 0], [0.12, 0.13, 0.01], [0.1, 0.3, 0.56]), at(1.4, [-0.35, 0, 0.2], DOWN, [-14, -8, 9, 0], [0.12, 0.13, 0.01], [0.1, 0.31, 0.56]), glares(2), glares(3),
    ]),
    steps: [{ foot: 'L', from: 0.7, to: 0.98, at: [0.14, 0.4, 0.05], lift: 0.05 }],
  },
} satisfies Readonly<Record<string, Blow & { loop?: number }>>;

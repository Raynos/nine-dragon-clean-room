// Old Sze (rules: one/m15/sze.ts). Seventy and small, on planks she laid herself: her knees are never straight, her feet are always one before the other, and she lets her
// weight do what her arms would tire of. The lead hangs from her right hand, the coil from her left. What he has to know from six metres is how high it will come, so
// all of her says it: for his ankles she goes down to it, with her arm hanging out beside her knee; for his head she stands up, as she does for nothing else.
// The line, the lead and its whirl are not in here: they hang from her hands (one/m15).
import type { Blow } from '../../hero/anim/blows';
import { facing, inChest, type At, type P3 } from './key';

/** hands as he sees them (left, up, ahead); both are shut round line */
const at = (t: number, hand: P3, trunk: At['trunk'], hips: P3, off: P3): At => ({ t, hand: facing(hand, trunk), to: facing([0, -0.2, 1], trunk), roll: 90, trunk, hips, off: facing(off, trunk) });
const held = { empty: true, free: 'fist' } as const;
const loop = (keys: readonly At[], secs: number, steps: Blow['steps'] = []): Blow & { loop: number } => ({ ...held, keys: inChest(keys), steps, loop: secs });
/** heels in, one far before the other: something heavy pulls at her */
const HEELS: Blow['steps'] = [{ foot: 'L', from: 0, to: 0.02, at: [0.14, 0.44, 0.1], lift: 0 }, { foot: 'R', from: 0, to: 0.02, at: [-0.16, -0.2, -0.7], lift: 0 }];
const still = (t: number, d = 0): At => at(t, [-0.27, -0.33 + d, 0.16], [-14, -8, 15, 0], [0, 0.1 - d, 0], [0.24, -0.25 + d, 0.2]);
const low = (t: number): At => at(t, [-0.52, -0.42, 0.02], [-26, -20, 34, -8], [-0.08, 0.34, -0.06], [0.26, -0.16, 0.34]);
const tall = (t: number): At => at(t, [-0.2, 0.56, -0.06], [-20, -14, -9, -3], [-0.08, 0.03, 0], [0.24, 0.02, 0.42]);

export const SZE_CLIPS = {
  /** the lead swings a little under her fist, and she with it */
  sze_stands: loop([still(0), still(1.5, -0.012), still(3)], 4.4),
  /** for his ankles */
  sze_ankles: {
    ...held,
    keys: inChest([
      still(0), at(0.25, [-0.42, -0.36, 0.1], [-20, -14, 26, -4], [-0.04, 0.24, -0.03], [0.25, -0.2, 0.28]), low(0.45), low(0.8),
      // (her hips first, and the arm comes round after them, close over the planks)
      at(0.91, [-0.42, -0.44, 0.24], [8, -20, 36, -4], [0.06, 0.33, 0], [0.32, -0.2, 0.16]), at(1, [-0.08, -0.4, 0.5], [22, 4, 38, 0], [0.16, 0.31, 0.02], [0.36, -0.24, 0.02]),
      at(1.4, [0.24, -0.32, 0.42], [28, 20, 34, 2], [0.18, 0.28, 0.02], [0.36, -0.26, -0.06]), at(2, [0.26, -0.3, 0.38], [28, 20, 32, 2], [0.17, 0.27, 0.02], [0.36, -0.26, -0.05]),
      at(2.5, [-0.08, -0.34, 0.3], [6, 6, 24, 0], [0.08, 0.18, 0], [0.3, -0.26, 0.1]), still(3),
    ]),
    steps: [{ foot: 'R', from: 0.05, to: 0.4, at: [-0.17, -0.36, -0.7], lift: 0.04 }, { foot: 'L', from: 0.66, to: 0.96, at: [0.12, 0.4, 0.1], lift: 0.05 }, { foot: 'L', from: 2.3, to: 2.62, at: 'home', lift: 0.04 }, { foot: 'R', from: 2.6, to: 2.95, at: 'home', lift: 0.04 }],
  },
  /** for his head */
  sze_head: {
    ...held,
    keys: inChest([
      still(0), at(0.25, [-0.34, 0.12, 0.12], [-18, -12, 2, -2], [-0.05, 0.05, 0], [0.24, -0.12, 0.34]), tall(0.45), tall(0.8),
      at(0.91, [-0.2, 0.5, 0.18], [8, -16, 4, -1], [0.08, 0.1, 0], [0.3, -0.06, 0.3]), at(1, [-0.08, 0.18, 0.56], [20, 4, 20, 0], [0.22, 0.17, 0.01], [0.34, -0.16, 0.1]),
      at(1.4, [0.06, -0.18, 0.52], [26, 16, 32, 1], [0.24, 0.22, 0.01], [0.36, -0.24, -0.02]), at(2, [0.06, -0.22, 0.48], [26, 16, 32, 1], [0.22, 0.22, 0.01], [0.36, -0.24, -0.02]),
      at(2.5, [-0.14, -0.3, 0.3], [6, 6, 22, 0], [0.1, 0.15, 0], [0.3, -0.26, 0.12]), still(3),
    ]),
    steps: [{ foot: 'R', from: 0.05, to: 0.4, at: [-0.14, -0.3, -0.7], lift: 0.04 }, { foot: 'L', from: 0.64, to: 0.95, at: [0.12, 0.44, 0.1], lift: 0.07 }, { foot: 'L', from: 2.3, to: 2.62, at: 'home', lift: 0.04 }, { foot: 'R', from: 2.6, to: 2.95, at: 'home', lift: 0.04 }],
  },
  /** out from behind the coil. Before it she turns that side away from him, as if to spare it */
  sze_knife: {
    ...held,
    keys: inChest([
      still(0), at(0.45, [-0.22, -0.16, 0.36], [22, 18, 16, 2], [-0.08, 0.2, 0.02], [0.3, -0.3, -0.12]), at(0.8, [-0.22, -0.15, 0.37], [25, 21, 17, 2], [-0.1, 0.23, 0.02], [0.3, -0.3, -0.16]),
      at(0.91, [-0.3, -0.2, 0.26], [-6, 14, 18, 0], [0.1, 0.22, 0], [0.26, -0.22, 0.2]), at(1, [-0.34, -0.26, 0.04], [-30, -18, 27, 0], [0.45, 0.26, 0], [0.02, -0.04, 0.67]),
      at(1.4, [-0.34, -0.28, 0.02], [-32, -24, 30, 0], [0.47, 0.28, 0], [0, -0.05, 0.67]), at(2, [-0.34, -0.28, 0.04], [-30, -22, 28, 0], [0.44, 0.27, 0], [0.03, -0.07, 0.63]),
      at(2.5, [-0.3, -0.3, 0.12], [-18, -12, 20, 0], [0.14, 0.17, 0], [0.18, -0.2, 0.34]), still(3),
    ]),
    steps: [{ foot: 'L', from: 0.56, to: 0.94, at: [0.1, 0.68, 0], lift: 0.05 }, { foot: 'R', from: 0.66, to: 1.4, at: [-0.13, -0.24, -0.6], near: 0.36, drag: true }, { foot: 'L', from: 2.2, to: 2.55, at: 'home', lift: 0.04 }, { foot: 'R', from: 2.55, to: 2.95, at: 'home', lift: 0.04 }],
  },
  /** the lead lies out there, and she has to get it back: bent over her line, hand over hand, and neither of them free */
  sze_open: loop([
    at(0, [-0.08, -0.3, 0.52], [-16, -14, 54, 0], [0.02, 0.3, 0], [0.16, -0.26, 0.14]), at(1.5, [-0.18, -0.24, 0.12], [14, 12, 46, 0], [-0.05, 0.27, 0], [0.06, -0.3, 0.52]), at(3, [-0.08, -0.3, 0.52], [-16, -14, 54, 0], [0.02, 0.3, 0], [0.16, -0.26, 0.14]),
  ], 0.9),
  /** he hangs on the rope they share: she lies back against his weight, and it takes both her hands and both her legs */
  sze_braced: loop([
    at(0, [-0.07, -0.16, 0.4], [-10, -6, -40, 0], [-0.24, 0.36, 0], [0.07, -0.13, 0.28]), at(1.5, [-0.07, -0.17, 0.44], [-8, -5, -33, 0], [-0.2, 0.38, 0], [0.07, -0.14, 0.32]), at(3, [-0.07, -0.16, 0.4], [-10, -6, -40, 0], [-0.24, 0.36, 0], [0.07, -0.13, 0.28]),
  ], 1.3, HEELS),
  /** she has his arm: leaning back, hand over hand, and each pull is all of her */
  sze_winds: loop([
    at(0, [-0.1, -0.02, 0.54], [-20, -14, 6, 0], [-0.06, 0.2, 0], [0.13, -0.12, 0.18]), at(1.5, [-0.16, -0.12, 0.16], [18, 14, -34, 0], [-0.2, 0.34, 0], [0.08, -0.02, 0.52]), at(3, [-0.1, -0.02, 0.54], [-20, -14, 6, 0], [-0.06, 0.2, 0], [0.13, -0.12, 0.18]),
  ], 1, HEELS),
  /** and he has hauled as well: up off her heels, on her toes, her arms gone ahead of her */
  sze_hauled: loop([
    at(0, [-0.12, 0.02, 0.58], [6, 4, 56, 6], [0.2, 0.06, 0.02], [0.2, -0.04, 0.52]), at(1.5, [-0.18, -0.1, 0.54], [-4, -4, 64, -5], [0.17, 0.13, -0.02], [0.16, 0.02, 0.54]), at(3, [-0.12, 0.02, 0.58], [6, 4, 56, 6], [0.2, 0.06, 0.02], [0.2, -0.04, 0.52]),
  ], 0.8, [{ foot: 'L', from: 0, to: 0.02, at: [0.1, 0.36, 0.1], lift: 0 }, { foot: 'R', from: 0, to: 0.02, at: [-0.12, -0.08, -0.3], lift: 0 }]),
} satisfies Readonly<Record<string, Blow & { loop?: number }>>;

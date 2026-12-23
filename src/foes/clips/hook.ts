// The hook man's left arm (rules: foes/kinds/hookman.ts; the wrench in his right is in works.ts). He swings the hook low beside him
// while he keeps his distance, puts that arm straight up when the red rag runs out on the line, and throws from behind his ear,
// off the left leg. The right hand only keeps the wrench out of the way.
import type { Blow, BlowKey } from '../../hero/anim/blows';
import { facing, key } from './key';

/** the wrench hangs, or goes out for balance */
const HANGS = [[-54, -46, 0.5], [-24, -26], 90] as const, OUT = [[-72, -34, 0.5], [-50, -10], 80] as const;
/** the fist with the hook goes round beside his thigh, three times while he shifts his weight once */
const swing = (): BlowKey[] => {
  const keys: BlowKey[] = [], n = 18;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 6, w = (i / n) * Math.PI * 2, s = Math.sin(w);
    keys.push(key((3 * i) / n, ...HANGS, [-6 + 3 * s, -4 + 5 * s, 9, 2 * s], [0, 0.07 + 0.012 * Math.cos(a), 0.03 * s], [0.4, -0.29 + 0.045 * Math.cos(a), 0.13 + 0.075 * Math.sin(a)]));
  }
  return keys;
};

export const HOOK = {
  hook_coil: { keys: swing(), steps: [], free: 'fist', loop: 3.1 },
  /** he shows you what is coming: the arm as high as it goes, his weight on the rear leg, and he looks at you under it */
  hook_rag: {
    keys: [
      key(0, ...HANGS, [8, 8, -3, -4], [-0.05, 0.05, 0.03], [0.26, 0.76, 0.06]),
      key(1.5, ...HANGS, [9, 10, -5, -5], [-0.06, 0.055, 0.034], [0.28, 0.75, 0.03]),
      key(3, ...HANGS, [8, 8, -3, -4], [-0.05, 0.05, 0.03], [0.26, 0.76, 0.06]),
    ],
    steps: [], free: 'fist', loop: 0.8,
  },
  hook_throw: {
    keys: [
      key(0, ...HANGS, [-6, -4, 9, 0], [0, 0.07, 0], [0.4, -0.29, 0.13]),
      // from wherever it is up and behind him, in one round
      key(0.22, ...OUT, [12, 14, 2, -2], [-0.05, 0.07, 0.03], [0.5, 0.2, -0.12]),
      key(0.45, ...OUT, [26, 32, -6, -5], [-0.12, 0.06, 0.05], [0.42, 0.36, -0.2]),
      key(0.8, ...OUT, [30, 37, -9, -6], [-0.14, 0.08, 0.055], [0.4, 0.4, -0.22]),
      key(0.91, ...OUT, [4, 8, 8, 0], [0.06, 0.1, 0.02], [0.3, 0.62, 0.16]),
      key(1, [-84, -30, 0.48], [-70, -20], 80, [-18, -18, 20, 2], [0.2, 0.14, 0], facing([0.07, 0.26, 0.7], [-18, -18, 20, 2])),
      key(1.4, [-96, -34, 0.46], [-90, -24], 80, [-26, -34, 26, 3], [0.24, 0.18, -0.01], facing([0.03, 0.1, 0.72], [-26, -34, 26, 3])),
      // the line runs: he follows it with his hand, then takes it back to his hip
      key(2, [-90, -36, 0.46], [-80, -24], 80, [-24, -30, 22, 2], [0.22, 0.17, 0], facing([0.07, 0.06, 0.7], [-24, -30, 22, 2])),
      key(2.5, ...HANGS, [4, 10, 2, -2], [0, 0.12, 0.02], [0.34, -0.12, 0.2]),
      key(3, ...HANGS, [-6, -4, 9, 0], [0, 0.07, 0], [0.4, -0.29, 0.13]),
    ],
    steps: [{ foot: 'R', from: 0.6, to: 0.94, at: [-0.16, 0.42, -0.1], lift: 0.08 }, { foot: 'R', from: 2.3, to: 2.7, at: 'home', lift: 0.06 }],
    free: 'fist',
  },
} as const satisfies Record<string, Blow>;

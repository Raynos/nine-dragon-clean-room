// The winchman's body (rules: foes/kinds/winchman.ts): a hook in either fist and both lines on the drum on his back. He throws the left,
// and that arm stays out on its line; he throws the right over it. Then he hangs in both lines with his whole weight, and hauls. Near him
// he claps the two irons together from both sides. At the brake he has the lever in both hands and walks backwards with it.
import type { Blow } from '../../hero/anim/blows';
import { type At, facing, inChest } from './key';

const AHEAD = [0, 0, 1] as const;
type Part = Pick<At, 'hand' | 'trunk' | 'hips'> & { off: At['hand'] };
/** one key: the right fist, the left fist, how he is turned and bent, where his hips are */
const at = (t: number, { hand, off, trunk, hips }: Part): At => ({ t, hand, to: AHEAD, trunk, hips, off });

/** which arm is out, and where its fist is as he faces: a line runs to you and not to where his chest is turned */
const out = (side: 'hand' | 'off', to: At['hand'], p: Part): Part => ({ ...p, [side]: facing(to, p.trunk) });

/** both hooks low beside him, wide on his feet: he has all day */
const LOW: Part = { hand: [-0.42, -0.3, 0.14], off: [0.42, -0.3, 0.14], trunk: [0, 0, 12, 0], hips: [0, 0.1, 0] };
/** the left arm out on its line, and he against it */
const ONE = out('off', [0.1, 0.1, 0.68], { hand: [-0.4, -0.24, 0.12], off: AHEAD, trunk: [-14, -14, 4, 0], hips: [-0.04, 0.11, 0] });
/** both lines out, both arms long, his weight behind his heels */
const BOTH: Part = { hand: [-0.24, 0.02, 0.56], off: [0.24, 0.02, 0.56], trunk: [0, 0, -4, 0], hips: [-0.1, 0.16, 0] };
const LEVER: Part = { hand: [-0.09, -0.16, 0.48], off: [0.09, -0.08, 0.5], trunk: [0, 0, 20, 0], hips: [0.02, 0.12, 0] };

/** the hooks swing by turns beside his thighs while his weight goes over from one leg to the other */
const swing = (): At[] => Array.from({ length: 17 }, (_, i) => {
  const w = (i / 16) * Math.PI * 2, a = w * 2, s = Math.sin(w);
  return at((3 * i) / 16, {
    hand: [-0.42, -0.3 - 0.045 * Math.cos(a), 0.13 - 0.08 * Math.sin(a)], off: [0.42, -0.3 + 0.045 * Math.cos(a), 0.13 + 0.08 * Math.sin(a)],
    trunk: [5 * s, 5 * s, 12, 2.5 * s], hips: [0, 0.1 + 0.012 * Math.cos(a), 0.045 * s],
  });
});

export const WINCHMAN = {
  winch_coil: { keys: inChest(swing()), steps: [], empty: true, free: 'fist', loop: 3.6 },
  winch_one: { keys: inChest([at(0, ONE), at(1.5, out('off', [0.1, 0.12, 0.66], { ...ONE, trunk: [-16, -15, 2, 0], hips: [-0.06, 0.12, 0] })), at(3, ONE)]), steps: [], empty: true, free: 'fist', loop: 1.4 },
  winch_taut: { keys: inChest([at(0, BOTH), at(1.5, { ...BOTH, trunk: [0, 0, -7, 0], hips: [-0.13, 0.18, 0] }), at(3, BOTH)]), steps: [], empty: true, free: 'fist', loop: 1.1 },
  /** hand over hand it does not go: he leans back on it with his whole back, gives a little, and leans again */
  winch_brake: {
    keys: inChest([at(0, LEVER), at(1.2, { hand: [-0.09, -0.12, 0.42], off: [0.09, -0.04, 0.44], trunk: [0, 0, -8, 0], hips: [-0.18, 0.2, 0] }), at(2.2, { hand: [-0.09, -0.12, 0.4], off: [0.09, -0.04, 0.42], trunk: [0, 0, -12, 0], hips: [-0.2, 0.22, 0] }), at(3, LEVER)]),
    steps: [], empty: true, free: 'fist', loop: 1.6,
  },
  winch_left: {
    keys: inChest([
      at(0, LOW),
      at(0.22, { hand: [-0.46, -0.1, 0.2], off: [0.5, 0.18, -0.12], trunk: [14, 16, 2, -2], hips: [-0.05, 0.08, 0.03] }),
      at(0.45, { hand: [-0.36, 0.0, 0.42], off: [0.42, 0.37, -0.2], trunk: [27, 33, -6, -5], hips: [-0.13, 0.08, 0.05] }),
      at(0.8, { hand: [-0.34, 0.02, 0.44], off: [0.4, 0.4, -0.22], trunk: [31, 38, -9, -6], hips: [-0.15, 0.1, 0.055] }),
      at(0.91, { hand: [-0.42, -0.12, 0.24], off: [0.3, 0.62, 0.16], trunk: [4, 8, 8, 0], hips: [0.08, 0.12, 0.02] }),
      at(1, out('off', [0.07, 0.26, 0.7], { hand: [-0.42, -0.24, -0.02], off: [0.14, 0.4, 0.56], trunk: [-18, -20, 20, 2], hips: [0.24, 0.16, 0] })),
      at(1.4, out('off', [0.03, 0.1, 0.72], { hand: [-0.4, -0.28, -0.08], off: [0.1, 0.26, 0.58], trunk: [-24, -32, 22, 2], hips: [0.27, 0.19, 0] })),
      at(2, out('off', [0.07, 0.09, 0.7], { hand: [-0.4, -0.27, -0.04], off: [0.14, 0.2, 0.57], trunk: [-22, -26, 16, 1], hips: [0.22, 0.18, 0] })),
      at(3, ONE),
    ]),
    steps: [{ foot: 'R', from: 0.6, to: 0.94, at: [-0.18, 0.44, -0.1], lift: 0.08 }, { foot: 'R', from: 2.3, to: 2.75, at: 'home', lift: 0.06 }],
    empty: true, free: 'fist',
  },
  winch_right: {
    keys: inChest([
      at(0, ONE),
      at(0.22, out('off', [0.12, 0.08, 0.6], { hand: [-0.5, 0.18, -0.12], off: [0.22, 0.06, 0.5], trunk: [-14, -18, 2, 2], hips: [-0.05, 0.09, -0.03] })),
      at(0.45, out('off', [0.14, 0.06, 0.5], { hand: [-0.42, 0.37, -0.2], off: [0.32, 0.04, 0.46], trunk: [-26, -33, -6, 5], hips: [-0.13, 0.08, -0.05] })),
      at(0.8, out('off', [0.14, 0.06, 0.48], { hand: [-0.4, 0.4, -0.22], off: [0.34, 0.04, 0.46], trunk: [-30, -37, -9, 6], hips: [-0.15, 0.1, -0.055] })),
      at(0.91, out('off', [0.16, 0, 0.4], { hand: [-0.3, 0.62, 0.16], off: [0.34, -0.02, 0.42], trunk: [-4, -8, 8, 0], hips: [0.08, 0.12, -0.02] })),
      at(1, out('off', [0.2, -0.04, 0.3], out('hand', [-0.07, 0.26, 0.7], { hand: [-0.14, 0.4, 0.56], off: [0.36, -0.06, 0.34], trunk: [18, 20, 20, -2], hips: [0.24, 0.16, 0] }))),
      at(1.4, out('off', [0.22, -0.06, 0.26], out('hand', [-0.03, 0.1, 0.72], { hand: [-0.1, 0.26, 0.58], off: [0.37, -0.08, 0.3], trunk: [24, 30, 22, -2], hips: [0.27, 0.19, 0] }))),
      at(2, out('off', [0.2, -0.02, 0.34], out('hand', [-0.07, 0.09, 0.7], { hand: [-0.14, 0.18, 0.57], off: [0.34, -0.04, 0.36], trunk: [18, 22, 14, -1], hips: [0.2, 0.18, 0] }))),
      at(3, BOTH),
    ]),
    steps: [{ foot: 'L', from: 0.6, to: 0.94, at: [0.18, 0.44, 0.1], lift: 0.08 }, { foot: 'L', from: 2.3, to: 2.75, at: 'home', lift: 0.06 }],
    empty: true, free: 'fist',
  },
  /** he goes forward into the lines and down, holds it, and tears both fists home past his hips */
  winch_haul: {
    keys: inChest([
      at(0, BOTH),
      at(0.22, { hand: [-0.2, 0.06, 0.57], off: [0.2, 0.06, 0.57], trunk: [0, 0, 16, 0], hips: [0.06, 0.18, 0] }),
      at(0.45, { hand: [-0.17, 0.12, 0.58], off: [0.17, 0.12, 0.58], trunk: [0, 0, 34, 0], hips: [0.13, 0.26, 0] }),
      at(0.8, { hand: [-0.16, 0.14, 0.58], off: [0.16, 0.14, 0.58], trunk: [0, 0, 39, 0], hips: [0.15, 0.29, 0] }),
      at(0.91, { hand: [-0.27, 0.02, 0.4], off: [0.27, 0.02, 0.4], trunk: [0, 0, 12, 0], hips: [-0.04, 0.2, 0] }),
      at(1, { hand: [-0.42, -0.16, 0.02], off: [0.42, -0.16, 0.02], trunk: [0, 0, -12, 0], hips: [-0.2, 0.16, 0] }),
      at(1.4, { hand: [-0.46, -0.2, -0.14], off: [0.46, -0.2, -0.14], trunk: [0, 0, -18, 0], hips: [-0.24, 0.18, 0] }),
      at(2, { hand: [-0.45, -0.22, -0.12], off: [0.45, -0.22, -0.12], trunk: [0, 0, -12, 0], hips: [-0.2, 0.18, 0] }),
      at(2.5, { hand: [-0.43, -0.28, 0.02], off: [0.43, -0.28, 0.02], trunk: [0, 0, 8, 0], hips: [-0.06, 0.13, 0] }),
      at(3, LOW),
    ]),
    steps: [{ foot: 'R', from: 0.62, to: 0.93, at: [-0.2, -0.36, -0.2], lift: 0.06 }, { foot: 'R', from: 2.3, to: 2.75, at: 'home', lift: 0.06 }],
    empty: true, free: 'fist',
  },
  /** both arms wide, and the two irons meet where you stand */
  winch_irons: {
    keys: inChest([
      at(0, LOW),
      at(0.22, { hand: [-0.56, -0.02, 0.06], off: [0.56, -0.02, 0.06], trunk: [0, 0, 2, 0], hips: [-0.06, 0.08, 0] }),
      at(0.45, { hand: [-0.56, 0.22, -0.14], off: [0.56, 0.22, -0.14], trunk: [0, 0, -12, 0], hips: [-0.14, 0.08, 0] }),
      at(0.8, { hand: [-0.55, 0.26, -0.18], off: [0.55, 0.26, -0.18], trunk: [0, 0, -15, 0], hips: [-0.16, 0.1, 0] }),
      at(0.91, { hand: [-0.42, 0.16, 0.38], off: [0.42, 0.16, 0.38], trunk: [0, 0, 8, 0], hips: [0.1, 0.13, 0] }),
      at(1, { hand: [-0.12, 0.2, 0.58], off: [0.12, 0.2, 0.58], trunk: [0, 0, 28, 0], hips: [0.4, 0.22, 0] }),
      at(1.4, { hand: [-0.12, -0.1, 0.54], off: [0.12, -0.04, 0.52], trunk: [0, 0, 36, 0], hips: [0.44, 0.28, 0] }),
      at(2, { hand: [-0.13, -0.14, 0.52], off: [0.13, -0.08, 0.5], trunk: [0, 0, 36, 0], hips: [0.43, 0.29, 0] }),
      at(2.5, { hand: [-0.34, -0.26, 0.32], off: [0.34, -0.26, 0.32], trunk: [0, 0, 22, 0], hips: [0.14, 0.18, 0] }),
      at(3, LOW),
    ]),
    steps: [{ foot: 'L', from: 0.6, to: 0.94, at: [0.2, 0.68, 0.1], lift: 0.09 }, { foot: 'R', from: 0.62, to: 1, at: [-0.19, -0.28, -0.45], near: 0.36, drag: true }, { foot: 'L', from: 2.3, to: 2.7, at: 'home', lift: 0.06 }],
    empty: true, free: 'fist',
  },
} as const satisfies Record<string, Blow>;

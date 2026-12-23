// Captain Yip and her river pike (rules: one/m12/yip.ts). She strikes as the spear man does (long.ts); what is hers is how she waits. The hands say it first: they
// open and slide together on the shaft, the point sinks, and her right foot, the back one, turns out. Then she is a door that swings, and he goes through it.
import type { Blow } from '../../hero/anim/blows';
import { key } from './key';
import { LONG } from './long';

const OFF = [0, 0, 0.3] as const;
/** the foot that tells: out behind her, its toe turned to the side */
const OUT: Blow['steps'] = [{ foot: 'R', from: 0, to: 0.02, at: [-0.2, -0.3, -1.35], lift: 0 }, { foot: 'L', from: 0, to: 0.02, at: [0.1, 0.24, 0.05], lift: 0 }];
export const YIP_CLIPS = {
  /** with all her weight, the only one that can be turned against her: the pike goes up over her shoulder with its point down at him, she stands on her back leg, and then she falls into it */
  yip_long: {
    both: 0.42, round: true,
    keys: [
      key(0, [-74, -18, 0.34], [6, 4], 90, [-42, -24, 8, 0], [-0.02, 0.15, 0], OFF),
      key(0.2, [-92, 6, 0.38], [4, -2], 90, [-50, -30, 0, -2], [-0.14, 0.1, -0.02], OFF),
      key(0.45, [-108, 30, 0.44], [2, -9], 90, [-56, -36, -8, -5], [-0.26, 0.09, -0.03], OFF),
      key(0.8, [-110, 32, 0.45], [1, -10], 90, [-57, -38, -10, -6], [-0.29, 0.1, -0.03], OFF),
      key(0.91, [-74, 20, 0.4], [1, -7], 90, [-32, -18, 14, -2], [0.12, 0.17, 0], OFF),
      key(1, [-22, 4, 0.46], [0, -2], 90, [0, 6, 36, 0], [0.56, 0.32, 0.01], OFF),
      key(1.4, [-18, 5, 0.47], [0, -4], 90, [2, 8, 38, 0], [0.62, 0.38, 0.01], OFF),
      key(2, [-22, 4, 0.45], [0, -4], 90, [-2, 4, 36, 0], [0.58, 0.38, 0.01], OFF),
      key(2.55, [-58, -14, 0.34], [4, 2], 90, [-26, -10, 22, 0], [0.16, 0.24, 0], OFF),
      key(3, [-74, -18, 0.34], [6, 4], 90, [-42, -24, 8, 0], [-0.02, 0.15, 0], OFF),
    ],
    steps: [{ foot: 'L', from: 0.3, to: 0.94, at: [0.12, 0.92, 0], lift: 0.16 }, { foot: 'R', from: 0.68, to: 1.1, at: [-0.17, -0.24, -0.5], near: 0.36, drag: true }, { foot: 'L', from: 2.3, to: 2.65, at: 'home', lift: 0.06 }, { foot: 'R', from: 2.6, to: 2.97, at: 'home', lift: 0.05 }],
  },
  /** he is past the point: the shaft's other end puts him back. The spear man's, but her front wrist stays straight on it */
  yip_shaft: { ...LONG.spear_shaft, round: 'in' },
  /** the point on him, both fists shut on the shaft */
  yip_points: { both: 0.42, round: 'in', keys: [key(0, [-74, -18, 0.34], [6, 4], 90, [-42, -24, 8, 0], [-0.02, 0.15, 0], OFF), key(1.5, [-75, -19, 0.34], [5, 3], 90, [-42, -24, 9, 0], [-0.02, 0.165, 0], OFF), key(3, [-74, -18, 0.34], [6, 4], 90, [-42, -24, 8, 0], [-0.02, 0.15, 0], OFF)], steps: [], loop: 2.6 },
  /** "Push harder": the hands together and high, the pike slack across her, her hips already on their way round */
  yip_gives: { both: 0.13, keys: [key(0, [-34, -4, 0.42], [58, -30], 90, [-50, -14, -4, 3], [-0.12, 0.2, -0.03], OFF), key(1.5, [-33, -3, 0.43], [60, -32], 90, [-52, -15, -5, 3], [-0.13, 0.21, -0.03], OFF), key(3, [-34, -4, 0.42], [58, -30], 90, [-50, -14, -4, 3], [-0.12, 0.2, -0.03], OFF)], steps: OUT, loop: 2.4 },
  /** the pike has gone wide, and she has to fetch it back */
  yip_open: { both: 0.42, keys: [key(0, [-62, -30, 0.4], [-62, -24], 90, [-34, -30, 20, -3], [0.06, 0.2, -0.02], OFF), key(1.5, [-64, -32, 0.4], [-66, -26], 90, [-35, -32, 22, -3], [0.06, 0.215, -0.02], OFF), key(3, [-62, -30, 0.4], [-62, -24], 90, [-34, -30, 20, -3], [0.06, 0.2, -0.02], OFF)], steps: [], loop: 1.1 },
  /** all her weight is on the point, and the point is held */
  yip_pushes: { both: 0.42, round: 'in', keys: [key(0, [-24, -2, 0.43], [0, 2], 90, [-6, 4, 28, 0], [0.42, 0.26, 0.01], OFF), key(1.5, [-22, -1, 0.44], [1, 2], 90, [-5, 5, 30, 0], [0.45, 0.28, 0.01], OFF), key(3, [-24, -2, 0.43], [0, 2], 90, [-6, 4, 28, 0], [0.42, 0.26, 0.01], OFF)], steps: [{ foot: 'L', from: 0, to: 0.02, at: [0.12, 0.8, 0], lift: 0 }, { foot: 'R', from: 0, to: 0.02, at: [-0.17, -0.3, -0.5], lift: 0 }], loop: 0.6 },
  /** half round on her own thrust, bent over where it went */
  yip_turned: { both: 0.42, round: 'in', keys: [key(0, [-12, -28, 0.44], [-8, -27], 90, [8, 10, 42, 3], [0.24, 0.28, 0.02], OFF), key(1.5, [-14, -30, 0.43], [-10, -29], 90, [6, 8, 45, 2], [0.23, 0.3, 0.02], OFF), key(3, [-12, -28, 0.44], [-8, -27], 90, [8, 10, 42, 3], [0.24, 0.28, 0.02], OFF)], steps: [], loop: 1.4 },
  /** the second time it puts her on one knee, leaning on the shaft */
  yip_knee: { both: 0.3, keys: [key(0, [-30, 2, 0.4], [10, 82], 90, [-14, -8, 26, 0], [0.04, 0.46, 0], OFF), key(1.5, [-30, 0, 0.4], [10, 82], 90, [-14, -8, 29, 0], [0.04, 0.475, 0], OFF), key(3, [-30, 2, 0.4], [10, 82], 90, [-14, -8, 26, 0], [0.04, 0.46, 0], OFF)], steps: [{ foot: 'L', from: 0, to: 0.02, at: [0.14, 0.36, 0.05], lift: 0 }, { foot: 'R', from: 0, to: 0.02, at: [-0.12, -0.42, -0.1], lift: 0 }], loop: 1.8 },
} as const satisfies Readonly<Record<string, Blow & { loop?: number }>>;

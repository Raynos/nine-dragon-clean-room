// Yeung (rules: foes/bosses/yeung.ts). Sixty-three, and he has carried trays all his life: his back is straight, his feet hardly leave the floor, and his left hand with the cup
// stays where it is before his breast whatever the rest of him does. So his arm does all of it, long and without haste, and the sword is told from six metres off by where it goes:
//   long: slowly up over the right shoulder and down across him.   turn: flat, from far out on the right.   free: no more than a wrist, for tea that was spilt.
//   the three: both hands now, and quick: from over the shoulder, back from the left hip, and straight down.
import type { Blow } from '../../hero/anim/blows';
import { key } from './key';

/** the cup: left, up, ahead, in the chest's own space. Everybody else's left hand swings; his does not */
const CUP = [0.17, -0.12, 0.37] as const, BOTH = [0, 0, 0.3] as const;
const REST = [[-54, -44, 0.46], [-20, -34], 84, [-10, -14, 2, 0], [0, 0.03, 0], CUP] as const, HOLDS = [[-20, -24, 0.4], [-4, 30], 86, [-8, -8, 7, 0], [0, 0.07, 0], BOTH] as const;
/** the right foot goes in under it, the left one is drawn after him, never lifted */
const goes = (far: number, wide = -0.13): Blow['steps'] => [{ foot: 'R', from: 0.56, to: 0.94, at: [wide, far, -0.05], lift: 0.03 }, { foot: 'L', from: 0.62, to: 1.45, at: [0.16, -0.26, 0.45], near: 0.34, drag: true }, { foot: 'R', from: 2.2, to: 2.55, at: 'home', lift: 0.03 }, { foot: 'L', from: 2.52, to: 2.97, at: 'home', lift: 0.03 }];
const loop = (keys: Blow['keys'], secs: number, more: Partial<Blow> = {}): Blow & { loop: number } => ({ keys, steps: [], loop: secs, free: 'fist', ...more });

export const YEUNG_CLIPS = {
  yeung_cup: loop([key(0, ...REST), key(1.5, [-54, -45, 0.46], [-20, -36], 84, [-10, -14, 3, 0], [0, 0.038, 0], CUP), key(3, ...REST)], 5),
  /** a long cut that has all the time in the world: whoever dashes from it has spilt */
  yeung_long: {
    free: 'fist',
    keys: [
      key(0, ...REST),
      key(0.2, [-84, 4, 0.42], [-70, 58], 50, [-18, -24, 0, 0], [-0.03, 0.05, -0.02], CUP),
      key(0.45, [-98, 34, 0.5], [-122, 62], 30, [-26, -34, -3, -1], [-0.08, 0.06, -0.03], CUP),
      key(0.8, [-99, 38, 0.52], [-128, 60], 28, [-28, -37, -4, -1], [-0.1, 0.07, -0.03], CUP),
      key(0.91, [-58, 24, 0.56], [-62, 36], 30, [-6, -14, 5, 0], [0.08, 0.13, 0], CUP),
      key(1, [-16, 6, 0.6], [-2, 6], 34, [12, 12, 13, 0], [0.24, 0.16, 0.01], CUP),
      key(1.4, [22, -10, 0.52], [54, -16], 34, [18, 22, 14, 1], [0.26, 0.18, 0.02], CUP),
      key(2, [36, -18, 0.46], [80, -20], 40, [18, 26, 13, 1], [0.24, 0.17, 0.02], CUP),
      key(2.6, [-20, -34, 0.44], [14, -20], 66, [0, 0, 7, 0], [0.1, 0.1, 0], CUP),
      key(3, ...REST),
    ],
    steps: goes(0.5),
  },
  /** from the side, flat, while he walks round him the other way */
  yeung_turn: {
    free: 'fist',
    keys: [
      key(0, ...REST),
      key(0.2, [-88, -8, 0.46], [-92, 4], 20, [-20, -24, 2, 0], [-0.03, 0.06, 0.02], CUP),
      key(0.45, [-116, 4, 0.54], [-144, 8], 4, [-32, -40, 2, 1], [-0.07, 0.09, 0.03], CUP),
      key(0.8, [-118, 5, 0.55], [-148, 8], 2, [-34, -43, 2, 1], [-0.08, 0.1, 0.03], CUP),
      key(0.91, [-66, 7, 0.58], [-76, 7], 2, [-10, -16, 7, 0], [0.07, 0.14, 0], CUP),
      key(1, [-14, 7, 0.6], [-2, 4], 4, [12, 12, 12, -1], [0.22, 0.17, -0.02], CUP),
      key(1.4, [26, 4, 0.52], [52, 0], 6, [20, 26, 12, -1], [0.24, 0.18, -0.03], CUP),
      key(2, [40, 0, 0.46], [80, -4], 10, [20, 30, 10, -1], [0.22, 0.17, -0.02], CUP),
      key(2.6, [-22, -30, 0.44], [10, -20], 60, [0, 0, 6, 0], [0.1, 0.1, 0], CUP),
      key(3, ...REST),
    ],
    steps: goes(0.46, -0.16),
  },
  /** for the spilt tea: his arm is up already, and it is one short step */
  yeung_free: {
    free: 'fist',
    keys: [
      key(0, ...REST),
      key(0.2, [-48, -4, 0.38], [-22, 50], 86, [-14, -18, 2, 0], [-0.02, 0.05, 0], CUP),
      key(0.45, [-38, 26, 0.42], [-12, 104], 90, [-16, -22, -2, 0], [-0.07, 0.05, 0], CUP),
      key(0.8, [-37, 29, 0.43], [-12, 112], 90, [-17, -24, -3, 0], [-0.09, 0.06, 0], CUP),
      key(0.91, [-22, 22, 0.55], [-2, 62], 90, [0, -4, 8, 0], [0.12, 0.13, 0], CUP),
      key(1, [-10, 6, 0.62], [0, 6], 90, [10, 8, 17, 0], [0.3, 0.19, 0], CUP),
      key(1.4, [-8, -4, 0.6], [0, -4], 80, [12, 10, 18, 0], [0.3, 0.2, 0], CUP),
      key(2, [-10, -8, 0.56], [0, -8], 76, [12, 10, 16, 0], [0.28, 0.19, 0], CUP),
      key(2.6, [-34, -30, 0.44], [-8, -20], 80, [0, -2, 7, 0], [0.1, 0.1, 0], CUP),
      key(3, ...REST),
    ],
    steps: goes(0.62),
  },
  /** his cup stands on the table: the grip lies in both hands, the point as high as the other one's eyes */
  yeung_both: loop([key(0, ...HOLDS), key(1.5, [-20, -25, 0.4], [-4, 28], 86, [-8, -8, 8, 0], [0, 0.08, 0], BOTH), key(3, ...HOLDS)], 2.4, { both: -0.1, free: undefined }),
  yeung_first: {
    both: -0.1,
    keys: [
      key(0, ...HOLDS),
      key(0.2, [-50, 22, 0.4], [-38, 76], 60, [-18, -18, 0, 0], [-0.04, 0.07, -0.02], BOTH),
      key(0.45, [-60, 52, 0.46], [-90, 88], 44, [-28, -30, -4, -2], [-0.1, 0.09, -0.03], BOTH),
      key(0.8, [-61, 55, 0.47], [-98, 86], 42, [-30, -33, -5, -2], [-0.12, 0.1, -0.03], BOTH),
      key(0.91, [-36, 34, 0.54], [-40, 50], 40, [-8, -10, 10, 0], [0.1, 0.17, 0], BOTH),
      key(1, [-10, 7, 0.58], [0, 5], 40, [10, 10, 22, 0], [0.28, 0.23, 0.01], BOTH),
      key(1.4, [18, -14, 0.52], [38, -18], 42, [18, 20, 26, 1], [0.3, 0.26, 0.02], BOTH),
      key(2, [26, -20, 0.48], [56, -20], 46, [18, 22, 24, 1], [0.28, 0.25, 0.02], BOTH),
      key(2.6, [0, -24, 0.42], [12, 10], 70, [2, 2, 14, 0], [0.12, 0.15, 0.01], BOTH),
      key(3, ...HOLDS),
    ],
    steps: goes(0.5),
  },
  /** and back again from the left hip, where the first one ended */
  yeung_second: {
    both: -0.1,
    keys: [
      key(0, ...HOLDS),
      key(0.2, [24, -8, 0.42], [66, 10], 40, [16, 20, 10, 0], [0, 0.12, 0.02], BOTH),
      key(0.45, [44, 0, 0.42], [112, 20], 6, [28, 36, 8, 0], [-0.06, 0.13, 0.03], BOTH),
      key(0.8, [46, 1, 0.42], [118, 21], 4, [30, 39, 8, 0], [-0.08, 0.14, 0.03], BOTH),
      key(0.91, [20, 7, 0.52], [54, 12], 2, [8, 12, 14, 0], [0.09, 0.18, 0], BOTH),
      key(1, [-8, 7, 0.58], [2, 4], 4, [-10, -10, 19, 0], [0.24, 0.21, -0.01], BOTH),
      key(1.4, [-34, 4, 0.52], [-42, 4], 6, [-18, -22, 20, 1], [0.26, 0.22, -0.02], BOTH),
      key(2, [-42, 2, 0.48], [-58, 8], 10, [-20, -26, 17, 1], [0.24, 0.21, -0.02], BOTH),
      key(2.6, [-28, -20, 0.42], [-16, 26], 66, [-12, -12, 11, 0], [0.1, 0.13, 0], BOTH),
      key(3, ...HOLDS),
    ],
    steps: goes(0.52),
  },
  /** the last of the three, straight down: his heels come off the floor for the first time */
  yeung_third: {
    both: -0.1,
    keys: [
      key(0, ...HOLDS),
      key(0.2, [-22, 28, 0.4], [-4, 86], 90, [-12, -8, 2, 0], [-0.05, 0.05, 0], BOTH),
      key(0.45, [-9, 74, 0.5], [-1, 146], 90, [-8, -8, -9, 0], [-0.13, 0.01, 0], BOTH),
      key(0.8, [-8, 77, 0.51], [-1, 156], 90, [-8, -8, -12, 0], [-0.16, 0.01, 0], BOTH),
      key(0.91, [-7, 56, 0.55], [0, 88], 90, [-2, -2, 13, 0], [0.12, 0.16, 0], BOTH),
      key(1, [-6, 8, 0.58], [0, 4], 90, [4, 4, 31, 0], [0.3, 0.26, 0], BOTH),
      key(1.4, [-4, -20, 0.54], [0, -16], 60, [6, 6, 40, 0], [0.32, 0.32, 0], BOTH),
      key(2, [-4, -22, 0.52], [0, -15], 56, [6, 6, 38, 0], [0.31, 0.31, 0], BOTH),
      key(2.6, [-16, -24, 0.42], [-3, 16], 76, [-4, -2, 20, 0], [0.14, 0.18, 0], BOTH),
      key(3, ...HOLDS),
    ],
    steps: goes(0.56),
  },
  /** the tea is at the lip: he looks at nothing else, the cup held out and the sword forgotten beside his knee */
  yeung_open: loop([
    key(0, [-62, -62, 0.5], [-30, -60], 84, [6, 10, 13, 0], [0.02, 0.09, 0], [0.14, -0.06, 0.46]), key(1.5, [-62, -63, 0.5], [-30, -62], 84, [4, 8, 14, 1], [0.02, 0.1, 0], [0.11, -0.06, 0.46]), key(3, [-62, -62, 0.5], [-30, -60], 84, [6, 10, 13, 0], [0.02, 0.09, 0], [0.14, -0.06, 0.46]),
  ], 1.3),
  /** the three are over, and he is not as young as they were */
  yeung_spent: loop([
    key(0, [-24, -44, 0.44], [-6, -36], 80, [-4, -4, 24, 0], [0.05, 0.16, 0], BOTH), key(1.5, [-24, -46, 0.44], [-6, -40], 80, [-4, -4, 28, 0], [0.05, 0.18, 0], BOTH), key(3, [-24, -44, 0.44], [-6, -36], 80, [-4, -4, 24, 0], [0.05, 0.16, 0], BOTH),
  ], 1.1, { both: -0.1, free: undefined }),
  /** he bows, not very low, and the sword is behind him */
  yeung_done: loop([
    key(0, [-120, -54, 0.44], [-150, -50], 84, [0, 0, 20, 0], [-0.04, 0.03, 0], CUP), key(1.5, [-120, -54, 0.44], [-150, -50], 84, [0, 0, 22, 0], [-0.04, 0.03, 0], CUP), key(3, [-120, -54, 0.44], [-150, -50], 84, [0, 0, 20, 0], [-0.04, 0.03, 0], CUP),
  ], 5),
} satisfies Readonly<Record<string, Blow>>;

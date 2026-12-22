// How the lessons look on him: blows in the one clip format (hero/anim/blows.ts), and two that are held and not struck, the
// slide and the planted blade. 0 to 1 is the wind-up, 1 the hit, 1 to 2 the strike going through, 2 to 3 the recovery.
import type { Blow, BlowKey } from '../hero/anim/blows';

const key = (t: number, hand: BlowKey['hand'], blade: BlowKey['blade'], roll: number, trunk: BlowKey['trunk'], hips: BlowKey['hips'], off: BlowKey['off']): BlowKey => ({ t, hand, blade, roll, trunk, hips, off });
const REST = [[-42, -34, 0.42], [-6, -12], 80, [-6, -10, 5, 0], [0, 0.05, 0], [0.24, -0.26, 0.2]] as const;
const HOME: Blow['steps'] = [{ foot: 'R', from: 2.3, to: 2.68, at: 'home', lift: 0.09 }, { foot: 'L', from: 2.62, to: 2.97, at: 'home', lift: 0.08 }];

export const CLIPS = {
  /** The Inch: no wind-up to see. The point goes first, and the whole of him after it, down into the longest lunge he has; then back */
  inch: {
    keys: [
      key(0, ...REST),
      key(0.4, [-60, -14, 0.4], [-8, 2], 90, [-22, -26, 14, 0], [0.12, 0.14, 0], [0.2, 0, 0.34]),
      key(1, [-6, 8, 0.7], [0, 0], 90, [34, 44, 40, 0], [0.7, 0.36, 0.02], [0.42, 0.1, -0.36]),
      key(1.5, [-5, 9, 0.71], [0, 0], 90, [36, 46, 44, 0], [0.76, 0.42, 0.02], [0.42, 0.14, -0.42]),
      key(2.05, [-7, 8, 0.69], [0, 0], 90, [34, 43, 40, 0], [0.7, 0.4, 0.02], [0.42, 0.08, -0.36]),
      key(2.5, [-34, -14, 0.5], [-3, -2], 88, [10, 12, 18, 0], [0.24, 0.2, 0], [0.32, -0.12, 0.05]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'R', from: 0.05, to: 0.98, at: [-0.06, 1.24, 0], lift: 0.06 }, { foot: 'L', from: 0.35, to: 1.1, at: [0.12, 0.06, 0.9], lift: 0.02 }, ...HOME],
    free: 'sword',
  },
  /** The Wrap: from the parry his blade goes over theirs and round under it, and he sits down on it */
  wrap: {
    keys: [
      key(0, [-10, 16, 0.5], [30, 52], 60, [6, 8, 6, 0], [0.04, 0.08, 0], [0.18, -0.02, 0.44]),
      key(0.45, [14, 22, 0.52], [62, 34], 40, [16, 22, 8, 1], [0.12, 0.08, 0.02], [0.2, 0.02, 0.42]),
      key(1, [4, 2, 0.56], [-12, 14], 110, [4, 6, 20, 0], [0.24, 0.22, 0], [0.12, -0.14, 0.46]),
      key(1.4, [-16, -16, 0.54], [-26, 4], 150, [-8, -10, 24, -2], [0.22, 0.32, -0.02], [0.04, -0.2, 0.46]),
      key(2, [-20, -20, 0.52], [-24, 2], 160, [-10, -12, 24, -2], [0.2, 0.34, -0.02], [0.02, -0.22, 0.45]),
      key(2.6, [-34, -26, 0.46], [-12, -4], 110, [-7, -10, 14, -1], [0.1, 0.18, 0], [0.14, -0.24, 0.32]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'R', from: 0.1, to: 0.95, at: [-0.16, 0.5, -0.1], lift: 0.06, near: 0.1 }, ...HOME],
    free: 'open',
  },
  /** The False Cut: out of the raised heavy blow the wrist turns over, and it comes flat from his left */
  false: {
    keys: [
      key(0, [-100, 6, 0.46], [-120, 26], 16, [-34, -48, 0, -2], [-0.1, 0.03, -0.03], [0.08, 0.04, 0.42]),
      key(0.4, [-20, 34, 0.42], [70, 58], 90, [0, 4, 4, 0], [0.04, 0.06, 0], [0.2, 0.02, 0.34]),
      key(0.72, [58, 16, 0.46], [104, 12], 172, [22, 34, 12, 0], [0.12, 0.12, 0.02], [0.3, -0.04, 0.16]),
      key(1, [2, 10, 0.61], [6, 5], 184, [-6, -8, 27, 2], [0.3, 0.18, -0.02], [0.4, -0.02, 0.02]),
      key(1.35, [-46, 9, 0.62], [-58, 3], 186, [-22, -34, 31, 3], [0.33, 0.23, -0.03], [0.46, 0.04, -0.08]),
      key(2, [-82, 10, 0.56], [-112, 5], 183, [-29, -47, 31, 2], [0.32, 0.26, -0.03], [0.45, 0.05, -0.12]),
      key(2.55, [-72, -8, 0.5], [-82, 2], 140, [-20, -34, 21, 1], [0.15, 0.19, -0.01], [0.34, -0.1, 0.08]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'L', from: 0.1, to: 0.96, at: [0.15, 0.62, 0.1], lift: 0.08 }, { foot: 'L', from: 2.3, to: 2.68, at: 'home', lift: 0.08 }, { foot: 'R', from: 2.62, to: 2.97, at: 'home', lift: 0.09 }],
    free: 'sword',
  },
  /** The Slide, held by how far through it he is: down by 1, under it to 2, and up out of it. Leading foot out, the other under him, the blade laid back out of the way */
  slide: {
    keys: [
      key(0, ...REST),
      key(0.5, [-70, -30, 0.46], [-120, -4], 90, [-10, -12, -12, 0], [0.02, 0.3, 0], [0.3, -0.1, 0.1]),
      key(1, [-96, -16, 0.5], [-158, 2], 90, [-16, -14, -44, 0], [-0.08, 0.6, 0.04], [0.46, -0.1, -0.24]),
      key(1.9, [-98, -14, 0.5], [-160, 4], 90, [-16, -14, -47, 0], [-0.08, 0.62, 0.04], [0.48, -0.12, -0.28]),
      key(2.45, [-84, -20, 0.46], [-110, 0], 90, [-10, -14, -4, 0], [0.06, 0.4, 0], [0.34, -0.16, 0.06]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'R', from: 0, to: 0.8, at: [-0.04, 0.82, 0], lift: 0.03 }, { foot: 'L', from: 0.05, to: 0.9, at: [0.24, 0.16, 0.7], lift: 0.03 }, { foot: 'L', from: 2, to: 2.55, at: 'home', lift: 0.05 }, { foot: 'R', from: 2.3, to: 2.95, at: 'home', lift: 0.05 }],
    free: 'open',
  },
  /** The planted blade. 1: he stands behind it, both hands to it. To 1.6: a blow has met it, and he gives with the knees and not the feet. 2: he listens, head down, the point low */
  stop: {
    keys: [
      key(0, ...REST),
      key(0.6, [0, 0, 0.46], [16, 60], 90, [8, 10, 8, 0], [0, 0.12, 0], [0.04, -0.12, 0.42]),
      key(1, [4, 4, 0.48], [12, 72], 90, [10, 14, 10, 0], [0.02, 0.18, 0], [-0.02, -0.02, 0.46]),
      key(1.6, [6, 10, 0.36], [24, 66], 90, [2, 4, 0, 0], [-0.12, 0.3, 0], [-0.02, 0.02, 0.36]),
      key(2, [-20, -30, 0.42], [-10, -48], 90, [4, 4, 14, 0], [0, 0.16, 0], [0.02, -0.26, 0.36]),
      key(3, [-20, -30, 0.42], [-10, -48], 90, [4, 4, 14, 0], [0, 0.16, 0], [0.02, -0.26, 0.36]),
    ],
    steps: [{ foot: 'R', from: 0, to: 0.8, at: [-0.18, 0.3, -0.1], lift: 0.05, near: 0.1 }, { foot: 'L', from: 0.2, to: 0.95, at: [0.18, -0.26, 0.7], lift: 0.05, near: 0.1 }],
    free: 'fist',
  },
} as const satisfies Record<string, Blow>;
export type MoveClip = keyof typeof CLIPS;
/** which of them each move of a lesson's is */
export const CLIP_OF: Readonly<Record<string, MoveClip>> = { inch: 'inch', wrap: 'wrap', 'false cut': 'false', change: 'false' };

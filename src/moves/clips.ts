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
  /** The Short: the blade goes back over his shoulder out of the way, and the pommel goes in, with his weight on it */
  short: {
    keys: [
      key(0, ...REST),
      key(0.5, [-34, -4, 0.34], [-150, 34], 90, [-10, -12, 0, 0], [0.02, 0.1, 0], [0.2, -0.17, 0.27]),
      key(1, [2, 8, 0.6], [-166, 36], 90, [16, 22, 16, 0], [0.28, 0.14, 0], [0.18, -0.13, 0.29]),
      key(1.6, [6, 8, 0.62], [-164, 34], 90, [20, 28, 18, 0], [0.34, 0.16, 0], [0.18, -0.12, 0.26]),
      key(2.4, [-24, -18, 0.48], [-70, 14], 86, [6, 6, 8, 0], [0.12, 0.1, 0], [0.24, -0.22, 0.22]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'R', from: 0.1, to: 0.96, at: [-0.14, 0.46, 0], lift: 0.05 }, ...HOME],
    free: 'open',
  },
  /** The Joint: short, and up: in under the arm, where no plate goes */
  joint: {
    keys: [
      key(0, ...REST),
      key(0.5, [-44, -46, 0.36], [-10, 10], 90, [-12, -15, 10, 0], [0.12, 0.13, 0], [0.19, -0.14, 0.31]),
      key(1, [-4, 0, 0.66], [0, 16], 90, [24, 30, 12, 0], [0.38, 0.14, 0], [0.23, -0.08, 0.22]),
      key(1.6, [-3, 6, 0.67], [0, 20], 90, [26, 34, 10, 0], [0.46, 0.1, 0], [0.32, -0.02, 0.02]),
      key(2.4, [-32, -20, 0.5], [-4, 0], 86, [8, 8, 10, 0], [0.18, 0.12, 0], [0.3, -0.18, 0.08]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'R', from: 0.08, to: 0.96, at: [-0.1, 0.78, 0], lift: 0.06 }, ...HOME],
    free: 'sword',
  },
  /** The Yoke: his arm goes out straight and stays out, and all of him goes round under it on short steps */
  yoke: {
    keys: [
      key(0, ...REST),
      key(0.5, [-84, 4, 0.5], [-112, 4], 176, [-26, -34, 6, 0], [-0.02, 0.18, 0], [0.16, 0, 0.36]),
      key(1, [-34, 6, 0.68], [-34, 2], 178, [0, -6, 8, 0], [0.04, 0.22, 0], [0.5, 0.02, 0]),
      key(1.6, [-22, 6, 0.69], [-20, 2], 178, [6, 6, 8, 0], [0.06, 0.24, 0], [0.52, 0.04, -0.08]),
      key(2.1, [6, 2, 0.66], [22, 0], 178, [12, 18, 10, 0], [0.06, 0.2, 0], [0.48, 0.02, -0.12]),
      key(2.6, [-30, -20, 0.5], [0, -6], 120, [2, 2, 8, 0], [0.02, 0.1, 0], [0.32, -0.14, 0.1]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'R', from: 0.3, to: 0.9, at: [-0.2, 0.2, 0], lift: 0.05 }, { foot: 'L', from: 0.85, to: 1.45, at: [0.2, 0.1, 0.2], lift: 0.05 }, { foot: 'R', from: 1.4, to: 2, at: [-0.2, 0.1, 0], lift: 0.05 }, { foot: 'L', from: 2.1, to: 2.5, at: 'home', lift: 0.06 }, { foot: 'R', from: 2.55, to: 2.95, at: 'home', lift: 0.06 }],
    free: 'open',
  },
  /** The Wedge: both hands to it, low, and he walks it in. At 2 he leans there for as long as he likes */
  wedge: {
    keys: [
      key(0, ...REST),
      key(0.55, [-56, -34, 0.34], [-10, 8], 90, [-22, -26, 8, 0], [-0.04, 0.22, 0], [-0.06, -0.22, 0.34]),
      key(1, [-2, 0, 0.62], [0, 3], 90, [16, 24, 26, 0], [0.5, 0.26, 0], [-0.02, -0.12, 0.5]),
      key(1.5, [-1, 1, 0.6], [0, 4], 90, [18, 26, 32, 0], [0.62, 0.3, 0], [-0.02, -0.1, 0.5]),
      key(2, [-1, 1, 0.58], [0, 4], 90, [18, 26, 34, 0], [0.64, 0.32, 0], [-0.02, -0.1, 0.48]),
      key(2.55, [-30, -16, 0.44], [-4, 0], 88, [4, 4, 14, 0], [0.24, 0.18, 0], [0.12, -0.2, 0.34]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'R', from: 0.1, to: 0.95, at: [-0.12, 0.98, 0], lift: 0.06 }, ...HOME],
    free: 'fist',
  },
  /** The Stoop: 1, the point goes down before him and his heels come up behind; so he stays until he is there */
  stoop: {
    keys: [
      key(0, [-60, 40, 0.5], [-40, 60], 90, [0, 0, 0, 0], [0, 0, 0], [0.2, 0.3, 0.2]),
      key(1, [-6, -26, 0.68], [0, -44], 90, [8, 12, 46, 0], [0.1, 0.1, 0], [-0.02, -0.16, 0.52]),
      key(2, [-4, -28, 0.7], [0, -46], 90, [8, 12, 50, 0], [0.1, 0.12, 0], [-0.02, -0.18, 0.54]),
      key(3, [-10, -44, 0.6], [-4, -40], 90, [4, 8, 44, 0], [0.06, 0.4, 0], [0.04, -0.3, 0.42]),
    ],
    steps: [],
    free: 'fist',
  },
} as const satisfies Record<string, Blow>;
export type MoveClip = keyof typeof CLIPS;
/** which of them each move of a lesson's is */
export const CLIP_OF: Readonly<Record<string, MoveClip>> = { inch: 'inch', wrap: 'wrap', 'false cut': 'false', change: 'false', short: 'short', joint: 'joint', yoke: 'yoke', wedge: 'wedge', tossed: 'false' };
/** and those that the sword has already (hero/anim/blows.ts) */
export const HIS: Readonly<Record<string, 'rise' | 'thrust' | 'back'>> = { rise: 'rise', snuff: 'thrust', relay: 'back' };

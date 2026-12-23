// How she fights, in the one clip format (hero/anim/blows.ts). Everything is done with one straight arm and very little of
// anything else: she stands tall, half turned, and barely moves; only the long thrust has all of her in it. The left arm is
// tied behind the small of her back, so `off` is the same in every key.
import { inChest, pair, type At, type P3 } from '../foes/clips/key';
import { MORE, type Blow, type BlowKey } from '../hero/anim/blows';

const TIED: BlowKey['off'] = [0.03, -0.36, -0.19];
const key = (t: number, hand: BlowKey['hand'], blade: BlowKey['blade'], roll: number, trunk: BlowKey['trunk'], hips: BlowKey['hips']): BlowKey => ({ t, hand, blade, roll, trunk, hips, off: TIED });
/** half turned, her right side to him, and the point of the sword on the ground in front of her foot */
const REST = [[-34, -58, 0.56], [-12, -66], 90, [14, 10, 0, 0], [0, 0.02, 0]] as const;
/** the right foot leads; the left is behind and turned out */
const STAND: Blow['steps'] = [{ foot: 'R', from: 0, to: 0.3, at: [-0.08, 0.2, -0.1], near: 0.1 }, { foot: 'L', from: 0.1, to: 0.45, at: [0.12, -0.2, 0.9], near: 0.12 }];
const step = (far: number, lift = 0.05): Blow['steps'] => [{ foot: 'L', from: 0, to: 0.35, at: [0.12, -0.22, 0.9], near: 0.2 }, { foot: 'R', from: 0.55, to: 0.97, at: [-0.07, far, -0.05], lift }, { foot: 'L', from: 2.1, to: 2.7, at: [0.12, -0.2, 0.9], lift: 0.04 }];
/** her sword goes to where his is, and stops it: 1 to 2 it stays there */
const turn = (hand: BlowKey['hand'], blade: BlowKey['blade'], roll: number, chest: number): Blow => ({
  keys: [key(0, ...REST), key(1, hand, blade, roll, [14 + chest * 0.4, chest, 2, 0], [0.02, 0.04, 0]), key(1.25, [hand[0], hand[1], hand[2] - 0.03], blade, roll, [14 + chest * 0.4, chest, 1, 0], [0, 0.05, 0]), key(2, hand, blade, roll, [14 + chest * 0.4, chest, 2, 0], [0.02, 0.04, 0]), key(3, ...REST)],
  steps: STAND,
});
/** the flat of the blade laid on him: slowly, and no harder than a hand */
const lay = (hand: BlowKey['hand'], blade: BlowKey['blade'], roll: number): Blow => ({
  keys: [key(0, [-8, 6, 0.62], [58, 36], 60, [16, 8, 2, 0], [0.02, 0.04, 0]), key(1, hand, blade, roll, [22, 20, 5, 0], [0.12, 0.05, 0]), key(2, hand, blade, roll, [22, 20, 5, 0], [0.12, 0.05, 0]), key(3, ...REST)],
  steps: STAND,
});

/** How he stands before her between two blows: her size of a fight wants a blade between them, its point at her throat, and his left hand out of the way */
export const HIS_GUARD = 'before her';
const GUARD: Blow = { keys: [0, 3].map((t): BlowKey => ({ t, hand: [-16, -25, 0.47], blade: [7, 31], roll: 90, trunk: [8, 6, 8, 0], hips: [0.02, 0.08, 0], off: [0.25, -0.14, 0.14] })), steps: [], free: 'sword' };

export const ZHEN_CLIPS = {
  /** held: 1 is how she stands between blows */
  'zhen rest': { keys: [key(0, ...REST), key(3, ...REST)], steps: STAND },
  /** from her right, level, at the height of his chest */
  'zhen across': {
    keys: [
      key(0, ...REST),
      key(0.3, [-64, -20, 0.54], [-50, 4], 60, [2, -14, 0, 0], [-0.03, 0.02, 0]),
      key(0.62, [-98, 16, 0.5], [-124, 30], 14, [-16, -34, -2, 0], [-0.06, 0.03, 0]),
      key(0.8, [-66, 14, 0.58], [-78, 20], 8, [-4, -18, 3, 0], [0.06, 0.06, 0]),
      key(1, [-12, 7, 0.68], [-2, 5], 4, [16, 12, 9, 0], [0.18, 0.1, 0]),
      key(1.5, [34, 2, 0.66], [52, 0], 2, [26, 30, 10, 0], [0.2, 0.12, 0]),
      key(2.1, [48, -4, 0.62], [74, -8], 6, [28, 34, 8, 0], [0.18, 0.1, 0]),
      key(2.6, [12, -40, 0.57], [30, -46], 50, [20, 20, 2, 0], [0.06, 0.05, 0]),
      key(3, ...REST),
    ], steps: step(0.5),
  },
  /** and back again from her left */
  'zhen back': {
    keys: [
      key(0, ...REST),
      key(0.3, [16, -26, 0.54], [50, -8], 120, [22, 22, 0, 0], [-0.02, 0.02, 0]),
      key(0.62, [58, 14, 0.5], [112, 22], 172, [32, 44, 0, 0], [-0.05, 0.04, 0]),
      key(0.8, [40, 12, 0.58], [72, 16], 178, [22, 28, 4, 0], [0.06, 0.06, 0]),
      key(1, [-6, 8, 0.68], [2, 5], 182, [4, 0, 9, 0], [0.18, 0.1, 0]),
      key(1.5, [-54, 6, 0.67], [-56, 2], 184, [-8, -22, 8, 0], [0.2, 0.11, 0]),
      key(2.1, [-68, 2, 0.64], [-78, -4], 180, [-10, -28, 6, 0], [0.17, 0.09, 0]),
      key(2.6, [-52, -38, 0.58], [-40, -44], 120, [4, -8, 2, 0], [0.06, 0.04, 0]),
      key(3, ...REST),
    ], steps: step(0.5),
  },
  /** straight up off the ground in front of him: from the rest there is hardly a wind-up to it but the point going up behind her */
  'zhen rising': {
    keys: [
      key(0, ...REST),
      key(0.3, [-44, -46, 0.54], [-40, -36], 270, [6, 0, 2, 0], [-0.02, 0.04, 0]),
      key(0.64, [-86, -46, 0.56], [-112, -24], 270, [-12, -26, 5, 0], [-0.04, 0.09, 0]),
      key(0.82, [-52, -44, 0.6], [-46, -40], 270, [2, -8, 6, 0], [0.06, 0.09, 0]),
      key(1, [-12, -8, 0.68], [-2, 10], 270, [18, 12, 3, 0], [0.18, 0.05, 0]),
      key(1.5, [2, 42, 0.64], [8, 70], 270, [24, 22, -6, 0], [0.18, 0.02, 0]),
      key(2.1, [4, 50, 0.6], [14, 84], 262, [24, 24, -7, 0], [0.15, 0.02, 0]),
      key(2.6, [-16, -20, 0.56], [0, -10], 160, [18, 14, 0, 0], [0.05, 0.03, 0]),
      key(3, ...REST),
    ], steps: step(0.42),
  },
  /** right round to somebody at her back: her shoulder goes, then her hips, and the sword comes last, low */
  'zhen round': {
    keys: [
      key(0, ...REST),
      key(0.35, [20, -30, 0.5], [70, -20], 130, [26, 30, 6, 0], [-0.02, 0.1, 0]),
      key(0.7, [62, -8, 0.46], [122, 4], 172, [36, 50, 8, 0], [-0.02, 0.16, 0]),
      key(0.86, [34, -6, 0.58], [60, 0], 180, [18, 24, 10, 0], [0.04, 0.17, 0]),
      key(1, [-10, -4, 0.68], [0, -4], 184, [2, -4, 12, 0], [0.12, 0.17, 0]),
      key(1.5, [-62, -2, 0.67], [-66, -6], 186, [-12, -28, 12, 0], [0.12, 0.16, 0]),
      key(2.1, [-74, -8, 0.64], [-84, -12], 180, [-14, -32, 8, 0], [0.1, 0.12, 0]),
      key(2.6, [-54, -40, 0.58], [-40, -46], 120, [2, -8, 3, 0], [0.04, 0.06, 0]),
      key(3, ...REST),
    ], steps: [{ foot: 'R', from: 0.1, to: 0.6, at: [-0.05, 0.1, -0.3], lift: 0.04 }, { foot: 'L', from: 0.62, to: 0.98, at: [0.2, -0.15, 1], lift: 0.04 }, { foot: 'R', from: 2.1, to: 2.6, at: [-0.08, 0.2, -0.1], lift: 0.04 }],
  },
  /** the one she puts all of herself into: the arm folds, the back heel lifts, then down into the longest lunge she has with the arm and the sword one line */
  'zhen long': {
    keys: [
      key(0, ...REST),
      key(0.25, [-70, -24, 0.46], [-20, 0], 90, [4, -10, -2, 0], [-0.05, 0.03, 0]),
      key(0.6, [-112, 2, 0.38], [-4, 3], 90, [-14, -34, -4, 0], [-0.12, 0.06, 0]),
      key(0.8, [-84, 6, 0.46], [-1, 2], 90, [2, -10, 8, 0], [0.2, 0.18, 0]),
      key(1, [-14, 10, 0.7], [0, 0], 90, [34, 30, 27, 0], [0.52, 0.34, 0]),
      key(1.4, [-10, 11, 0.71], [0, -1], 90, [38, 36, 32, 0], [0.58, 0.4, 0]),
      key(2.15, [-10, 11, 0.71], [0, -1], 90, [38, 36, 32, 0], [0.57, 0.4, 0]),
      key(2.6, [-26, -34, 0.56], [-8, -38], 90, [22, 16, 10, 0], [0.18, 0.14, 0]),
      key(3, ...REST),
    ],
    steps: [{ foot: 'L', from: 0, to: 0.3, at: [0.12, -0.24, 0.9], near: 0.2 }, { foot: 'R', from: 0.56, to: 0.98, at: [-0.05, 1.0, 0], lift: 0.07 }, { foot: 'R', from: 2.2, to: 2.75, at: [-0.08, 0.2, -0.1], lift: 0.06 }],
  },
  'zhen turns': turn([-8, 6, 0.68], [62, 34], 60, 6),
  'zhen turns left': turn([42, 6, 0.64], [104, 22], 60, 34),
  'zhen turns right': turn([-58, 4, 0.68], [6, 40], 120, -18),
  'zhen touch 1': lay([-4, 13, 0.68], [10, 9], 90),
  'zhen touch 2': lay([-16, -10, 0.68], [-4, -12], 90),
  'zhen touch 3': lay([-10, 4, 0.66], [2, 0], 90),
  /** three clean ones, and she stops; the sword goes up in front of her and rolls from flat to edge */
  'zhen rolls': {
    keys: [
      key(0, ...REST), key(0.4, [-24, -12, 0.5], [-14, 62], 90, [12, 6, 0, 0], [0, 0.01, 0]), key(1, [-22, -10, 0.5], [-12, 70], 90, [12, 6, 0, 0], [0, 0.01, 0]),
      key(1.6, [-22, -10, 0.5], [-12, 70], 0, [12, 6, 0, 0], [0, 0.01, 0]), key(2.2, [-22, -10, 0.5], [-12, 70], 0, [12, 6, 0, 0], [0, 0.01, 0]), key(3, ...REST),
    ], steps: STAND,
  },
} as const satisfies Record<string, Blow>;
export type ZhenClip = keyof typeof ZHEN_CLIPS;
/** Blade against blade, and neither gives: 1 to 2 goes round and round (over 1.6 s), the two of them pushing and shivering. They stand LOCK.apart from middle to middle, and
 * the blades cross half way between them, a hand above the guards */
export const LOCK = { apart: 1.26, round: 1.6 } as const;
/** the push goes to and fro between them once a round, and the arms shiver on top of it, about five times a second and never twice alike */
const PARTS = 16, gives = (i: number): number => 0.8 * Math.sin((i / PARTS) * 2 * Math.PI) + 0.3 * Math.sin((i / PARTS) * 4 * Math.PI), shivers = (i: number): number => (i % PARTS ? (i % 2 ? 1 : -1) * (0.55 + 0.45 * Math.sin(i * 2.4)) : 0);
function locked(right: P3, to: P3, left: P3, trunk: At['trunk'], hips: P3, way: 1 | -1, more: Partial<Blow>, tied = false, roll = 90): Blow {
  const at = (t: number, k: number, shakes: number): At => pair(t, [right[0] + shakes * 0.004, right[1] + shakes * 0.006, right[2] + 0.02 * k * way], [left[0] + shakes * 0.004, left[1] + shakes * 0.006, left[2] + 0.02 * k * way], [trunk[0], trunk[1], trunk[2] + 1.5 * k * way, trunk[3]], [hips[0] + 0.015 * k * way, hips[1], hips[2]], to, roll);
  const keys = inChest([at(0, 0, 0), ...Array.from({ length: PARTS + 1 }, (_, i) => at(1 + i / PARTS, gives(i), shivers(i))), at(3, 0, 0)]);
  return { keys: tied ? keys.map((k) => ({ ...k, off: TIED })) : keys, steps: [{ foot: 'R', from: 0, to: 0.4, at: [-0.1, 0.36, -0.1], near: 0.08 }, { foot: 'L', from: 0.2, to: 0.7, at: [0.14, -0.32, 0.7], near: 0.08 }], loop: LOCK.round, ...more };
}
export const LOCKED = {
  locked: locked([-0.2, -0.03, 0.37], [0.6, 0.72, 0.35], [-0.17, -0.14, 0.32], [16, 14, 24, 0], [0.17, 0.2, 0], 1, { free: 'sword', faces: true }),
  zhen_locked: locked([-0.2, 0.03, 0.37], [0.6, 0.72, 0.35], [0, 0, 0], [16, 14, 20, 0], [0.12, 0.24, 0], -1, { free: 'fist', faces: true }, true),
  zhen_locked_both: locked([-0.2, 0.03, 0.37], [0.6, 0.72, 0.35], [-0.17, -0.08, 0.32], [16, 14, 20, 0], [0.12, 0.24, 0], -1, { free: 'fist', both: -0.1, faces: true }),
} as const satisfies Record<string, Blow>;
/** her clips, where a body looks for them */
export function learn(): void { Object.assign(MORE, ZHEN_CLIPS, LOCKED, { [HIS_GUARD]: GUARD }); }

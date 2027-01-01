// What the two of them do with their swords in the film of the first defeat (scenes/c03.ts), in the one clip format
// (hero/anim/blows.ts). Held things: from 1 to 2 hardly anything moves, however long the scene makes it last.
import { MORE, type Blow, type BlowKey } from '../hero/anim/blows';

const key = (t: number, hand: BlowKey['hand'], blade: BlowKey['blade'], roll: number, trunk: BlowKey['trunk'], hips: BlowKey['hips'], off: BlowKey['off']): BlowKey => ({ t, hand, blade, roll, trunk, hips, off });
/** her left hand, tied behind the small of her back */
const TIED: BlowKey['off'] = [0.03, -0.36, -0.19];
const his = (t: number, hand: BlowKey['hand'], blade: BlowKey['blade'], roll: number, trunk: BlowKey['trunk'], hips: BlowKey['hips'], off: BlowKey['off'] = [0.3, -0.2, 0.1]): BlowKey => key(t, hand, blade, roll, trunk, hips, off);
const hers = (t: number, hand: BlowKey['hand'], blade: BlowKey['blade'], roll: number, trunk: BlowKey['trunk'], hips: BlowKey['hips']): BlowKey => key(t, hand, blade, roll, trunk, hips, TIED);

/** both hands on it, all of him behind it */
const PUSH = [[4, -4, 0.5], [16, 50], 40, [4, 6, 26, 0], [0.24, 0.2, 0.02]] as const;
/** one arm, straight, and nothing else */
const HOLDS = [[-2, 1, 0.66], [12, 52], 40, [16, 12, 2, 0], [0.04, 0.05, 0]] as const;
/** her point before his throat */
const POINT = [[-7, -2, 0.67], [0, -1], 90, [18, 14, 3, 0], [0.08, 0.06, 0]] as const;
/** and at the ground, as she stands when she waits */
const LOW = [[-34, -58, 0.56], [-12, -66], 90, [14, 10, 0, 0], [0, 0.02, 0]] as const;
/** his sword hangs; he has forgotten it */
const HANGS = [[-40, -52, 0.52], [-14, -46], 80, [-6, -8, 3, 0], [-0.03, 0.05, 0]] as const;
const LUNGE: Blow['steps'] = [{ foot: 'R', from: 0, to: 0.3, at: [-0.12, 0.46, 0], near: 0.1 }, { foot: 'L', from: 0.1, to: 0.6, at: [0.17, -0.42, 0.55], near: 0.12 }];
const TALL: Blow['steps'] = [{ foot: 'R', from: 0, to: 0.3, at: [-0.08, 0.2, -0.1], near: 0.1 }, { foot: 'L', from: 0.1, to: 0.45, at: [0.12, -0.2, 0.9], near: 0.12 }];

export const DEFEAT = {
  'c3 push': { keys: [his(0, ...PUSH), his(1, ...PUSH), his(1.5, [4, -2, 0.51], [16, 52], 40, [6, 8, 29, 0], [0.27, 0.23, 0.02]), his(2, [5, -3, 0.51], [17, 51], 40, [3, 5, 30, 1], [0.28, 0.25, 0.02]), his(3, ...HANGS)], steps: LUNGE, both: -0.1 },
  'c3 holds': { keys: [hers(0, ...HOLDS), hers(1, ...HOLDS), hers(2, ...HOLDS), hers(3, ...HOLDS)], steps: TALL },
  /** one turn of the wrist: his blade goes past her, and hers has gone round it and through the brim of his hat */
  'c3 wrist': {
    keys: [
      hers(0, ...HOLDS), hers(0.45, [-4, 5, 0.62], [38, 60], 10, [16, 10, 0, 0], [0.03, 0.05, 0]), hers(0.75, [-10, 12, 0.62], [-52, 46], 0, [14, 4, 0, 0], [0.04, 0.05, 0]),
      // Drop the point to horizontal. Keep the last two centimetres
      // beyond the thread at the centre of the cut, clear of his face.
      hers(.96, [-8.5, 13.8, .58], [-4.8, .27], 8, [16, 12, 3, 0], [.08, .06, 0]),
      hers(1, [-8, 13.75, .58], [-2.5, -.05], 8, [16, 12, 3, 0], [.08, .06, 0]),
      hers(1.04, [-7, 13.68, .58], [-.1, -.42], 8, [16, 12, 3, 0], [.08, .06, 0]),
      hers(1.5, [6, 11, 0.67], [40, 18], 0, [18, 18, 3, 0], [0.08, 0.06, 0]), hers(2, [6, 8, 0.64], [44, 10], 20, [18, 18, 3, 0], [0.07, 0.06, 0]), hers(3, ...POINT),
    ], steps: TALL,
  },
  /** what he pushed against is gone */
  'c3 thrown': { keys: [his(0, ...PUSH), his(0.5, [-24, -22, 0.52], [-30, 0], 60, [-8, -10, 16, -3], [0.14, 0.16, 0]), his(1, [-46, -40, 0.5], [-34, -34], 80, [-14, -14, 1, 0], [-0.05, 0.05, 0]), his(2, ...HANGS), his(3, ...HANGS)], steps: [{ foot: 'R', from: 0.3, to: 0.8, at: [-0.12, 0.1, 0], lift: 0.05 }, { foot: 'L', from: 0.5, to: 1, at: [0.14, -0.22, 0.5], lift: 0.05 }] },
  'c3 hangs': { keys: [his(0, ...HANGS), his(1, ...HANGS), his(2, ...HANGS), his(3, ...HANGS)], steps: [] },
  /** 0 to 1: there it is; 1 to 2 it stays; 2 to 3 she lowers it */
  'c3 point': { keys: [hers(0, ...POINT), hers(1, ...POINT), hers(2, ...POINT), hers(2.5, [-20, -28, 0.6], [-6, -34], 90, [16, 12, 1, 0], [0.03, 0.04, 0]), hers(3, ...LOW)], steps: TALL },
  'c3 low': { keys: [hers(0, ...LOW), hers(1, ...LOW), hers(2, ...LOW), hers(3, ...LOW)], steps: [] },
} as const satisfies Record<string, Blow>;
Object.assign(MORE, DEFEAT);

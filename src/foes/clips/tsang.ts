// Tsang, the boxer of Station Road (rules: foes/bosses/tsang.ts). Left foot and left glove ahead, the right one by his jaw. Every
// punch comes from the floor: the rear heel, the hips, the shoulder, and the other glove goes home to the chin while it is out.
// Both gloves are written as he faces (left, up, ahead of the middle of his chest; his chin is at 0, 0.3, 0.08), whichever way the chest has turned.
import type { Blow, BlowKey } from '../../hero/anim/blows';
import { facing, inChest, type At, type P3 } from './key';

const k = (t: number, left: P3, right: P3, trunk: At['trunk'], hips: P3): At => ({ t, off: facing(left, trunk), hand: facing(right, trunk), to: [0, 0, 1], trunk, hips });
/** where everything begins and ends: side on, on his toes, looking over the gloves */
const GUARD = [[0.07, 0.25, 0.38], [-0.07, 0.23, 0.2], [-17, -14, 7, 0], [0, 0.07, 0]] as const, guard = (t: number): At => k(t, ...GUARD);
const box = (keys: readonly At[], more: Partial<Blow> = {}): Blow => ({ keys: inChest(keys) as BlowKey[], steps: [], free: 'fist', empty: true, ...more });
/** the front foot goes with the blow, the rear one is drawn after it, and both go home */
const IN: Blow['steps'] = [{ foot: 'L', from: 0.5, to: 0.95, at: [0.13, 0.4, 0], lift: 0.05 }, { foot: 'R', from: 0.6, to: 1, at: [-0.15, -0.26, -0.55], near: 0.32, drag: true }, { foot: 'L', from: 2.3, to: 2.62, at: 'home', lift: 0.05 }, { foot: 'R', from: 2.6, to: 2.95, at: 'home', lift: 0.05 }];

export const TSANG_CLIPS = {
  /** never still: up and down on his toes, the head from side to side, the gloves going a little against each other */
  tsang_guard: box([guard(0), k(0.75, [0.08, 0.23, 0.4], [-0.07, 0.25, 0.19], [-19, -15, 9, 1], [0.012, 0.095, 0.022]), k(1.5, [0.06, 0.26, 0.36], [-0.08, 0.24, 0.21], [-16, -13, 6, 0], [0, 0.055, 0]), k(2.25, [0.07, 0.24, 0.39], [-0.06, 0.25, 0.2], [-14, -12, 9, -1], [0.012, 0.095, -0.022]), guard(3)], { loop: 1.5 }),
  /** the straight left: hardly a wind-up, the glove drops a hand's width and he sits back; then the whole left side is one line */
  tsang_jab: box([guard(0), k(0.45, [0.12, 0.17, 0.3], [-0.06, 0.25, 0.18], [-10, -6, 7, 0], [-0.04, 0.09, -0.02]), k(0.8, [0.13, 0.15, 0.27], [-0.05, 0.27, 0.17], [-7, -3, 7, 0], [-0.055, 0.1, -0.025]), k(1, [0.02, 0.27, 0.68], [-0.05, 0.27, 0.16], [-27, -26, 9, 0], [0.1, 0.09, 0]), k(1.25, [0.02, 0.27, 0.68], [-0.05, 0.27, 0.16], [-28, -28, 9, 0], [0.11, 0.09, 0]), k(1.8, [0.06, 0.25, 0.45], [-0.06, 0.25, 0.18], [-20, -18, 8, 0], [0.05, 0.08, 0]), guard(3)], { steps: IN }),
  /** the straight right: he loads the rear leg and the shoulder goes back; the heel turns out and the hips throw it */
  tsang_cross: box([guard(0), k(0.45, [0.07, 0.26, 0.42], [-0.14, 0.2, 0.12], [-28, -26, 5, 0], [-0.07, 0.11, -0.035]), k(0.8, [0.07, 0.27, 0.42], [-0.16, 0.19, 0.08], [-34, -32, 4, -1], [-0.09, 0.13, -0.045]), k(1, [0.09, 0.27, 0.18], [0, 0.26, 0.7], [24, 28, 12, 1], [0.15, 0.11, 0.03]), k(1.3, [0.09, 0.27, 0.17], [0.03, 0.24, 0.68], [28, 32, 14, 1], [0.17, 0.12, 0.035]), k(2, [0.08, 0.26, 0.24], [-0.03, 0.22, 0.42], [10, 12, 11, 0], [0.1, 0.1, 0.015]), guard(3)], { steps: IN }),
  /** to the body: he goes under your guard first, over his left knee, and the elbow stays bent; it comes round into the ribs */
  tsang_body: box([guard(0), k(0.4, [0.14, 0.08, 0.28], [-0.06, 0.26, 0.18], [6, 6, 18, 3], [0.02, 0.17, 0.05]), k(0.8, [0.3, -0.08, 0.14], [-0.05, 0.27, 0.17], [22, 24, 24, 5], [-0.01, 0.23, 0.065]), k(1, [0.06, -0.1, 0.45], [-0.05, 0.27, 0.17], [-16, -20, 25, -2], [0.13, 0.22, 0]), k(1.35, [-0.14, -0.06, 0.4], [-0.05, 0.27, 0.16], [-30, -34, 23, -4], [0.13, 0.2, -0.02]), k(2, [0, 0.1, 0.38], [-0.06, 0.26, 0.18], [-24, -22, 16, -1], [0.07, 0.14, 0]), guard(3)], { steps: IN }),
  /** with his back in the ropes: both gloves over the top one (1.25 m over the canvas), and it gives */
  tsang_lean: box([k(0, [0.44, 0.17, -0.06], [-0.44, 0.17, -0.06], [-6, -6, -9, 0], [-0.1, 0.05, 0]), k(1.4, [0.44, 0.17, -0.08], [-0.44, 0.17, -0.08], [-8, -8, -14, 0], [-0.15, 0.07, 0]), k(3, [0.44, 0.17, -0.06], [-0.44, 0.17, -0.06], [-6, -6, -9, 0], [-0.1, 0.05, 0])], { loop: 1.1 }),
  /** off them again, twice as far as his arm: they throw him, and the right goes ahead of the rest */
  tsang_spring: box([k(0, [0.44, 0.17, -0.08], [-0.44, 0.17, -0.08], [-8, -8, -13, 0], [-0.14, 0.07, 0]), k(0.45, [0.38, 0.17, 0.02], [-0.42, 0.17, -0.1], [-16, -16, -19, 0], [-0.19, 0.11, 0]), k(0.8, [0.12, 0.25, 0.32], [-0.2, 0.18, 0.06], [-32, -32, 4, 0], [-0.04, 0.14, -0.02]), k(1, [0.12, 0.25, 0.14], [0, 0.24, 0.72], [27, 32, 22, 1], [0.24, 0.16, 0.02]), k(1.4, [0.14, 0.22, 0.1], [0.05, 0.18, 0.68], [32, 36, 27, 2], [0.26, 0.2, 0.03]), k(2.1, [0.1, 0.24, 0.24], [0, 0.18, 0.42], [14, 14, 18, 1], [0.14, 0.15, 0.02]), guard(3)], { steps: [{ foot: 'L', from: 0.4, to: 0.94, at: [0.14, 0.52, 0], lift: 0.09 }, { foot: 'R', from: 0.6, to: 1, at: [-0.16, -0.3, -0.6], near: 0.36, drag: true }, { foot: 'L', from: 2.3, to: 2.62, at: 'home', lift: 0.05 }, { foot: 'R', from: 2.6, to: 2.95, at: 'home', lift: 0.05 }] }),
  /** up from the floor: his knees bend, the glove goes down beside the right one, and for a moment he looks up at you; then all of him stands up under it */
  tsang_rise: box([guard(0), k(0.35, [0.09, 0.24, 0.32], [-0.2, -0.08, 0.16], [-24, -22, 16, -3], [0, 0.18, -0.045]), k(0.8, [0.1, 0.25, 0.28], [-0.24, -0.36, 0.08], [-34, -36, 24, -6], [-0.03, 0.31, -0.07]), k(0.92, [0.1, 0.25, 0.24], [-0.17, -0.26, 0.32], [-6, -8, 18, -3], [0.07, 0.24, -0.03]), k(1, [0.1, 0.25, 0.2], [-0.02, 0.24, 0.46], [18, 20, 0, 0], [0.14, 0.07, 0.01]), k(1.3, [0.11, 0.24, 0.16], [0.04, 0.55, 0.3], [30, 36, -10, 2], [0.15, -0.005, 0.03]), k(2, [0.1, 0.24, 0.24], [0.02, 0.4, 0.28], [18, 20, -3, 1], [0.08, 0.04, 0.01]), guard(3)], { steps: IN }),
  /** air: the gloves hang by his thighs and his back goes with every breath */
  tsang_spent: box([k(0, [0.2, -0.36, 0.2], [-0.2, -0.38, 0.18], [-8, -6, 25, 0], [0, 0.12, 0]), k(1.3, [0.21, -0.31, 0.19], [-0.21, -0.33, 0.17], [-8, -6, 14, 1], [0, 0.08, 0.012]), k(3, [0.2, -0.36, 0.2], [-0.2, -0.38, 0.18], [-8, -6, 25, 0], [0, 0.12, 0])], { loop: 1 }),
  /** between two rounds: in his corner, the elbows on the ropes, one shoulder and the other rolled loose */
  tsang_corner: box([k(0, [0.43, 0.15, -0.03], [-0.43, 0.15, -0.03], [0, 0, -7, 1], [-0.07, 0.03, 0.01]), k(1, [0.43, 0.16, -0.02], [-0.43, 0.14, -0.05], [3, 6, -4, 3], [-0.06, 0.04, 0.02]), k(2, [0.43, 0.14, -0.05], [-0.43, 0.16, -0.02], [-3, -6, -4, -3], [-0.06, 0.04, -0.02]), k(3, [0.43, 0.15, -0.03], [-0.43, 0.15, -0.03], [0, 0, -7, 1], [-0.07, 0.03, 0.01])], { loop: 2.6 }),
  /** it was a real one at last: straight, the gloves down, out of breath and content */
  tsang_done: box([k(0, [0.24, -0.44, 0.08], [-0.24, -0.44, 0.08], [-6, -4, 2, 1], [0, 0.015, 0.02]), k(1.4, [0.24, -0.41, 0.09], [-0.24, -0.41, 0.09], [-6, -2, -3, 1], [0, 0.01, 0.024]), k(3, [0.24, -0.44, 0.08], [-0.24, -0.44, 0.08], [-6, -4, 2, 1], [0, 0.015, 0.02])], { loop: 2.4 }),
} as const satisfies Record<string, Blow>;

const BLOW: Readonly<Record<string, keyof typeof TSANG_CLIPS>> = { jab: 'tsang_jab', cross: 'tsang_cross', body: 'tsang_body', spring: 'tsang_spring', rise: 'tsang_rise' };
const STANDS: Readonly<Record<string, keyof typeof TSANG_CLIPS>> = { guard: 'tsang_guard', spent: 'tsang_spent', lean: 'tsang_lean', corner: 'tsang_corner', done: 'tsang_done' };
/** which clip a blow of his is, and how he stands */
export const tsangBlow = (id: string): keyof typeof TSANG_CLIPS | null => BLOW[id] ?? null;
export const tsangStands = (stance: string | undefined): keyof typeof TSANG_CLIPS => STANDS[stance ?? ''] ?? 'tsang_guard';
/** counted to nine: how long before that he begins to get up (s) */
export const COUNTED = { of: 9, gets: 1.7 } as const;

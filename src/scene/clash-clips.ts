// What a blade does when it meets another one, for scenes: the clips of hero/anim/blows.ts end in a man, not in steel. Up to the
// hit an attack is the very one the game has; after it the blade springs back, where the game's goes on through him.
import { BLOWS, MORE, type Blow, type BlowKey } from '../hero/anim/blows';

const key = (t: number, hand: BlowKey['hand'], blade: BlowKey['blade'], roll: number, trunk: BlowKey['trunk'], hips: BlowKey['hips'], off: BlowKey['off']): BlowKey => ({ t, hand, blade, roll, trunk, hips, off });
/** the game's own blow as far as the hit, and then this */
const met = (b: Blow, after: BlowKey[]): Blow => ({ ...b, keys: [...b.keys.filter((k) => k.t <= 1), ...after, b.keys[b.keys.length - 1]] });

/** her hand behind her back, where it is tied */
const TIED = [0.05, -0.3, -0.17] as const;

export const CLASH = {
  /** his cut, stopped: it is thrown back up the way it came, and he keeps it between them */
  'cut met': met(BLOWS.cut, [
    key(1.12, [-26, 14, 0.57], [-12, 16], 34, [12, 15, 26, 1], [0.23, 0.26, 0.01], [0.35, -0.14, 0.04]),
    key(1.45, [-46, 20, 0.5], [-34, 44], 36, [-4, -8, 14, 0], [0.13, 0.21, 0], [0.28, -0.12, 0.16]),
    key(2, [-48, 8, 0.45], [-22, 34], 50, [-10, -14, 8, 0], [0.05, 0.16, 0], [0.24, -0.16, 0.24]),
  ]),
  /** Zhen, with one hand: the blade stands up across herself, takes it near the guard, and turns it out past her shoulder. She hardly moves */
  parry: {
    keys: [
      key(0, [-30, -30, 0.42], [-4, 2], 80, [-8, -12, 2, 0], [0, 0.03, 0], TIED),
      key(0.5, [-12, -16, 0.4], [-14, 48], 60, [-8, -10, 1, 0], [-0.02, 0.05, 0], TIED),
      key(0.8, [8, -20, 0.42], [-8, 66], 40, [2, 2, 2, 0], [0, 0.07, 0.01], TIED),
      key(1, [20, -20, 0.46], [4, 68], 30, [8, 12, 4, 0], [0.02, 0.08, 0.02], TIED),
      key(1.3, [30, -14, 0.5], [16, 58], 24, [13, 20, 5, 0], [0.04, 0.09, 0.02], TIED),
      key(1.7, [22, -6, 0.5], [4, 30], 50, [8, 10, 5, 0], [0.05, 0.09, 0.01], TIED),
      // and there is her point, before his throat
      key(2.2, [-4, 4, 0.54], [0, 6], 86, [-2, -4, 6, 0], [0.07, 0.08, 0], TIED),
      key(3, [-14, 0, 0.5], [0, 4], 86, [-6, -10, 4, 0], [0.04, 0.05, 0], TIED),
    ],
    steps: [],
    free: 'fist',
  },
} as const satisfies Record<string, Blow>;
export type ClashName = keyof typeof CLASH;
/** where the animator looks a clip up by its name */
export const nameOf = (c: ClashName): string => `clash ${c}`;
for (const [name, b] of Object.entries(CLASH)) MORE[nameOf(name as ClashName)] = b;
/** Ren Tao's cut on Zhen's parry: how far apart they stand (m), how far she is to his left, and how long each clip winds up, goes on and rests (s) */
export const CROSS = {
  gap: 1.8, x: 0.1,
  tao: { clip: 'cut met', parts: [0.42, 0.3, 0.7] },
  zhen: { clip: 'parry', parts: [0.42, 0.4, 0.8] },
} as const satisfies { gap: number; x: number; tao: Side; zhen: Side };
interface Side { clip: ClashName; parts: readonly [number, number, number] }

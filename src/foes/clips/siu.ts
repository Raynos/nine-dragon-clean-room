// Siu of the Kite Roofs (rules: one/m16/siu.ts). Twenty, thin, quick, and he shows off: whatever he means to do with his two hooks can be read from the far end of a
// ridge, against a low sun. So no two of his stands have the same outline: shut before his breast he is as narrow as a post, open he is as wide as his arms, and
// crossed before his face he is a gate on two spread legs.
// A kite man's hook in either hand (foes/bosses/siu-body.ts). In his stands both are held by plain fists (`empty`); in the two cuts the right one leads with its edge.
import type { Blow } from '../../hero/anim/blows';
import { inChest, pair, type At } from './key';

const closed = (t: number, d = 0): At => pair(t, [-0.06, -0.17 + d, 0.42], [0.07, -0.14 + d, 0.4], [-14, -10, 17, 0], [0, 0.15 - d, 0]);
const wide = (t: number, d = 0): At => pair(t, [-0.72, 0.17 + d, 0.1], [0.72, 0.17 + d, 0.1], [0, 0, -9, 0], [0.04, 0.02 - d, 0]);
const gate = (t: number, d = 0): At => pair(t, [0.2, 0.3 + d, 0.3], [-0.2, 0.33 + d, 0.24], [0, 0, 7, 0], [0, 0.17 - d, 0]);
const spent = (t: number, x: number, d = 0): At => pair(t, [0.02 + x, -0.4 + d, 0.3], [0.3 + x, -0.3 + d, 0.2], [20, 16, 36, 7], [0.05, 0.17 - d, 0.05 + x]);
const tucked = (t: number, d = 0): At => pair(t, [-0.56, 0.42 + d, 0.2], [0.54, -0.04 - d, 0.26], [14, 12, 40, 5], [0.04, 0.46 - d, 0.02]);
const perched = (t: number, d = 0): At => pair(t, [-0.52, -0.1 + d, 0.12], [0.52, -0.1 + d, 0.12], [0, 0, 32, 0], [0, 0.52 - d, 0]);
const FISTS = { empty: true, free: 'fist' } as const;
const loop = (keys: readonly At[], secs: number, more: Partial<Blow> = {}): Blow & { loop: number } => ({ ...FISTS, rooted: true, keys: inChest(keys), steps: [], loop: secs, ...more });

export const SIU_CLIPS = {
  /** shut: both fists together before his breastbone, the elbows in, one shoulder first */
  siu_closed: loop([closed(0), closed(1.5, -0.014), closed(3)], 1.6, { rooted: undefined, elbows: [0.55, -0.8, 0.1] }),
  /** "well, come on": the arms as wide as they go, and nothing at all before his chest */
  siu_open: loop([wide(0), wide(0.8, 0.02), wide(1.5, -0.02), wide(2.2, 0.02), wide(3)], 2.4, { elbows: [0.2, -1, -0.2] }),
  /** the arms crossed high before his face, a hook standing out over either shoulder, and the elbows out: nothing comes past here */
  siu_crossed: loop([gate(0), gate(1.5, -0.01), gate(3)], 2.6, { elbows: [0.9, -0.35, 0.25] }),
  /** his own swing has taken him along */
  siu_opened: loop([spent(0, 0), spent(0.9, 0.05, -0.02), spent(1.9, -0.05, -0.01), spent(3, 0)], 0.95),
  /** over your head: his knees drawn up under him, his chest tipped towards you, and one hook reaching up */
  siu_leaps: loop([tucked(0), tucked(1.5, 0.04), tucked(3)], 0.85, { elbows: [0.3, -0.9, -0.2] }),
  /** both feet on the top of a post, folded up small, his arms over his knees and a hook standing up on either side, and he looks down */
  siu_perches: loop([perched(0), perched(1.5, -0.012), perched(3)], 1.8, { elbows: [0.2, -1, -0.2] }),
  /** from wide on his right the edge comes shut on you, and he goes with it into the next */
  siu_snap: {
    free: 'fist',
    keys: inChest([
      closed(0), pair(0.2, [-0.44, 0.06, 0.12], [0.16, -0.14, 0.36], [-28, -20, 10, -2], [-0.05, 0.15, -0.03], [-0.5, 0.85, 0.1], 60), pair(0.45, [-0.54, 0.14, -0.16], [0.17, -0.14, 0.36], [-40, -34, 6, -4], [-0.12, 0.17, -0.05], [-0.72, 0.62, -0.32], 40),
      pair(0.8, [-0.55, 0.15, -0.2], [0.17, -0.14, 0.36], [-43, -38, 5, -4], [-0.14, 0.19, -0.05], [-0.74, 0.58, -0.36], 36), pair(0.91, [-0.46, 0.08, 0.28], [0.32, -0.22, 0.28], [-10, -14, 16, -1], [0.1, 0.2, 0], [-0.7, 0.24, 0.68], 20),
      pair(1, [-0.08, 0, 0.64], [0.38, -0.26, 0.2], [16, 12, 25, 1], [0.3, 0.22, 0.02], [0.14, 0.05, 0.99], 10), pair(1.4, [0.32, -0.06, 0.4], [0.38, -0.3, 0.14], [32, 34, 26, 2], [0.24, 0.24, 0.03], [0.95, 0.05, 0.3], 5),
      pair(2, [0.36, -0.06, 0.32], [0.38, -0.3, 0.14], [35, 38, 25, 2], [0.22, 0.24, 0.03], [0.98, 0.1, 0.14], 5), closed(3),
    ]),
    steps: [{ foot: 'R', from: 0.6, to: 0.95, at: [-0.13, 0.48, -0.05], lift: 0.06 }, { foot: 'L', from: 0.66, to: 1, at: [0.17, -0.28, 0.5], near: 0.34, drag: true }, { foot: 'R', from: 2.3, to: 2.7, at: 'home', lift: 0.05 }, { foot: 'L', from: 2.6, to: 2.95, at: 'home', lift: 0.04 }],
  },
  /** the same edge back again from his left, wider, and this one he can't hold */
  siu_back: {
    free: 'fist',
    keys: inChest([
      pair(0, [0.34, -0.06, 0.34], [0.38, -0.3, 0.14], [34, 36, 25, 2], [0.2, 0.24, 0.03], [0.97, 0.08, 0.2], 5), pair(0.3, [0.36, 0.06, 0.2], [0.38, -0.3, 0.16], [38, 42, 18, 0], [0.08, 0.2, 0.04], [0.8, 0.5, -0.3], 60), pair(0.45, [0.36, 0.1, 0.17], [0.38, -0.3, 0.16], [39, 44, 16, -1], [0.05, 0.2, 0.04], [0.72, 0.56, -0.4], 110),
      pair(0.8, [0.36, 0.11, 0.15], [0.38, -0.3, 0.16], [40, 45, 15, -1], [0.03, 0.21, 0.04], [0.7, 0.56, -0.44], 120), pair(0.91, [0.24, 0.06, 0.42], [0.42, -0.26, 0.14], [16, 20, 20, 0], [0.16, 0.21, 0.02], [0.72, 0.2, 0.66], 150),
      pair(1, [-0.1, 0.02, 0.66], [0.4, -0.04, 0], [-10, -12, 27, 2], [0.35, 0.23, 0], [-0.1, 0.02, 1], 170), pair(1.4, [-0.52, 0, 0.36], [0.44, 0, 0.04], [-26, -36, 31, 4], [0.33, 0.27, -0.03], [-0.8, 0.06, 0.6], 140),
      pair(2, [-0.58, -0.08, 0.14], [0.44, -0.02, 0.1], [-32, -42, 32, 5], [0.3, 0.27, -0.04], [-0.95, 0.05, 0.3], 130), closed(3),
    ]),
    steps: [{ foot: 'L', from: 0.5, to: 0.94, at: [0.15, 0.5, 0], lift: 0.06 }, { foot: 'R', from: 0.6, to: 1, at: [-0.17, -0.28, -0.5], near: 0.36, drag: true }, { foot: 'L', from: 2.35, to: 2.7, at: 'home', lift: 0.05 }, { foot: 'R', from: 2.64, to: 2.96, at: 'home', lift: 0.04 }],
  },
  /** crouched on the post the whole time; then off it, both hooks over his head, and down with them where you stand */
  siu_fall: {
    ...FISTS, elbows: [0.35, -0.8, 0.4],
    keys: inChest([
      perched(0), perched(0.4, -0.01), pair(0.72, [-0.26, -0.1, 0.44], [0.26, -0.1, 0.44], [0, 0, 54, 0], [0, 0.55, 0]), pair(0.8, [-0.22, 0.5, 0.42], [0.22, 0.5, 0.42], [0, 0, 16, 0], [0.02, 0.3, 0]), pair(0.9, [-0.2, 0.64, 0.36], [0.2, 0.64, 0.36], [0, 0, 2, 0], [0, 0.12, 0]),
      pair(1, [-0.2, -0.14, 0.52], [0.2, -0.14, 0.52], [0, 0, 38, 0], [0.04, 0.34, 0]), pair(1.4, [-0.17, -0.34, 0.34], [0.17, -0.34, 0.34], [0, 0, 46, 0], [0.02, 0.44, 0]), pair(2, [-0.17, -0.32, 0.4], [0.17, -0.32, 0.4], [0, 0, 40, 0], [0.02, 0.36, 0]), closed(3),
    ]),
    steps: [{ foot: 'L', from: 0.8, to: 0.985, at: [0.18, 0.14, 0.35], lift: 0.14, near: -1 }, { foot: 'R', from: 0.8, to: 0.99, at: [-0.18, -0.06, -0.35], lift: 0.18, near: -1 }],
  },
} satisfies Readonly<Record<string, Blow & { loop?: number }>>;

// Chow (rules: foes/bosses/chow.ts). Fifty-five, small, and she has never swung anything: in an aisle one metre forty wide nobody can. So her fists stay at her own
// collar and her elbows do the work, one after the other, out of the hips: where one of them ends the other is wound up already, and she walks on while it goes round.
// A bed-iron in either fist lies back along the forearm (foes/bosses/chow-body.ts); both hands are plain fists here, and `blade` says nothing.
import type { Blow } from '../../hero/anim/blows';
import { facing, inChest, type At, type P3 } from './key';

/** both fists as she faces (left, up, ahead of the middle of her chest) */
const at = (t: number, right: P3, left: P3, trunk: At['trunk'], hips: P3): At => ({ t, hand: facing(right, trunk), to: [0, 1, 0], trunk, hips, off: facing(left, trunk) });
/** the same in the chest's own space: fists that turn with her */
const own = (t: number, right: P3, left: P3, trunk: At['trunk'], hips: P3): At => ({ t, hand: right, to: [0, 1, 0], trunk, hips, off: left });
/** the other way round: what her right did, her left does */
const turned = ({ t, hand: [x, y, z], trunk: [h, c, b, l], hips: [f, d, s], off }: At): At => ({ t, hand: [-off![0], off![1], off![2]], to: [0, 1, 0], trunk: [-h, -c, b, -l], hips: [f, d, -s], off: [-x, y, z] });
const FISTS = { empty: true, free: 'fist' } as const;
const guard = (t: number, d = 0): At => own(t, [-0.1, 0.1 + d, 0.27], [0.1, 0.13 + d, 0.29], [-7, -5, 18, 0], [0, 0.09 - d, 0]);
const low = (t: number, d = 0): At => own(t, [-0.23, -0.36 + d, 0.13], [0.23, -0.35 + d, 0.15], [-3, -2, 9, 0], [0, 0.03 - d, 0]);
const spent = (t: number, d = 0): At => own(t, [-0.17, -0.38 + d, 0.27], [0.17, -0.37 + d, 0.28], [3, 2, 40, 2], [-0.08, 0.16 - d, 0.02]);
const beaten = (t: number, d = 0): At => own(t, [-0.2, -0.42 + d, 0.09], [0.2, -0.42 + d, 0.09], [0, 0, 20, 2], [0, 0.05 - d, 0.01]);
const loop = (keys: readonly At[], secs: number, more: Partial<Blow> = {}): Blow & { loop: number } => ({ ...FISTS, keys: inChest(keys), steps: [], loop: secs, ...more });

/** a tick on the bedpost out to her right, and the iron goes up from there, far back behind her shoulder, with her other fist down at her hip: one arm up, one down, and she
 * as tall as she gets. Then the fist straight out of that with the whole small woman behind it */
const POST = [
  guard(0),
  at(0.16, [-0.52, 0.24, 0.12], [0.26, -0.12, 0.2], [-12, -12, 6, -5], [-0.02, 0.05, -0.03]),
  at(0.45, [-0.44, 0.52, -0.16], [0.36, -0.34, 0.1], [-22, -20, -2, -8], [-0.07, 0.02, -0.05]),
  at(0.8, [-0.42, 0.55, -0.2], [0.37, -0.35, 0.1], [-25, -23, -3, -9], [-0.09, 0.03, -0.05]),
  at(0.91, [-0.26, 0.36, 0.28], [0.3, -0.24, 0.12], [2, -4, 12, -2], [0.05, 0.12, -0.01]),
  at(1, [-0.02, 0.1, 0.52], [0.24, -0.12, 0.12], [20, 18, 24, 1], [0.14, 0.14, 0.01]),
  at(1.4, [0.04, 0, 0.48], [0.22, -0.08, 0.12], [26, 25, 28, 2], [0.13, 0.15, 0.02]),
  at(2, [-0.02, 0.06, 0.36], [0.16, 0.06, 0.2], [18, 14, 22, 0], [0.09, 0.12, 0.01]), guard(3),
];
/** the right elbow, flat round and through him. For that she winds herself up small: down in her knees and half turned from him, the fist at her breastbone and the other
 * hand on it, and the one elbow standing out. The hips carry it */
const ELBOW = [
  own(0, [-0.08, 0.06, 0.2], [0.05, 0.05, 0.24], [-34, -30, 18, -6], [-0.02, 0.18, -0.05]),
  own(0.45, [-0.05, 0.05, 0.2], [0.03, 0.04, 0.24], [-46, -40, 20, -13], [-0.05, 0.24, -0.09]),
  own(0.8, [-0.05, 0.06, 0.2], [0.03, 0.05, 0.24], [-38, -36, 20, -12], [-0.02, 0.23, -0.08]),
  own(1, [0, 0.13, 0.2], [0.07, 0.1, 0.24], [14, 12, 20, 2], [0.11, 0.14, 0.02]),
  own(1.45, [0.03, 0.11, 0.2], [0.1, 0.09, 0.2], [34, 31, 19, 5], [0.08, 0.15, 0.04]),
  own(2, [-0.02, 0.1, 0.23], [0.09, 0.09, 0.24], [20, 16, 19, 2], [0.04, 0.13, 0.02]), guard(3),
];
/** the elbows up and out before her */
const HIGH = [0.75, 0.05, 0.75] as const;

export const CHOW_CLIPS = {
  /** on her guard: small, both forearms upright before her, and the elbows in */
  chow_elbows: loop([guard(0), guard(1.5, -0.014), guard(3)], 1.5, { elbows: [0.35, -0.75, 0.55] }),
  chow_right: { ...FISTS, brief: true, keys: inChest(POST), steps: [{ foot: 'R', from: 0.62, to: 0.96, at: [-0.12, 0.34, 0], lift: 0.05 }, { foot: 'R', from: 2.3, to: 2.8, at: 'home', lift: 0.03 }] },
  chow_left: { ...FISTS, brief: true, keys: inChest(POST.map(turned)), steps: [{ foot: 'L', from: 0.62, to: 0.96, at: [0.12, 0.34, 0], lift: 0.05 }, { foot: 'L', from: 2.3, to: 2.8, at: 'home', lift: 0.03 }] },
  chow_elbow_r: { ...FISTS, brief: true, elbows: HIGH, keys: inChest(ELBOW), steps: [{ foot: 'R', from: 0.12, to: 0.94, at: [-0.13, 0.24, 0], lift: 0.045 }] },
  chow_elbow_l: { ...FISTS, brief: true, elbows: HIGH, keys: inChest(ELBOW.map(turned)), steps: [{ foot: 'L', from: 0.12, to: 0.94, at: [0.13, 0.24, 0], lift: 0.045 }] },
  /** out of the top bunk: behind the curtain until the last third of it; then feet first, the irons over her head, and all of her comes down with them */
  chow_drop: {
    ...FISTS,
    keys: inChest([
      guard(0), at(0.4, [-0.2, 0.36, 0.2], [0.2, 0.36, 0.2], [0, 0, 24, 0], [0, 0.16, 0]), at(0.8, [-0.24, 0.5, 0.1], [0.24, 0.5, 0.1], [0, 0, 4, 0], [-0.02, 0.06, 0]),
      at(0.92, [-0.2, 0.34, 0.34], [0.2, 0.34, 0.34], [0, 0, 18, 0], [0, 0.12, 0]), at(1, [-0.15, -0.06, 0.45], [0.15, -0.06, 0.45], [0, 0, 36, 0], [0.02, 0.3, 0]),
      at(1.4, [-0.15, -0.3, 0.36], [0.15, -0.3, 0.36], [0, 0, 42, 0], [0, 0.38, 0]), at(2, [-0.14, -0.22, 0.34], [0.14, -0.2, 0.34], [0, 0, 36, 0], [0, 0.32, 0]), guard(3),
    ]),
    steps: [{ foot: 'L', from: 0.3, to: 0.93, at: [0.17, 0.1, 0.35], lift: 0.17, near: -1 }, { foot: 'R', from: 0.32, to: 0.94, at: [-0.17, 0.02, -0.35], lift: 0.21, near: -1 }],
  },
  /** hand over hand up through somebody's bunk */
  chow_climbs: loop([at(0, [-0.15, 0.56, 0.3], [0.15, 0.2, 0.36], [4, 6, 10, 5], [0.04, 0.05, 0.02]), at(1.5, [-0.15, 0.2, 0.36], [0.15, 0.56, 0.3], [-4, -6, 10, -5], [0.04, 0.05, -0.02]), at(3, [-0.15, 0.56, 0.3], [0.15, 0.2, 0.36], [4, 6, 10, 5], [0.04, 0.05, 0.02])], 0.6),
  /** the row broken: both irons on her knees, and she has to breathe */
  chow_open: loop([spent(0), spent(1.5, -0.03), spent(3)], 1.1),
  /** on her way to somewhere, or with nobody to hit: the irons hang */
  chow_waits: loop([low(0), low(1.5, -0.01), low(3)], 3),
  chow_done: loop([beaten(0), beaten(1.5, -0.014), beaten(3)], 3.4),
} satisfies Readonly<Record<string, Blow & { loop?: number }>>;

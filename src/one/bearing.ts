// How people stand who do not fight: arms folded, hands behind the back, a hand on the hip, a load in both arms. For the full
// bodies (standing.ts, or any HeroState): one word, and he stands, breathes and walks so. (The light crowd has its own, crowd/poses.ts.)
//   bears(st, 'folded', seed)       each picture, before body.update; null: as he would stand by himself
// Every one goes round in its own time (`loop`), shifts its weight once or twice and looks about; `seed` sets two of them apart.
import { inChest, type At, type P3 } from '../foes/clips/key';
import { MORE, type Blow } from '../hero/anim/blows';
import type { HeroState } from '../hero/state';

/** hands (left, up, forward from the middle of the chest; m), trunk (hips and chest to the left, forward, over to the left; degrees), hips (forward, down, left; m) */
const at = (t: number, hand: P3, off: P3, trunk: At['trunk'], hips: P3 = [0, 0, 0]): At => ({ t, hand, off, to: [0, 0, 1], trunk, hips });
const of = (loop: number, keys: readonly At[], free: Blow['free'] = 'open'): Blow => ({ keys: inChest([...keys, { ...keys[0], t: 3 }]), steps: [], free, empty: true, loop });

const HANG_R: P3 = [-0.235, -0.5, 0.05], HANG_L: P3 = [0.235, -0.5, 0.05];
const BEARINGS = {
  /** nothing in particular: on one leg, on the other, a look over there */
  loose: of(8.5, [at(0, HANG_R, HANG_L, [3, 1, 1, 1], [0, 0.012, 0.035]), at(0.9, HANG_R, [0.235, -0.49, 0.07], [4, 6, 2, 1], [0, 0.014, 0.04]), at(1.4, [-0.23, -0.49, 0.08], HANG_L, [-2, -4, 1, 0], [0, 0.006, -0.005]), at(1.8, HANG_R, HANG_L, [-4, -3, 1, -1], [0, 0.012, -0.036]), at(2.5, HANG_R, [0.24, -0.5, 0.04], [-3, -8, 2, -1], [0, 0.014, -0.038])]),
  /** the right forearm over the left, elbows at his sides */
  folded: { ...of(7.5, [at(0, [0.05, -0.085, 0.185], [-0.05, -0.15, 0.155], [2, 0, 0, 1], [0, 0.012, 0.035]), at(0.9, [0.05, -0.07, 0.19], [-0.05, -0.135, 0.16], [3, 5, -2, 1], [0, 0.012, 0.038]), at(1.6, [0.05, -0.09, 0.185], [-0.05, -0.155, 0.155], [-3, -3, 1, -1], [0, 0.012, -0.034]), at(2.4, [0.05, -0.075, 0.19], [-0.05, -0.14, 0.16], [-3, -7, -1, -1], [0, 0.012, -0.034])]), elbows: [1, -0.4, 0.3] },
  behind: of(9, [at(0, [-0.03, -0.37, -0.17], [0.05, -0.35, -0.19], [0, 0, -2, 0]), at(1, [-0.03, -0.36, -0.17], [0.05, -0.34, -0.19], [2, 7, -3, 0], [0.012, 0, 0.012]), at(1.9, [-0.03, -0.37, -0.17], [0.05, -0.35, -0.19], [-2, -7, -2, 0], [-0.01, 0.004, -0.012])]),
  hip: of(8, [at(0, HANG_R, [0.235, -0.3, 0], [5, -3, 0, -2], [0, 0.012, 0.05]), at(1.1, [-0.23, -0.49, 0.07], [0.235, -0.29, 0], [6, 2, -1, -2], [0, 0.012, 0.052]), at(2, HANG_R, [0.235, -0.3, 0], [4, -8, 1, -1], [0, 0.014, 0.045])]),
  /** his hands one in the other before him: he waits for somebody more important */
  before: of(8, [at(0, [-0.02, -0.39, 0.17], [0.035, -0.4, 0.2], [0, 0, 4, 0], [0, 0.008, 0.01]), at(1.2, [-0.02, -0.38, 0.175], [0.035, -0.39, 0.205], [2, 4, 5, 0], [0, 0.01, 0.025]), at(2.1, [-0.02, -0.39, 0.17], [0.035, -0.4, 0.2], [-2, -4, 4, 0], [0, 0.01, -0.02])]),
  /** a bad arm: the left one hangs, and the right hand holds it by the elbow; he is a little crooked over it */
  nurses: of(8.5, [at(0, [0.17, -0.22, 0.13], [0.2, -0.46, 0.11], [2, 5, 7, 3], [0, 0.004, 0.03]), at(1.1, [0.17, -0.205, 0.135], [0.2, -0.45, 0.115], [3, 8, 9, 4], [0, 0.007, 0.036]), at(2, [0.17, -0.225, 0.13], [0.2, -0.465, 0.11], [-1, 1, 6, 2], [0, 0.003, 0.01])], 'fist'),
  /** a crate or a pot against his belly (middle: 0.34 m before the chest, 0.24 under it): he leans back from it, and hitches it up now and then */
  load: of(5, [at(0, [-0.19, -0.27, 0.3], [0.19, -0.27, 0.3], [0, 0, -7, 0], [0.03, 0.03, 0]), at(1.2, [-0.19, -0.29, 0.3], [0.19, -0.29, 0.3], [1, 1, -5, 1], [0.03, 0.04, 0.015]), at(1.5, [-0.19, -0.23, 0.3], [0.19, -0.23, 0.3], [0, 0, -9, 0], [0.04, 0.015, 0]), at(2.2, [-0.19, -0.27, 0.3], [0.19, -0.27, 0.3], [-1, -1, -7, -1], [0.03, 0.03, -0.012])], 'open'),
  /** a sack on his right shoulder, one hand up to it, the other on his thigh */
  sack: of(5.5, [at(0, [-0.17, 0.26, 0.12], [0.24, -0.46, 0.09], [-3, -4, 9, 3], [0, 0.03, 0.03]), at(1.5, [-0.17, 0.25, 0.12], [0.24, -0.46, 0.1], [-4, -5, 12, 4], [0, 0.045, 0.035])]),
  /** a loudhailer at his mouth in his right hand, the other hand on his belt */
  calls: of(4, [at(0, [-0.06, 0.225, 0.23], [0.235, -0.3, 0.06], [0, 0, 2, 0], [0, 0.008, 0.01]), at(1.3, [-0.05, 0.235, 0.24], [0.235, -0.3, 0.06], [2, 3, 5, 0], [0.01, 0.01, 0.015])]),
  /** the right arm out before him at the height of a shoulder: he takes hold of somebody, or holds something out over him */
  reaches: of(3, [at(0, [-0.07, 0.07, 0.47], [0.24, -0.42, 0.1], [14, 6, 9, 0], [0.05, 0.02, 0.01]), at(1.2, [-0.06, 0.05, 0.45], [0.24, -0.43, 0.11], [11, 4, 7, 0], [0.04, 0.02, 0.015])]),
  /** Ho holds out the bucket by its wire in his left hand. His right indicates the open rim. */
  bucket: of(5, [at(0, [-.17, -.12, .25], [.3, .36, .22], [0, 2, 1, 0]),
    at(.9, [-.055, -.055, .3], [.305, .37, .286], [1, 4, 3, 0]),
    at(1.9, [-.14, -.11, .26], [.3, .355, .22], [0, 2, 2, 0])]),
  /** something small in either hand, close together before his chest, for somebody to look at: a picture, and a match to see it by. He keeps hold of it while he speaks (KEEPS) */
  shows: of(6, [at(0, [-0.17, -0.02, 0.26], [0.05, -0.02, 0.3], [0, 0, 3, 0], [0, 0.008, 0.012]), at(1.4, [-0.17, -0.012, 0.265], [0.05, -0.012, 0.305], [1, 2, 4, 0], [0, 0.01, 0.02])], 'fist'),
  /** over a table, a forearm across what lies open there, so that nobody reads it (middle of the thing: 0.42 m before the chest, 0.37 under it) */
  covers: of(7, [at(0, [-0.2, -0.36, 0.33], [-0.04, -0.33, 0.42], [6, 4, 13, 0], [0, 0.015, 0.01]), at(1.5, [-0.2, -0.355, 0.33], [-0.05, -0.33, 0.425], [7, 6, 15, 0], [0, 0.018, 0.012])], 'fist'),
  /** and writing there, one sign after the other, the left hand on the page */
  writes: of(4.2, [at(0, [-0.05, -0.345, 0.4], [0.13, -0.355, 0.4], [-2, -3, 17, 0], [0, 0.02, 0.01]), at(0.9, [-0.02, -0.34, 0.41], [0.13, -0.355, 0.4], [-1, -2, 18, 0], [0, 0.02, 0.01]), at(1.8, [0.01, -0.345, 0.4], [0.13, -0.355, 0.4], [0, -1, 18, 0], [0, 0.021, 0.01]), at(2.4, [0.02, -0.32, 0.4], [0.13, -0.355, 0.4], [0, -1, 17, 0], [0, 0.02, 0.01])], 'fist'),
} as const satisfies Record<string, Blow>;
export type Bearing = keyof typeof BEARINGS;
for (const [k, b] of Object.entries(BEARINGS)) MORE[`bears ${k}`] = b;

const KEEPS: readonly Bearing[] = ['bucket', 'shows', 'covers', 'writes'];
const LIFE = new WeakMap<HeroState, { phase: number; heat: number }>();
/** whoever has the word needs his hands for it (but for KEEPS), and whoever fights, sits or lies does not stand like this */
export function bears(st: HeroState, how: Bearing | null, seed = 0): void {
  if (!how || st.mode !== 'move' || st.armed || st.action || st.clip || ((st.speak ?? 0) > 0 && !KEEPS.includes(how))) { st.stance = null; st.life = null; return; }
  let life = LIFE.get(st); if (!life) LIFE.set(st, (life = { phase: seed * 1.93, heat: 0 }));
  st.stance = `bears ${how}` as never; st.life = life;
}

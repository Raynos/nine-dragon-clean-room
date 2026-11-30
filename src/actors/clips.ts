// Action clips: hand paths + blade directions (root-local, +Z forward, +X the figure's left; the sword hand is the right, x < 0).
// Events: 'hit' opens the damage window, 'hitEnd' closes it, 'whoosh' cues audio, 'step' a footfall, 'free' frees cancel.
import { B } from './rig';
import type { Clip } from './anim';

const up = true;

// ---------------------------------------------------------------- jian: four-stroke combo + charged thrust
export const JIAN_1: Clip = {
  name: 'jian1', dur: 0.46, commit: 0.24,
  ev: [[0.07, 'whoosh'], [0.09, 'hit'], [0.19, 'hitEnd'], [0.24, 'free']],
  keys: [
    { t: 0, hR: [-0.42, 1.6, -0.12], blade: [-0.35, 0.85, -0.4], b: [[B.chest, 0, -0.5, 0], [B.spine, 0, -0.3, 0], [B.hips, 0, -0.25, 0], [B.thighL, -0.5, 0, 0.1], [B.shinL, 0.5, 0, 0], [B.thighR, 0.3, 0, -0.1], [B.shinR, 0.3, 0, 0], [B.armL, 0.2, 0, 0.5], [B.foreL, -0.9, 0, 0]], hip: [0, -0.06, 0] },
    { t: 0.08, e: 'in', hR: [-0.46, 1.66, -0.16], blade: [-0.3, 0.8, -0.55], b: [[B.chest, 0, -0.62, 0], [B.spine, 0, -0.36, 0]] },
    { t: 0.13, e: 'lin', hR: [-0.1, 1.3, 0.6], blade: [-0.15, 0.3, 1], b: [[B.chest, 0.12, 0.1, 0], [B.spine, 0.1, 0.05, 0], [B.hips, 0, 0.1, 0]], hip: [0, -0.1, 0.06] },
    { t: 0.19, e: 'out', hR: [0.36, 0.92, 0.3], blade: [0.9, -0.3, 0.3], b: [[B.chest, 0.2, 0.62, 0], [B.spine, 0.14, 0.36, 0], [B.hips, 0, 0.3, 0], [B.thighL, -0.75, 0, 0.1], [B.shinL, 0.8, 0, 0], [B.thighR, 0.45, 0, -0.1], [B.shinR, 0.25, 0, 0], [B.armL, 0.5, 0, 0.7]], hip: [0, -0.14, 0.1] },
    { t: 0.46, e: 'io', hR: [0.3, 0.98, 0.26], blade: [0.8, -0.35, 0.2], b: [[B.chest, 0.12, 0.45, 0], [B.spine, 0.08, 0.25, 0]], hip: [0, -0.08, 0.04] },
  ],
};
export const JIAN_2: Clip = {
  name: 'jian2', dur: 0.44, commit: 0.22,
  ev: [[0.06, 'whoosh'], [0.08, 'hit'], [0.18, 'hitEnd'], [0.22, 'free']],
  keys: [
    { t: 0, hR: [0.34, 1.16, 0.22], blade: [0.9, 0.1, -0.25], b: [[B.chest, 0.1, 0.6, 0], [B.spine, 0.05, 0.36, 0], [B.hips, 0, 0.28, 0], [B.thighL, -0.6, 0, 0.1], [B.shinL, 0.7, 0, 0], [B.thighR, 0.4, 0, -0.1], [B.shinR, 0.3, 0, 0], [B.armL, 0.3, 0, 0.6], [B.foreL, -1.0, 0, 0]], hip: [0, -0.1, 0.05] },
    { t: 0.07, e: 'in', hR: [0.38, 1.2, 0.16], blade: [0.9, 0.15, -0.35], b: [[B.chest, 0.1, 0.7, 0]] },
    { t: 0.12, e: 'lin', hR: [0, 1.26, 0.66], blade: [0.1, 0.06, 1], b: [[B.chest, 0.08, 0, 0], [B.spine, 0.05, 0, 0], [B.hips, 0, 0, 0]] },
    { t: 0.18, e: 'out', hR: [-0.58, 1.3, 0.08], blade: [-0.9, 0.12, -0.3], b: [[B.chest, 0.02, -0.7, 0], [B.spine, 0, -0.4, 0], [B.hips, 0, -0.3, 0], [B.thighL, -0.35, 0, 0.14], [B.shinL, 0.45, 0, 0], [B.thighR, -0.3, 0, -0.16], [B.shinR, 0.6, 0, 0], [B.armL, 0.2, 0, 0.9], [B.foreL, -0.5, 0, 0]], hip: [0, -0.1, 0.1] },
    { t: 0.44, e: 'io', hR: [-0.5, 1.22, 0.02], blade: [-0.85, 0.05, -0.4], b: [[B.chest, 0, -0.5, 0], [B.spine, 0, -0.3, 0]], hip: [0, -0.06, 0.06] },
  ],
};
/** rising spin */
export const JIAN_3: Clip = {
  name: 'jian3', dur: 0.56, commit: 0.3,
  ev: [[0.06, 'whoosh'], [0.1, 'hit'], [0.28, 'hitEnd'], [0.2, 'whoosh'], [0.32, 'free']],
  keys: [
    { t: 0, hR: [-0.5, 0.82, -0.05], blade: [-0.7, -0.5, -0.4], b: [[B.hips, 0, -0.5, 0], [B.chest, 0.2, -0.4, 0], [B.spine, 0.15, -0.2, 0], [B.thighL, -0.7, 0, 0.1], [B.shinL, 0.9, 0, 0], [B.thighR, 0.2, 0, -0.1], [B.shinR, 0.6, 0, 0], [B.armL, 0.2, 0, 0.5], [B.foreL, -0.8, 0, 0]], hip: [0, -0.2, 0] },
    { t: 0.1, e: 'in', hR: [-0.46, 0.84, 0.2], blade: [-0.5, -0.4, 0.6], b: [[B.hips, 0, -0.9, 0]], hip: [0, -0.22, 0.02] },
    { t: 0.19, e: 'lin', hR: [0.1, 1.3, 0.6], blade: [0.3, 0.5, 0.9], b: [[B.hips, 0, 2.6, 0], [B.chest, 0, 0.3, 0], [B.spine, 0, 0.2, 0], [B.thighL, -0.2, 0, 0.1], [B.shinL, 0.4, 0, 0], [B.thighR, -0.6, 0, -0.1], [B.shinR, 0.9, 0, 0]], hip: [0, 0.05, 0.1] },
    { t: 0.28, e: 'lin', hR: [0.2, 1.75, 0.2], blade: [0.5, 0.85, 0.1], b: [[B.hips, 0, 6.0, 0], [B.chest, -0.1, 0.25, 0], [B.spine, -0.08, 0.15, 0], [B.armL, 0.3, 0, 1.2], [B.foreL, -0.3, 0, 0]], hip: [0, 0.16, 0.14] },
    { t: 0.56, e: 'out', hR: [0.05, 1.7, 0.12], blade: [0.35, 0.9, -0.1], b: [[B.hips, 0, 6.2832, 0], [B.chest, 0, 0.1, 0], [B.thighL, -0.3, 0, 0.1], [B.shinL, 0.4, 0, 0], [B.thighR, 0.1, 0, -0.1], [B.shinR, 0.3, 0, 0]], hip: [0, -0.04, 0.1] },
  ],
};
/** leaping overhead finisher */
export const JIAN_4: Clip = {
  name: 'jian4', dur: 0.78, commit: 0.48,
  ev: [[0.2, 'whoosh'], [0.24, 'hit'], [0.34, 'slam'], [0.36, 'hitEnd'], [0.5, 'free']],
  keys: [
    { t: 0, hR: [-0.2, 1.3, -0.2], blade: [0, 0.5, -0.8], b: [[B.thighL, -0.6, 0, 0.1], [B.shinL, 1.0, 0, 0], [B.thighR, -0.3, 0, -0.1], [B.shinR, 0.9, 0, 0], [B.spine, 0.2, 0, 0], [B.armL, -0.4, 0, 0.5], [B.foreL, -0.8, 0, 0]], hip: [0, -0.28, 0] },
    { t: 0.14, e: 'out', hR: [-0.16, 2.1, -0.16], blade: [0, 0.75, -0.65], b: [[B.thighL, -1.1, 0, 0.1], [B.shinL, 1.5, 0, 0], [B.thighR, 0.3, 0, -0.1], [B.shinR, 0.9, 0, 0], [B.spine, -0.3, 0, 0], [B.chest, -0.3, 0, 0], [B.armL, -2.2, 0, 0.3], [B.foreL, -0.3, 0, 0]], hip: [0, 0.55, 0.1] },
    { t: 0.24, e: 'lin', hR: [-0.14, 2.06, 0.1], blade: [0, 0.9, 0.3], b: [[B.spine, -0.2, 0, 0], [B.chest, -0.2, 0, 0]], hip: [0, 0.5, 0.2] },
    { t: 0.34, e: 'in', hR: [-0.08, 0.66, 0.68], blade: [0, -0.5, 1], b: [[B.thighL, -1.3, 0, 0.1], [B.shinL, 1.5, 0, 0], [B.thighR, 0.2, 0, -0.1], [B.shinR, 1.3, 0, 0], [B.spine, 0.5, 0, 0], [B.chest, 0.4, 0, 0], [B.neck, -0.5, 0, 0], [B.armL, 0.6, 0, 0.9], [B.foreL, -0.4, 0, 0]], hip: [0, -0.4, 0.26] },
    { t: 0.5, e: 'io', hR: [-0.08, 0.62, 0.66], blade: [0, -0.5, 1], hip: [0, -0.42, 0.26] },
    { t: 0.78, e: 'io', hR: [-0.24, 0.9, 0.3], blade: [-0.1, -0.4, 0.9], b: [[B.thighL, -0.5, 0, 0.1], [B.shinL, 0.7, 0, 0], [B.thighR, 0.2, 0, -0.1], [B.shinR, 0.5, 0, 0], [B.spine, 0.2, 0, 0], [B.chest, 0.1, 0, 0], [B.neck, -0.1, 0, 0]], hip: [0, -0.14, 0.14] },
  ],
};
export const JIAN_CHARGE: Clip = {
  name: 'jianCharge', dur: 0.4, loop: false,
  keys: [
    { t: 0, hR: [-0.3, 1.3, 0.1], blade: [0, 0.1, 1], b: [[B.thighL, -0.5, 0, 0.1], [B.shinL, 0.6, 0, 0], [B.thighR, 0.3, 0, -0.1], [B.shinR, 0.5, 0, 0], [B.chest, 0, -0.3, 0]], hip: [0, -0.1, 0] },
    { t: 0.4, e: 'out', hR: [-0.38, 1.34, -0.3], blade: [0.12, 0.04, 1], b: [[B.thighL, -0.8, 0, 0.14], [B.shinL, 1.0, 0, 0], [B.thighR, 0.5, 0, -0.14], [B.shinR, 0.7, 0, 0], [B.chest, 0.05, -0.75, 0], [B.spine, 0.1, -0.4, 0], [B.hips, 0, -0.3, 0], [B.armL, -1.2, 0, 0.2], [B.foreL, -0.4, 0, 0]], hip: [0, -0.24, -0.08] },
  ],
};
export const JIAN_THRUST: Clip = {
  name: 'jianThrust', dur: 0.6, commit: 0.36,
  ev: [[0.02, 'whoosh'], [0.04, 'hit'], [0.22, 'hitEnd'], [0.38, 'free']],
  keys: [
    { t: 0, hR: [-0.38, 1.34, -0.3], blade: [0.12, 0.04, 1], b: [[B.thighL, -0.8, 0, 0.14], [B.shinL, 1.0, 0, 0], [B.thighR, 0.5, 0, -0.14], [B.shinR, 0.7, 0, 0], [B.chest, 0.05, -0.75, 0], [B.spine, 0.1, -0.4, 0], [B.hips, 0, -0.3, 0], [B.armL, -1.2, 0, 0.2], [B.foreL, -0.4, 0, 0]], hip: [0, -0.24, -0.08] },
    { t: 0.08, e: 'snap', hR: [-0.02, 1.34, 0.9], blade: [0, 0, 1], b: [[B.thighL, -1.15, 0, 0.1], [B.shinL, 1.0, 0, 0], [B.thighR, 0.75, 0, -0.1], [B.shinR, 0.15, 0, 0], [B.chest, 0.25, 0.75, 0], [B.spine, 0.25, 0.4, 0], [B.hips, 0.1, 0.3, 0], [B.neck, -0.4, -0.6, 0], [B.armL, 1.0, 0, 0.6], [B.foreL, -0.1, 0, 0]], hip: [0, -0.3, 0.2] },
    { t: 0.36, e: 'io', hR: [-0.02, 1.32, 0.88], blade: [0, 0, 1], hip: [0, -0.3, 0.2] },
    { t: 0.6, e: 'io', hR: [-0.26, 1.0, 0.3], blade: [-0.1, -0.3, 0.9], b: [[B.thighL, -0.4, 0, 0.1], [B.shinL, 0.5, 0, 0], [B.thighR, 0.2, 0, -0.1], [B.shinR, 0.3, 0, 0], [B.chest, 0.05, 0.1, 0], [B.spine, 0.05, 0, 0], [B.hips, 0, 0, 0], [B.neck, 0, 0, 0], [B.armL, 0.2, 0, 0.3], [B.foreL, -0.5, 0, 0]], hip: [0, -0.1, 0.08] },
  ],
};
/** plunging attack from the air */
export const JIAN_PLUNGE: Clip = {
  name: 'jianPlunge', dur: 1.2, loop: false,
  keys: [
    { t: 0, hR: [-0.12, 1.9, 0.1], blade: [0, -1, 0.2], hL: [-0.02, 1.84, 0.14], b: [[B.thighL, -0.9, 0, 0.1], [B.shinL, 1.5, 0, 0], [B.thighR, 0.1, 0, -0.1], [B.shinR, 1.2, 0, 0], [B.spine, -0.2, 0, 0], [B.hips, 0.3, 0, 0]] },
    { t: 0.12, e: 'out', hR: [-0.08, 1.5, 0.3], blade: [0, -1, 0.1], hL: [0.0, 1.46, 0.32], b: [[B.hips, 0.5, 0, 0], [B.spine, 0.2, 0, 0]] },
    { t: 1.2, hR: [-0.08, 1.5, 0.3], blade: [0, -1, 0.1], hL: [0.0, 1.46, 0.32] },
  ],
};
export const JIAN_PLUNGE_LAND: Clip = {
  name: 'jianPlungeLand', dur: 0.62, commit: 0.4,
  ev: [[0.0, 'slam'], [0.42, 'free']],
  keys: [
    { t: 0, hR: [-0.06, 0.62, 0.42], blade: [0, -1, 0.1], hL: [0.02, 0.6, 0.44], b: [[B.thighL, -1.5, 0, 0.2], [B.shinL, 1.9, 0, 0], [B.thighR, 0.1, 0, -0.1], [B.shinR, 1.7, 0, 0], [B.spine, 0.5, 0, 0], [B.chest, 0.3, 0, 0], [B.neck, -0.5, 0, 0]], hip: [0, -0.52, 0.05] },
    { t: 0.3, e: 'io', hR: [-0.06, 0.64, 0.42], blade: [0, -1, 0.1], hL: [0.02, 0.6, 0.44], hip: [0, -0.5, 0.05] },
    { t: 0.62, e: 'io', hR: [-0.28, 0.95, 0.2], blade: [-0.1, -0.4, 0.9], b: [[B.thighL, -0.3, 0, 0.1], [B.shinL, 0.4, 0, 0], [B.thighR, 0.1, 0, -0.1], [B.shinR, 0.3, 0, 0], [B.spine, 0.1, 0, 0], [B.chest, 0, 0, 0], [B.neck, 0, 0, 0]], hip: [0, -0.08, 0] },
  ],
};

// ---------------------------------------------------------------- guandao: three heavy arcs + hook throw
export const DAO_1: Clip = {
  name: 'dao1', dur: 0.72, commit: 0.42,
  ev: [[0.2, 'whoosh'], [0.24, 'hit'], [0.38, 'hitEnd'], [0.44, 'free']],
  keys: [
    { t: 0, hR: [-0.5, 1.3, -0.2], blade: [-0.85, 0.4, -0.3], hL: [-0.1, 1.2, 0.1], b: [[B.hips, 0, -0.5, 0], [B.chest, 0, -0.6, 0], [B.spine, 0, -0.4, 0], [B.thighL, -0.6, 0, 0.15], [B.shinL, 0.7, 0, 0], [B.thighR, 0.35, 0, -0.15], [B.shinR, 0.5, 0, 0]], hip: [0, -0.14, 0] },
    { t: 0.22, e: 'in', hR: [-0.55, 1.36, -0.26], blade: [-0.9, 0.35, -0.4], hL: [-0.14, 1.22, 0.06], b: [[B.hips, 0, -0.7, 0], [B.chest, 0, -0.8, 0]] },
    { t: 0.3, e: 'lin', hR: [-0.05, 1.2, 0.5], blade: [0, 0.08, 1], hL: [0.2, 1.12, 0.2], b: [[B.hips, 0, 0, 0], [B.chest, 0.15, 0, 0], [B.spine, 0.1, 0, 0]], hip: [0, -0.2, 0.1] },
    { t: 0.38, e: 'out', hR: [0.45, 1.1, 0.2], blade: [0.95, -0.1, 0.1], hL: [0.4, 1.02, -0.1], b: [[B.hips, 0, 0.6, 0], [B.chest, 0.2, 0.8, 0], [B.spine, 0.1, 0.4, 0], [B.thighL, -0.9, 0, 0.15], [B.shinL, 1.0, 0, 0], [B.thighR, 0.5, 0, -0.15], [B.shinR, 0.3, 0, 0]], hip: [0, -0.24, 0.16] },
    { t: 0.72, e: 'io', hR: [0.4, 1.1, 0.16], blade: [0.9, -0.1, 0], hL: [0.36, 1.04, -0.1], hip: [0, -0.14, 0.1] },
  ],
};
export const DAO_2: Clip = {
  name: 'dao2', dur: 0.76, commit: 0.44,
  ev: [[0.16, 'whoosh'], [0.2, 'hit'], [0.36, 'hitEnd'], [0.46, 'free']],
  keys: [
    { t: 0, hR: [0.4, 1.1, 0.16], blade: [0.9, -0.1, 0], hL: [0.36, 1.04, -0.1], b: [[B.hips, 0, 0.6, 0], [B.chest, 0.2, 0.8, 0], [B.spine, 0.1, 0.4, 0], [B.thighL, -0.7, 0, 0.15], [B.shinL, 0.8, 0, 0], [B.thighR, 0.4, 0, -0.15], [B.shinR, 0.4, 0, 0]], hip: [0, -0.16, 0.06] },
    { t: 0.18, e: 'in', hR: [0.46, 1.16, 0.06], blade: [0.9, 0, -0.3], hL: [0.4, 1.06, -0.16], b: [[B.hips, 0, 0.9, 0]] },
    { t: 0.27, e: 'lin', hR: [-0.05, 1.16, 0.52], blade: [0, 0, 1], hL: [0.2, 1.1, 0.24], b: [[B.hips, 0, -2.4, 0], [B.chest, 0.1, 0, 0], [B.spine, 0.1, 0, 0]], hip: [0, -0.2, 0.1] },
    { t: 0.36, e: 'out', hR: [-0.56, 1.2, 0.0], blade: [-0.95, 0, -0.2], hL: [-0.2, 1.1, 0.16], b: [[B.hips, 0, -6.2832, 0], [B.chest, 0.1, -0.7, 0], [B.spine, 0.05, -0.4, 0], [B.thighL, -0.3, 0, 0.2], [B.shinL, 0.5, 0, 0], [B.thighR, -0.4, 0, -0.2], [B.shinR, 0.8, 0, 0]], hip: [0, -0.2, 0.14] },
    { t: 0.76, e: 'io', hR: [-0.5, 1.2, 0.0], blade: [-0.9, 0.1, -0.2], hL: [-0.16, 1.1, 0.16], b: [[B.chest, 0.05, -0.5, 0]], hip: [0, -0.12, 0.08] },
  ],
};
export const DAO_3: Clip = {
  name: 'dao3', dur: 0.96, commit: 0.6,
  ev: [[0.28, 'whoosh'], [0.32, 'hit'], [0.42, 'slam'], [0.44, 'hitEnd'], [0.62, 'free']],
  keys: [
    { t: 0, hR: [-0.3, 1.4, -0.1], blade: [-0.2, 0.9, -0.3], hL: [-0.1, 1.1, 0.1], b: [[B.thighL, -0.5, 0, 0.1], [B.shinL, 0.8, 0, 0], [B.thighR, 0.2, 0, -0.1], [B.shinR, 0.6, 0, 0], [B.spine, 0.1, 0, 0]], hip: [0, -0.2, 0] },
    { t: 0.26, e: 'out', hR: [-0.22, 2.06, -0.2], blade: [0, 0.7, -0.7], hL: [-0.02, 1.7, -0.06], b: [[B.thighL, -0.9, 0, 0.1], [B.shinL, 1.2, 0, 0], [B.thighR, 0.3, 0, -0.1], [B.shinR, 0.6, 0, 0], [B.spine, -0.35, 0, 0], [B.chest, -0.3, 0, 0]], hip: [0, 0.3, 0.04] },
    { t: 0.42, e: 'in', hR: [-0.1, 0.8, 0.5], blade: [0, -0.35, 1], hL: [0.06, 1.0, 0.2], b: [[B.thighL, -1.2, 0, 0.12], [B.shinL, 1.4, 0, 0], [B.thighR, 0.3, 0, -0.12], [B.shinR, 1.1, 0, 0], [B.spine, 0.55, 0, 0], [B.chest, 0.4, 0, 0], [B.neck, -0.5, 0, 0]], hip: [0, -0.36, 0.2] },
    { t: 0.62, e: 'io', hR: [-0.1, 0.78, 0.5], blade: [0, -0.35, 1], hL: [0.06, 1.0, 0.2], hip: [0, -0.38, 0.2] },
    { t: 0.96, e: 'io', hR: [-0.26, 1.02, 0.1], blade: [0.3, 0.8, 0.4], hL: [0.1, 1.2, 0.24], b: [[B.thighL, -0.3, 0, 0.1], [B.shinL, 0.4, 0, 0], [B.thighR, 0.1, 0, -0.1], [B.shinR, 0.3, 0, 0], [B.spine, 0.1, 0, 0], [B.chest, 0, 0, 0], [B.neck, 0, 0, 0]], hip: [0, -0.1, 0.1] },
  ],
};
/** hook and hurl: catch at 'hook', throw at 'throw' */
export const DAO_HOOK: Clip = {
  name: 'daoHook', dur: 1.05, commit: 0.8,
  ev: [[0.14, 'whoosh'], [0.18, 'hook'], [0.5, 'whoosh'], [0.56, 'throw'], [0.82, 'free']],
  keys: [
    { t: 0, hR: [-0.3, 1.2, -0.1], blade: [0, 0.2, 1], hL: [0, 1.16, 0.3], b: [[B.thighL, -0.5, 0, 0.1], [B.shinL, 0.6, 0, 0], [B.thighR, 0.3, 0, -0.1], [B.shinR, 0.4, 0, 0], [B.chest, 0, -0.4, 0]], hip: [0, -0.12, 0] },
    { t: 0.18, e: 'snap', hR: [-0.06, 1.24, 0.6], blade: [0, 0.1, 1], hL: [0.14, 1.16, 0.84], b: [[B.thighL, -1.0, 0, 0.1], [B.shinL, 0.9, 0, 0], [B.thighR, 0.6, 0, -0.1], [B.shinR, 0.2, 0, 0], [B.chest, 0.2, 0.4, 0], [B.spine, 0.2, 0.2, 0]], hip: [0, -0.24, 0.2] },
    { t: 0.42, e: 'io', hR: [-0.36, 1.0, -0.1], blade: [-0.3, 0.3, 0.9], hL: [-0.1, 1.06, 0.3], b: [[B.hips, 0, -0.7, 0], [B.chest, 0.1, -0.7, 0], [B.spine, 0.1, -0.4, 0], [B.thighL, -0.4, 0, 0.14], [B.shinL, 0.7, 0, 0], [B.thighR, 0.5, 0, -0.14], [B.shinR, 0.7, 0, 0]], hip: [0, -0.26, -0.06] },
    { t: 0.56, e: 'in', hR: [0.2, 1.7, 0.3], blade: [0.5, 0.8, 0.3], hL: [0.3, 1.4, 0.3], b: [[B.hips, 0, 0.7, 0], [B.chest, -0.2, 0.7, 0], [B.spine, -0.2, 0.4, 0], [B.thighL, -0.8, 0, 0.14], [B.shinL, 0.6, 0, 0], [B.thighR, 0.5, 0, -0.14], [B.shinR, 0.2, 0, 0]], hip: [0, -0.04, 0.16] },
    { t: 0.8, e: 'out', hR: [0.3, 1.74, 0.2], blade: [0.6, 0.75, 0.1], hL: [0.36, 1.44, 0.2], hip: [0, -0.06, 0.16] },
    { t: 1.05, e: 'io', hR: [-0.26, 1.02, 0.08], blade: [0.35, 0.82, 0.42], hL: [0.1, 1.22, 0.24], b: [[B.hips, 0, 0, 0], [B.chest, 0, 0, 0], [B.spine, 0, 0, 0], [B.thighL, -0.2, 0, 0.1], [B.shinL, 0.3, 0, 0], [B.thighR, 0.1, 0, -0.1], [B.shinR, 0.2, 0, 0]], hip: [0, -0.04, 0.04] },
  ],
};

// ---------------------------------------------------------------- rope dart: whirling sweeps (the dart itself is simulated; the hand leads it)
export const DART_1: Clip = {
  name: 'dart1', dur: 0.5, commit: 0.26,
  ev: [[0.04, 'whoosh'], [0.08, 'hit'], [0.26, 'hitEnd'], [0.28, 'free']],
  keys: [
    { t: 0, hR: [-0.5, 1.4, -0.1], blade: [-1, 0.2, 0], b: [[B.chest, 0, -0.5, 0], [B.hips, 0, -0.3, 0], [B.thighL, -0.5, 0, 0.1], [B.shinL, 0.6, 0, 0], [B.thighR, 0.3, 0, -0.1], [B.shinR, 0.4, 0, 0]], hip: [0, -0.1, 0] },
    { t: 0.14, e: 'lin', hR: [0, 1.5, 0.5], blade: [0, 0.1, 1], b: [[B.chest, 0, 0, 0], [B.hips, 0, 0, 0]] },
    { t: 0.26, e: 'out', hR: [0.4, 1.4, 0.1], blade: [1, 0.1, 0], b: [[B.chest, 0, 0.6, 0], [B.hips, 0, 0.3, 0]], hip: [0, -0.12, 0.06] },
    { t: 0.5, e: 'io', hR: [0.3, 1.3, 0.1], blade: [0.9, 0, 0.1], hip: [0, -0.08, 0.04] },
  ],
};
export const DART_2: Clip = {
  name: 'dart2', dur: 0.5, commit: 0.26,
  ev: [[0.04, 'whoosh'], [0.08, 'hit'], [0.26, 'hitEnd'], [0.28, 'free']],
  keys: [
    { t: 0, hR: [0.3, 1.3, 0.1], blade: [1, 0.1, 0], b: [[B.chest, 0, 0.6, 0], [B.hips, 0, 0.3, 0], [B.thighL, -0.5, 0, 0.1], [B.shinL, 0.6, 0, 0], [B.thighR, 0.3, 0, -0.1], [B.shinR, 0.4, 0, 0]], hip: [0, -0.1, 0] },
    { t: 0.14, e: 'lin', hR: [0, 1.2, 0.5], blade: [0, -0.1, 1], b: [[B.chest, 0, 0, 0], [B.hips, 0, 0, 0]] },
    { t: 0.26, e: 'out', hR: [-0.5, 1.2, 0], blade: [-1, 0, 0], b: [[B.chest, 0, -0.6, 0], [B.hips, 0, -0.3, 0]], hip: [0, -0.12, 0.06] },
    { t: 0.5, e: 'io', hR: [-0.4, 1.2, 0], blade: [-0.9, 0, 0.1], hip: [0, -0.08, 0.04] },
  ],
};
/** overhead whirl: hits all round, three times */
export const DART_3: Clip = {
  name: 'dart3', dur: 0.95, commit: 0.62,
  ev: [[0.08, 'whoosh'], [0.1, 'hit'], [0.28, 'hitEnd'], [0.3, 'whoosh'], [0.31, 'hit'], [0.46, 'hitEnd'], [0.5, 'whoosh'], [0.5, 'hit'], [0.62, 'hitEnd'], [0.66, 'free']],
  keys: [
    { t: 0, hR: [-0.2, 1.9, 0], blade: [0, 1, 0], b: [[B.thighL, -0.4, 0, 0.14], [B.shinL, 0.6, 0, 0], [B.thighR, 0.2, 0, -0.14], [B.shinR, 0.5, 0, 0], [B.armL, 0.2, 0, 0.9]], hip: [0, -0.14, 0] },
    { t: 0.62, e: 'lin', hR: [-0.2, 1.95, 0], blade: [0, 1, 0], b: [[B.hips, 0, 12.566, 0]], hip: [0, -0.1, 0] },
    { t: 0.95, e: 'out', hR: [-0.3, 1.0, 0.14], blade: [0, -1, 0.1], b: [[B.thighL, -0.2, 0, 0.1], [B.shinL, 0.3, 0, 0], [B.thighR, 0.1, 0, -0.1], [B.shinR, 0.2, 0, 0], [B.armL, 0, 0, 0.14]], hip: [0, -0.04, 0] },
  ],
};

// ---------------------------------------------------------------- body
export const DODGE: Clip = {
  name: 'dodge', dur: 0.46,
  ev: [[0.02, 'whoosh'], [0.3, 'step']],
  keys: [
    { t: 0, b: [[B.hips, 0.5, 0, 0], [B.spine, 0.5, 0, 0], [B.chest, 0.3, 0, 0], [B.neck, -0.5, 0, 0], [B.thighL, -1.3, 0, 0.1], [B.shinL, 1.2, 0, 0], [B.thighR, 0.6, 0, -0.1], [B.shinR, 0.3, 0, 0], [B.armL, 0.9, 0, 0.5], [B.foreL, -0.4, 0, 0], [B.armR, 0.9, 0, -0.5], [B.foreR, -0.4, 0, 0]], hip: [0, -0.3, 0.1] },
    { t: 0.14, e: 'out', b: [[B.hips, 0.75, 0, 0], [B.thighL, -0.4, 0, 0.1], [B.shinL, 0.3, 0, 0], [B.thighR, 0.9, 0, -0.1], [B.shinR, 0.5, 0, 0]], hip: [0, -0.36, 0.14] },
    { t: 0.32, e: 'io', b: [[B.hips, 0.45, 0, 0], [B.thighL, 0.3, 0, 0.1], [B.shinL, 1.0, 0, 0], [B.thighR, -1.0, 0, -0.1], [B.shinR, 1.2, 0, 0]], hip: [0, -0.26, 0.06] },
    { t: 0.46, e: 'io', b: [[B.hips, 0.1, 0, 0], [B.spine, 0.15, 0, 0], [B.chest, 0.05, 0, 0], [B.neck, -0.1, 0, 0], [B.thighL, 0.1, 0, 0.1], [B.shinL, 0.3, 0, 0], [B.thighR, -0.5, 0, -0.1], [B.shinR, 0.6, 0, 0], [B.armL, 0.2, 0, 0.2], [B.armR, 0.2, 0, -0.2]], hip: [0, -0.1, 0] },
  ],
};
/** aerial flip for the double jump */
export const FLIP: Clip = {
  name: 'flip', dur: 0.5,
  keys: [
    { t: 0, b: [[B.hips, 0, 0, 0], [B.thighL, -1.6, 0, 0.1], [B.shinL, 2.0, 0, 0], [B.thighR, -1.6, 0, -0.1], [B.shinR, 2.0, 0, 0], [B.spine, 0.5, 0, 0], [B.chest, 0.3, 0, 0], [B.armL, -0.4, 0, 0.3], [B.foreL, -1.4, 0, 0], [B.armR, -0.4, 0, -0.3], [B.foreR, -1.4, 0, 0]], hip: [0, 0.1, 0] },
    { t: 0.38, e: 'lin', b: [[B.hips, 6.2832, 0, 0]], hip: [0, 0.14, 0] },
    { t: 0.5, e: 'out', b: [[B.hips, 6.2832, 0, 0], [B.thighL, -0.8, 0, 0.1], [B.shinL, 1.0, 0, 0], [B.thighR, 0.1, 0, -0.1], [B.shinR, 0.6, 0, 0], [B.spine, 0, 0, 0], [B.chest, 0, 0, 0], [B.armL, 0, 0, 0.9], [B.foreL, -0.4, 0, 0], [B.armR, 0, 0, -0.9], [B.foreR, -0.4, 0, 0]], hip: [0, 0, 0] },
  ],
};
export const LAND: Clip = {
  name: 'land', dur: 0.34,
  keys: [
    { t: 0, b: [[B.thighL, -1.1, 0, 0.14], [B.shinL, 1.6, 0, 0], [B.thighR, -0.7, 0, -0.14], [B.shinR, 1.5, 0, 0], [B.spine, 0.45, 0, 0], [B.chest, 0.2, 0, 0], [B.neck, -0.3, 0, 0], [B.armL, 0.2, 0, 0.8], [B.armR, 0.2, 0, -0.8], [B.foreL, -0.5, 0, 0], [B.foreR, -0.5, 0, 0]], hip: [0, -0.42, 0] },
    { t: 0.34, e: 'io', b: [[B.thighL, -0.1, 0, 0.04], [B.shinL, 0.1, 0, 0], [B.thighR, 0.05, 0, -0.04], [B.shinR, 0.05, 0, 0], [B.spine, 0, 0, 0], [B.chest, 0, 0, 0], [B.neck, 0, 0, 0], [B.armL, 0.05, 0, 0.14], [B.armR, 0.05, 0, -0.14], [B.foreL, -0.25, 0, 0], [B.foreR, -0.25, 0, 0]], hip: [0, 0, 0] },
  ],
};
/** superhero landing after a long fall / dive */
export const LAND_HARD: Clip = {
  name: 'landHard', dur: 0.8, commit: 0.45,
  ev: [[0.0, 'slam'], [0.45, 'free']],
  keys: [
    { t: 0, hL: [0.2, 0.1, 0.4], aimL: [0, -1, 0.2], b: [[B.thighL, -1.7, 0, 0.2], [B.shinL, 2.0, 0, 0], [B.thighR, 0.2, 0, -0.2], [B.shinR, 1.9, 0, 0], [B.spine, 0.6, 0, 0], [B.chest, 0.3, 0, 0], [B.neck, 0.3, 0, 0], [B.armR, 0.6, 0, -1.2], [B.foreR, -0.3, 0, 0]], hip: [0, -0.6, 0] },
    { t: 0.4, e: 'io', hL: [0.2, 0.1, 0.4], aimL: [0, -1, 0.2], b: [[B.neck, -0.5, 0, 0]], hip: [0, -0.58, 0] },
    { t: 0.8, e: 'io', b: [[B.thighL, -0.1, 0, 0.04], [B.shinL, 0.1, 0, 0], [B.thighR, 0.05, 0, -0.04], [B.shinR, 0.05, 0, 0], [B.spine, 0, 0, 0], [B.chest, 0, 0, 0], [B.neck, 0, 0, 0], [B.armR, 0, 0, -0.14], [B.foreR, -0.25, 0, 0]], hip: [0, 0, 0] },
  ],
};
export const STAGGER: Clip = {
  name: 'stagger', dur: 0.42,
  keys: [
    { t: 0, b: [[B.spine, -0.4, 0.3, 0], [B.chest, -0.4, 0.3, 0], [B.neck, 0.5, 0, 0], [B.thighL, 0.4, 0, 0.1], [B.shinL, 0.5, 0, 0], [B.thighR, -0.3, 0, -0.1], [B.shinR, 0.7, 0, 0], [B.armL, -0.6, 0, 1.0], [B.armR, -0.4, 0, -1.1], [B.foreL, -0.6, 0, 0], [B.foreR, -0.6, 0, 0]], hip: [0, -0.1, -0.16] },
    { t: 0.42, e: 'io', b: [[B.spine, 0, 0, 0], [B.chest, 0, 0, 0], [B.neck, 0, 0, 0], [B.thighL, 0, 0, 0.04], [B.shinL, 0.1, 0, 0], [B.thighR, 0, 0, -0.04], [B.shinR, 0.1, 0, 0], [B.armL, 0, 0, 0.14], [B.armR, 0, 0, -0.14], [B.foreL, -0.25, 0, 0], [B.foreR, -0.25, 0, 0]], hip: [0, 0, 0] },
  ],
};
/** knocked flat, then up */
export const KNOCKDOWN: Clip = {
  name: 'knockdown', dur: 1.5,
  ev: [[0.3, 'thud']],
  keys: [
    { t: 0, b: [[B.hips, -0.5, 0, 0], [B.spine, -0.3, 0, 0], [B.thighL, -0.8, 0, 0.2], [B.shinL, 0.8, 0, 0], [B.thighR, -0.5, 0, -0.2], [B.shinR, 0.9, 0, 0], [B.armL, -1.0, 0, 1.0], [B.armR, -1.0, 0, -1.0]], hip: [0, -0.1, -0.1] },
    { t: 0.3, e: 'in', b: [[B.hips, -1.5, 0, 0], [B.spine, 0, 0, 0], [B.neck, 0.3, 0, 0], [B.thighL, -0.2, 0, 0.3], [B.shinL, 0.3, 0, 0], [B.thighR, 0.1, 0, -0.2], [B.shinR, 0.5, 0, 0], [B.armL, 0, 0, 1.3], [B.armR, -0.2, 0, -1.2]], hip: [0, -0.84, -0.3] },
    { t: 0.9, b: [[B.hips, -1.5, 0, 0]], hip: [0, -0.84, -0.3] },
    { t: 1.2, e: 'io', b: [[B.hips, -0.4, 0, 0], [B.spine, 0.6, 0, 0], [B.thighL, -1.4, 0, 0.2], [B.shinL, 1.8, 0, 0], [B.thighR, -1.0, 0, -0.2], [B.shinR, 1.7, 0, 0], [B.armL, 0.6, 0, 0.6], [B.armR, 0.6, 0, -0.6]], hip: [0, -0.5, -0.1] },
    { t: 1.5, e: 'io', b: [[B.hips, 0, 0, 0], [B.spine, 0, 0, 0], [B.neck, 0, 0, 0], [B.thighL, 0, 0, 0.04], [B.shinL, 0.1, 0, 0], [B.thighR, 0, 0, -0.04], [B.shinR, 0.1, 0, 0], [B.armL, 0, 0, 0.14], [B.armR, 0, 0, -0.14]], hip: [0, 0, 0] },
  ],
};
/** thrown through the air (hooked by the guandao, blasted by a rocket) */
export const FLAIL: Clip = {
  name: 'flail', dur: 0.6, loop: true,
  keys: [
    { t: 0, b: [[B.hips, -0.8, 0, 0.3], [B.spine, -0.3, 0, 0], [B.thighL, -0.9, 0, 0.3], [B.shinL, 1.0, 0, 0], [B.thighR, 0.3, 0, -0.3], [B.shinR, 0.6, 0, 0], [B.armL, -2.0, 0, 0.8], [B.armR, -0.6, 0, -1.3]] },
    { t: 0.3, e: 'io', b: [[B.hips, -1.1, 0, -0.3], [B.thighL, 0.3, 0, 0.3], [B.shinL, 0.6, 0, 0], [B.thighR, -0.9, 0, -0.3], [B.shinR, 1.0, 0, 0], [B.armL, -0.6, 0, 1.3], [B.armR, -2.0, 0, -0.8]] },
    { t: 0.6, e: 'io', b: [[B.hips, -0.8, 0, 0.3], [B.thighL, -0.9, 0, 0.3], [B.shinL, 1.0, 0, 0], [B.thighR, 0.3, 0, -0.3], [B.shinR, 0.6, 0, 0], [B.armL, -2.0, 0, 0.8], [B.armR, -0.6, 0, -1.3]] },
  ],
};
/** grapple fire: left fist punches toward the anchor */
export const GRAPPLE_FIRE: Clip = {
  name: 'grappleFire', dur: 0.3, upper: up,
  keys: [
    { t: 0, hL: [0.24, 1.2, 0.1], aimL: [0, 0.5, 1], b: [[B.chest, 0, 0.4, 0]] },
    { t: 0.08, e: 'snap', hL: [0.16, 1.72, 0.5], aimL: [0, 0.6, 1], b: [[B.chest, -0.15, -0.3, 0], [B.spine, -0.1, -0.15, 0]] },
    { t: 0.3, hL: [0.16, 1.72, 0.5], aimL: [0, 0.6, 1] },
  ],
};
/** interact / pick up / talk gesture */
export const REACH: Clip = {
  name: 'reach', dur: 0.6, upper: up,
  keys: [
    { t: 0, hL: [0.22, 1.0, 0.1], aimL: [0, 0, 1] },
    { t: 0.2, e: 'out', hL: [0.14, 1.18, 0.5], aimL: [0, 0.2, 1], b: [[B.chest, 0.15, -0.2, 0], [B.spine, 0.12, 0, 0]] },
    { t: 0.38, hL: [0.14, 1.18, 0.5], aimL: [0, 0.2, 1] },
    { t: 0.6, e: 'io', hL: [0.22, 1.0, 0.1], aimL: [0, 0, 1], b: [[B.chest, 0, 0, 0], [B.spine, 0, 0, 0]] },
  ],
};
/** drink a tonic */
export const DRINK: Clip = {
  name: 'drink', dur: 0.9, upper: up,
  ev: [[0.35, 'gulp']],
  keys: [
    { t: 0, hL: [0.22, 1.0, 0.14], aimL: [0, 1, 0] },
    { t: 0.25, e: 'out', hL: [0.06, 1.6, 0.16], aimL: [0, 0.3, -1], b: [[B.neck, -0.3, 0, 0], [B.chest, -0.1, 0, 0]] },
    { t: 0.62, hL: [0.06, 1.62, 0.16], aimL: [0, 0.1, -1], b: [[B.neck, -0.4, 0, 0]] },
    { t: 0.9, e: 'io', hL: [0.22, 1.0, 0.14], aimL: [0, 1, 0], b: [[B.neck, 0, 0, 0], [B.chest, 0, 0, 0]] },
  ],
};

// ---------------------------------------------------------------- enemy moves
/** generic one-hand overhead swing with a long, readable windup */
export const E_SWING: Clip = {
  name: 'eSwing', dur: 1.05,
  ev: [[0.0, 'tell'], [0.5, 'whoosh'], [0.54, 'hit'], [0.66, 'hitEnd']],
  keys: [
    { t: 0, hR: [-0.3, 1.2, 0.1], blade: [-0.2, 0.9, -0.3] },
    { t: 0.42, e: 'out', hR: [-0.4, 1.9, -0.25], blade: [-0.2, 0.6, -0.8], b: [[B.chest, -0.2, -0.5, 0], [B.spine, -0.2, -0.3, 0], [B.thighL, -0.5, 0, 0.1], [B.shinL, 0.5, 0, 0], [B.thighR, 0.3, 0, -0.1], [B.shinR, 0.4, 0, 0], [B.armL, 0.3, 0, 0.6]], hip: [0, -0.06, -0.08] },
    { t: 0.52, e: 'in', hR: [-0.42, 1.94, -0.28], blade: [-0.2, 0.55, -0.85] },
    { t: 0.64, e: 'lin', hR: [0.1, 0.9, 0.55], blade: [0.3, -0.4, 1], b: [[B.chest, 0.3, 0.5, 0], [B.spine, 0.3, 0.3, 0], [B.thighL, -0.9, 0, 0.1], [B.shinL, 0.9, 0, 0], [B.thighR, 0.5, 0, -0.1], [B.shinR, 0.3, 0, 0]], hip: [0, -0.18, 0.14] },
    { t: 1.05, e: 'io', hR: [-0.3, 1.1, 0.12], blade: [-0.2, 0.9, -0.3], b: [[B.chest, 0, 0, 0], [B.spine, 0, 0, 0], [B.thighL, 0, 0, 0.04], [B.shinL, 0.1, 0, 0], [B.thighR, 0, 0, -0.04], [B.shinR, 0.1, 0, 0], [B.armL, 0, 0, 0.14]], hip: [0, 0, 0] },
  ],
};
/** fast two-cut flurry (shivs, triad blades) */
export const E_FLURRY: Clip = {
  name: 'eFlurry', dur: 1.0,
  ev: [[0.0, 'tell'], [0.34, 'whoosh'], [0.36, 'hit'], [0.44, 'hitEnd'], [0.54, 'whoosh'], [0.56, 'hit'], [0.64, 'hitEnd']],
  keys: [
    { t: 0, hR: [-0.3, 1.2, 0.2], blade: [0.2, 0.3, 1], hL: [0.3, 1.2, 0.2] },
    { t: 0.32, e: 'out', hR: [-0.5, 1.4, -0.1], blade: [-0.8, 0.3, 0.3], hL: [0.3, 1.3, 0.3], b: [[B.chest, 0, -0.5, 0], [B.thighL, -0.5, 0, 0.1], [B.shinL, 0.6, 0, 0], [B.thighR, 0.3, 0, -0.1], [B.shinR, 0.5, 0, 0]], hip: [0, -0.14, -0.04] },
    { t: 0.42, e: 'lin', hR: [0.2, 1.2, 0.5], blade: [0.8, 0, 0.6], hL: [0.5, 1.4, -0.1], b: [[B.chest, 0.1, 0.5, 0]], hip: [0, -0.16, 0.12] },
    { t: 0.52, e: 'io', hR: [0.2, 1.2, 0.4], blade: [0.8, 0, 0.5], hL: [0.5, 1.44, -0.14] },
    { t: 0.62, e: 'lin', hR: [-0.3, 1.1, 0.4], blade: [-0.6, 0, 0.8], hL: [-0.1, 1.2, 0.56], b: [[B.chest, 0.1, -0.5, 0]], hip: [0, -0.18, 0.18] },
    { t: 1.0, e: 'io', hR: [-0.3, 1.2, 0.2], blade: [0.2, 0.3, 1], hL: [0.3, 1.2, 0.2], b: [[B.chest, 0, 0, 0], [B.thighL, 0, 0, 0.04], [B.shinL, 0.1, 0, 0], [B.thighR, 0, 0, -0.04], [B.shinR, 0.1, 0, 0]], hip: [0, 0, 0] },
  ],
};
/** two-handed hammer slam (brutes): ground shock at 'slam' */
export const E_SLAM: Clip = {
  name: 'eSlam', dur: 1.6,
  ev: [[0.0, 'tell'], [0.78, 'whoosh'], [0.86, 'hit'], [0.9, 'slam'], [0.96, 'hitEnd']],
  keys: [
    { t: 0, hR: [-0.3, 1.2, 0.2], blade: [0, 0.9, 0.3], hL: [0.1, 1.1, 0.3] },
    { t: 0.6, e: 'out', hR: [-0.2, 2.1, -0.2], blade: [0, 0.6, -0.8], hL: [0.05, 1.9, -0.1], b: [[B.spine, -0.4, 0, 0], [B.chest, -0.3, 0, 0], [B.thighL, -0.4, 0, 0.14], [B.shinL, 0.5, 0, 0], [B.thighR, 0.2, 0, -0.14], [B.shinR, 0.4, 0, 0]], hip: [0, 0.04, -0.1] },
    { t: 0.78, hR: [-0.2, 2.14, -0.24], blade: [0, 0.55, -0.85], hL: [0.05, 1.92, -0.12] },
    { t: 0.9, e: 'in', hR: [-0.1, 0.6, 0.6], blade: [0, -0.5, 1], hL: [0.1, 0.7, 0.5], b: [[B.spine, 0.6, 0, 0], [B.chest, 0.4, 0, 0], [B.neck, -0.5, 0, 0], [B.thighL, -1.1, 0, 0.14], [B.shinL, 1.3, 0, 0], [B.thighR, 0.2, 0, -0.14], [B.shinR, 1.0, 0, 0]], hip: [0, -0.34, 0.2] },
    { t: 1.25, hR: [-0.1, 0.6, 0.6], blade: [0, -0.5, 1], hL: [0.1, 0.7, 0.5], hip: [0, -0.34, 0.2] },
    { t: 1.6, e: 'io', hR: [-0.3, 1.2, 0.2], blade: [0, 0.9, 0.3], hL: [0.1, 1.1, 0.3], b: [[B.spine, 0, 0, 0], [B.chest, 0, 0, 0], [B.neck, 0, 0, 0], [B.thighL, 0, 0, 0.04], [B.shinL, 0.1, 0, 0], [B.thighR, 0, 0, -0.04], [B.shinR, 0.1, 0, 0]], hip: [0, 0, 0] },
  ],
};
/** spear thrust (guards) */
export const E_THRUST: Clip = {
  name: 'eThrust', dur: 1.1,
  ev: [[0.0, 'tell'], [0.5, 'whoosh'], [0.52, 'hit'], [0.64, 'hitEnd']],
  keys: [
    { t: 0, hR: [-0.25, 1.1, 0.1], blade: [0.05, 0.25, 1], hL: [0.05, 1.12, 0.5] },
    { t: 0.44, e: 'out', hR: [-0.4, 1.2, -0.3], blade: [0.1, 0.05, 1], hL: [0.0, 1.2, 0.2], b: [[B.chest, 0, -0.6, 0], [B.thighL, -0.6, 0, 0.1], [B.shinL, 0.8, 0, 0], [B.thighR, 0.4, 0, -0.1], [B.shinR, 0.6, 0, 0]], hip: [0, -0.18, -0.1] },
    { t: 0.5, hR: [-0.42, 1.2, -0.32], blade: [0.1, 0.05, 1], hL: [0.0, 1.2, 0.18] },
    { t: 0.58, e: 'snap', hR: [-0.1, 1.2, 0.6], blade: [0, 0, 1], hL: [0.1, 1.2, 0.9], b: [[B.chest, 0.2, 0.5, 0], [B.thighL, -1.1, 0, 0.1], [B.shinL, 1.0, 0, 0], [B.thighR, 0.7, 0, -0.1], [B.shinR, 0.2, 0, 0]], hip: [0, -0.26, 0.2] },
    { t: 0.8, hR: [-0.1, 1.2, 0.6], blade: [0, 0, 1], hL: [0.1, 1.2, 0.9], hip: [0, -0.26, 0.2] },
    { t: 1.1, e: 'io', hR: [-0.25, 1.1, 0.1], blade: [0.05, 0.25, 1], hL: [0.05, 1.12, 0.5], b: [[B.chest, 0, 0, 0], [B.thighL, 0, 0, 0.04], [B.shinL, 0.1, 0, 0], [B.thighR, 0, 0, -0.04], [B.shinR, 0.1, 0, 0]], hip: [0, 0, 0] },
  ],
};
/** raise a pistol / cast: fires at 'shoot' */
export const E_SHOOT: Clip = {
  name: 'eShoot', dur: 1.2, upper: up,
  ev: [[0.0, 'tell'], [0.6, 'shoot'], [0.78, 'shoot']],
  keys: [
    { t: 0, hR: [-0.3, 1.0, 0.2], blade: [0, -0.5, 1] },
    { t: 0.3, e: 'out', hR: [-0.14, 1.46, 0.5], blade: [0, 0, 1], b: [[B.chest, 0, 0.3, 0]] },
    { t: 0.6, hR: [-0.14, 1.46, 0.5], blade: [0, 0, 1] },
    { t: 0.66, e: 'snap', hR: [-0.14, 1.52, 0.42], blade: [0, 0.25, 1] },
    { t: 0.78, e: 'io', hR: [-0.14, 1.46, 0.5], blade: [0, 0, 1] },
    { t: 0.84, e: 'snap', hR: [-0.14, 1.52, 0.42], blade: [0, 0.25, 1] },
    { t: 1.2, e: 'io', hR: [-0.3, 1.0, 0.2], blade: [0, -0.5, 1], b: [[B.chest, 0, 0, 0]] },
  ],
};
/** caster: both hands up, lightning at 'cast' */
export const E_CAST: Clip = {
  name: 'eCast', dur: 1.5,
  ev: [[0.0, 'tell'], [0.85, 'cast']],
  keys: [
    { t: 0, hL: [0.22, 1.28, 0.3], aimL: [0, 0.6, 0.8], hR: [-0.22, 1.28, 0.3], blade: [0, 0.6, 0.8] },
    { t: 0.6, e: 'out', hL: [0.3, 2.0, 0.1], aimL: [0, 1, 0], hR: [-0.3, 2.0, 0.1], blade: [0, 1, 0], b: [[B.spine, -0.25, 0, 0], [B.chest, -0.2, 0, 0], [B.neck, 0.3, 0, 0]], hip: [0, 0.04, 0] },
    { t: 0.82, hL: [0.3, 2.04, 0.1], aimL: [0, 1, 0], hR: [-0.3, 2.04, 0.1], blade: [0, 1, 0] },
    { t: 0.9, e: 'snap', hL: [0.14, 1.3, 0.6], aimL: [0, 0, 1], hR: [-0.14, 1.3, 0.6], blade: [0, 0, 1], b: [[B.spine, 0.3, 0, 0], [B.chest, 0.2, 0, 0], [B.neck, -0.3, 0, 0]], hip: [0, -0.1, 0.1] },
    { t: 1.2, hL: [0.14, 1.3, 0.6], aimL: [0, 0, 1], hR: [-0.14, 1.3, 0.6], blade: [0, 0, 1] },
    { t: 1.5, e: 'io', hL: [0.22, 1.28, 0.3], aimL: [0, 0.6, 0.8], hR: [-0.22, 1.28, 0.3], blade: [0, 0.6, 0.8], b: [[B.spine, 0, 0, 0], [B.chest, 0, 0, 0], [B.neck, 0, 0, 0]], hip: [0, 0, 0] },
  ],
};
/** jiangshi lunge: arms rake forward at the end of a long hop */
export const E_RAKE: Clip = {
  name: 'eRake', dur: 0.9,
  ev: [[0.0, 'tell'], [0.4, 'whoosh'], [0.42, 'hit'], [0.6, 'hitEnd']],
  keys: [
    { t: 0, b: [[B.armL, -1.45, 0, 0.06], [B.armR, -1.45, 0, -0.06], [B.spine, 0, 0, 0]] },
    { t: 0.36, e: 'out', b: [[B.armL, -2.6, 0, 0.4], [B.armR, -2.6, 0, -0.4], [B.spine, -0.35, 0, 0], [B.neck, 0.3, 0, 0]], hip: [0, -0.1, -0.06] },
    { t: 0.5, e: 'in', b: [[B.armL, -0.9, 0, -0.2], [B.armR, -0.9, 0, 0.2], [B.spine, 0.5, 0, 0], [B.neck, -0.3, 0, 0]], hip: [0, -0.04, 0.16] },
    { t: 0.9, e: 'io', b: [[B.armL, -1.45, 0, 0.06], [B.armR, -1.45, 0, -0.06], [B.spine, 0, 0, 0], [B.neck, 0, 0, 0]], hip: [0, 0, 0] },
  ],
};
/** NPC idles */
export const N_TALK: Clip = {
  name: 'nTalk', dur: 2.4, loop: true, upper: up,
  keys: [
    { t: 0, b: [[B.armR, -0.3, 0, -0.2], [B.foreR, -1.2, 0, 0], [B.neck, 0, 0.1, 0]] },
    { t: 0.6, b: [[B.armR, -0.5, 0, -0.3], [B.foreR, -1.5, 0, 0], [B.neck, 0.06, -0.1, 0]] },
    { t: 1.3, b: [[B.armR, -0.2, 0, -0.2], [B.foreR, -1.0, 0, 0], [B.neck, 0, 0.14, 0.05]] },
    { t: 2.4, b: [[B.armR, -0.3, 0, -0.2], [B.foreR, -1.2, 0, 0], [B.neck, 0, 0.1, 0]] },
  ],
};
export const N_WAVE: Clip = {
  name: 'nWave', dur: 1.2, upper: up,
  keys: [
    { t: 0, b: [[B.armR, 0, 0, -0.14]] },
    { t: 0.25, e: 'out', b: [[B.armR, 0, 0, -2.6], [B.foreR, 0, 0, -0.5]] },
    { t: 0.5, b: [[B.armR, 0, 0, -2.5], [B.foreR, 0, 0, 0.3]] },
    { t: 0.75, b: [[B.armR, 0, 0, -2.6], [B.foreR, 0, 0, -0.5]] },
    { t: 1.2, e: 'io', b: [[B.armR, 0, 0, -0.14], [B.foreR, -0.25, 0, 0]] },
  ],
};
export const N_SWEEP: Clip = {
  name: 'nSweep', dur: 1.8, loop: true, upper: up,
  keys: [
    { t: 0, hR: [-0.2, 1.1, 0.3], blade: [0.3, -0.9, 0.3], hL: [0.1, 0.9, 0.36], b: [[B.spine, 0.25, 0.2, 0]] },
    { t: 0.9, hR: [-0.3, 1.1, 0.2], blade: [-0.3, -0.9, 0.3], hL: [-0.04, 0.9, 0.3], b: [[B.spine, 0.25, -0.2, 0]] },
    { t: 1.8, hR: [-0.2, 1.1, 0.3], blade: [0.3, -0.9, 0.3], hL: [0.1, 0.9, 0.36], b: [[B.spine, 0.25, 0.2, 0]] },
  ],
};
export const N_CROUCH: Clip = {
  name: 'nCrouch', dur: 2, loop: true,
  keys: [
    { t: 0, b: [[B.thighL, -1.9, 0, 0.3], [B.shinL, 2.3, 0, 0], [B.thighR, -1.9, 0, -0.3], [B.shinR, 2.3, 0, 0], [B.spine, 0.5, 0, 0], [B.neck, -0.3, 0, 0], [B.armL, -0.9, 0, 0.2], [B.foreL, -0.6, 0, 0], [B.armR, -0.9, 0, -0.2], [B.foreR, -0.9, 0, 0]], hip: [0, -0.56, 0] },
    { t: 1, b: [[B.foreR, -0.5, 0, 0], [B.neck, -0.2, 0.2, 0]], hip: [0, -0.55, 0] },
    { t: 2, b: [[B.foreR, -0.9, 0, 0], [B.neck, -0.3, 0, 0]], hip: [0, -0.56, 0] },
  ],
};

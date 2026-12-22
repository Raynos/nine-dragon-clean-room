// The ways to hold oneself and to strike that more than one of them uses. Hands are measured from between the shoulders:
// left, up, forward (m); a tool points so many degrees to the left and up.
import type { Pose, Swing } from './body';

export const HANDS_UP: Partial<Pose> = { trunk: [-4, 0, 0], nod: [6, 0], R: [-0.34, 0.3, 0.16], L: [0.34, 0.3, 0.16] };
export const SIT: Partial<Pose> = { hip: [0, -0.64, -0.12], trunk: [26, 0, 0], nod: [22, 0], R: [-0.24, -0.42, 0.34], L: [0.24, -0.42, 0.34], fR: [-0.24, 0.42], fL: [0.24, 0.42] };
export const RUN: Partial<Pose> = { hip: [0, -0.05, 0], trunk: [13, 0, 0], R: [-0.24, -0.28, 0.24], L: [0.24, -0.28, 0.24] };
export const RUN_LOW: Partial<Pose> = { hip: [0, -0.22, 0], trunk: [44, 0, 0], nod: [-16, 0] };
export const CLIMB: Partial<Pose> = { hip: [0, 0.05, 0.05], trunk: [8, 0, 0], nod: [-22, 0], R: [-0.13, 0.52, 0.24], L: [0.13, 0.2, 0.28], fR: [-0.12, 0.3], fL: [0.12, 0.2] };
export const COMMON: Readonly<Record<string, Partial<Pose>>> = { hands_up: HANDS_UP, sit: SIT, run: RUN, run_low: RUN_LOW, climb: CLIMB };

/** level, from his right round to his left */
export const ROUND: Swing = [
  { hip: [-0.05, -0.1, -0.06], trunk: [2, -42, 0], R: [-0.6, 0.06, -0.24], L: [0.24, -0.1, 0.34], tool: [-150, 28], fR: [-0.24, -0.22], fL: [0.2, 0.24] },
  { hip: [0.04, -0.14, 0.12], trunk: [16, 14, 0], R: [-0.1, -0.08, 0.6], L: [0.34, -0.26, 0.02], tool: [6, 0], fR: [-0.22, -0.26], fL: [0.2, 0.4] },
  { hip: [0.06, -0.12, 0.1], trunk: [14, 44, 0], R: [0.42, -0.18, 0.32], L: [0.36, -0.36, -0.16], tool: [104, -14], fR: [-0.2, -0.2], fL: [0.2, 0.36] },
];
/** from over the shoulder, down */
export const DOWN: Swing = [
  { hip: [0, -0.04, -0.08], trunk: [-6, -18, 0], R: [-0.22, 0.46, -0.1], L: [0.26, -0.04, 0.32], tool: [-14, 138], fR: [-0.2, -0.24], fL: [0.18, 0.18] },
  { hip: [0, -0.16, 0.12], trunk: [22, 6, 0], R: [-0.08, -0.06, 0.62], L: [0.32, -0.3, -0.02], tool: [0, 6], fR: [-0.2, -0.3], fL: [0.18, 0.4] },
  { hip: [0, -0.24, 0.12], trunk: [40, 12, 0], R: [0.06, -0.46, 0.5], L: [0.34, -0.36, -0.12], tool: [8, -58], fR: [-0.2, -0.3], fL: [0.18, 0.42] },
];
/** both hands, from right behind the head */
export const FELL: Swing = [
  { hip: [0, 0, -0.1], trunk: [-16, 0, 0], nod: [6, 0], R: [-0.1, 0.5, -0.14], tool: [0, 160], fR: [-0.22, -0.16], fL: [0.2, 0.18] },
  { hip: [0, -0.2, 0.14], trunk: [32, 0, 0], R: [-0.06, -0.1, 0.6], tool: [0, 0], fR: [-0.22, -0.3], fL: [0.2, 0.42] },
  { hip: [0, -0.34, 0.12], trunk: [56, 0, 0], R: [-0.03, -0.5, 0.42], tool: [0, -70], fR: [-0.22, -0.3], fL: [0.2, 0.44] },
];
/** straight, from the hip */
export const POINT_IN: Swing = [
  { hip: [-0.03, -0.12, -0.12], trunk: [6, -40, 0], R: [-0.36, -0.2, -0.22], L: [0.12, -0.06, 0.44], tool: [4, 2], fR: [-0.2, -0.3], fL: [0.18, 0.2] },
  { hip: [0, -0.22, 0.24], trunk: [22, 26, 0], R: [-0.08, -0.03, 0.7], L: [0.36, -0.2, -0.2], tool: [0, 0], fR: [-0.2, -0.42], fL: [0.16, 0.52] },
  { hip: [0, -0.2, 0.2], trunk: [22, 24, 0], R: [-0.09, -0.06, 0.64], L: [0.36, -0.22, -0.18], tool: [0, -4], fR: [-0.2, -0.4], fL: [0.16, 0.5] },
];
/** both hands and all his weight */
export const HEAVE: Swing = [
  { hip: [0, -0.14, -0.12], trunk: [10, 0, 0], R: [-0.26, -0.14, 0.12], L: [0.26, -0.14, 0.12], fR: [-0.2, -0.2], fL: [0.2, 0.2] },
  { hip: [0, -0.16, 0.2], trunk: [28, 0, 0], R: [-0.17, -0.03, 0.62], L: [0.17, -0.03, 0.62], fR: [-0.2, -0.4], fL: [0.2, 0.46] },
  { hip: [0, -0.14, 0.18], trunk: [26, 0, 0], R: [-0.2, -0.05, 0.56], L: [0.2, -0.05, 0.56], fR: [-0.2, -0.38], fL: [0.2, 0.44] },
];
/** the butt of a long gun, brought round */
export const BUTT: Swing = [
  { hip: [0, -0.08, -0.08], trunk: [4, -30, 0], R: [-0.36, 0.1, -0.02], tool: [-60, 40], fR: [-0.2, -0.2], fL: [0.2, 0.2] },
  { hip: [0, -0.12, 0.16], trunk: [18, 26, 0], R: [0.04, 0.02, 0.5], tool: [-120, 30], fR: [-0.2, -0.3], fL: [0.2, 0.42] },
  { hip: [0, -0.12, 0.14], trunk: [16, 38, 0], R: [0.2, -0.04, 0.42], tool: [-100, 10], fR: [-0.2, -0.3], fL: [0.2, 0.4] },
];

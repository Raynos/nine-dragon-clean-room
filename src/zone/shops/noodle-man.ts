// The noodle man: one man, wherever one meets him, behind a counter of the open zone or in a mission. His head is `HEAD` (src/faces/heads), his body
// and clothes are this role.
import type { GangRole } from '../../hero/gang';
import { plain } from './stand';

export const HEAD = 'cook';
export const NOODLE_MAN: GangRole = {
  seed: 1327, params: { height: 1.7, build: 0.95, muscle: 0.3, sex: 0, age: 54, skin: 0.36 },
  outfit: plain([0.52, 0.5, 0.46], { apron: { col: [0.42, 0.4, 0.35], edge: [0.3, 0.05, 0.04] }, towel: { col: [0.6, 0.57, 0.5], stripe: [0.4, 0.06, 0.05] }, /* folded out of paper */ cap: { col: [0.72, 0.7, 0.64], band: [0.6, 0.58, 0.52] } }),
};
/** the same man with his cap off */
export const BAREHEADED: GangRole = { ...NOODLE_MAN, outfit: { ...NOODLE_MAN.outfit, cap: null } };

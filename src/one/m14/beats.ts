// The beats of the fourteenth mission, Left Arm, in the order they are played (missions/m11-m15.md, M14).
import type { Beat } from '../run';

export const M14 = [
  /** three counters, in any order; and he has no answer */
  { id: 'counters', place: 'ring', goal: true, step: 'ring' },
  /** on the click, from the window's sill to the last bed */
  { id: 'trail', place: 'ward', goal: true },
  /** his own blood, and out through a window */
  { id: 'hound', place: 'long', goal: true, step: 'blood' },
  { id: 'room', place: 'white', goal: false }, { id: 'lin', place: 'white', goal: true, step: 'lin' }, { id: 'light', place: 'white', goal: false },
  /** from the white door down to the breaker, with only his left */
  { id: 'round', place: 'ring', goal: true, step: 'breaker' }, { id: 'bench', place: 'ring', goal: true }, { id: 'stool', place: 'white', goal: false, step: 'hand' },
  { id: 'bags', place: 'ward', goal: true }, { id: 'yes', place: 'ring', goal: false, step: 'ward' },
] as const satisfies readonly Beat[];
export type M14Beat = (typeof M14)[number]['id'];

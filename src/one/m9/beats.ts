// The beats of the ninth mission, Goodnight, in the order they are played (missions/m06-m10.md, M9). What each of them is, the files beside this one say; where, stories/city/goodnight.ts.
import type { Beat } from '../run';

export const M9 = [
  /** down through the rock on a coffin sledge */
  { id: 'ride', place: 'rock', goal: true, step: 'ride', loads: 'street' },
  /** the prettiest street, a family on its bags, and her collectors before the gate */
  { id: 'stair', place: 'street', goal: true, step: 'stair', loads: 'room' },
  { id: 'cup', place: 'room', goal: true, step: 'cup' },
  { id: 'handle', place: 'room', goal: true, step: 'handle' },
  { id: 'himself', place: 'room', goal: true, step: 'himself' },
  /** goodnight, riverside */
  { id: 'dark', place: 'room', goal: false },
  { id: 'take', place: 'room', goal: true, step: 'take', loads: 'street' },
  /** nine people behind the bars, and a steel door that has its own time */
  { id: 'out', place: 'street', goal: true, step: 'out' },
  { id: 'leave', place: 'rail', goal: true, step: 'leave' },
] as const satisfies readonly Beat[];
export type M9Beat = (typeof M9)[number]['id'];
export type M9Place = (typeof M9)[number]['place'];

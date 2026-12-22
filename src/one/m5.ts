// The beats of the fifth mission, Nine O'Clock, in the order they are played (missions/m01-m05.md, M5). What each of them is, m5-play.ts brings.
import rubberSoles from '../../story/talks/m5/rubber-soles.json';
import strip from '../../story/talks/m5/strip.json';
import unopened from '../../story/talks/m5/unopened.json';
import whoIsIt from '../../story/talks/m5/who-is-it.json';
import type { Beat } from './run';

export const M5 = [
  /** the table with the envelopes, and Kang's boots */
  { id: 'unopened', place: 'home', after: unopened.skip, loads: 'switch' },
  { id: 'gallery', place: 'switch', goal: true, step: 'meter' },
  /** the bridge, the lamp, the spear, the lock, and Yun under the gate */
  { id: 'gate', place: 'switch', goal: true, step: 'gate' },
  { id: 'hall', place: 'switch', after: rubberSoles.skip },
  { id: 'wu', place: 'switch', goal: true },
  /** she steps after her pole, and he has her by the collar */
  { id: 'collar', place: 'switch', goal: false, step: 'strip' },
  { id: 'strip', place: 'switch', after: strip.skip, loads: 'steps' },
  /** the hall goes black behind him */
  { id: 'lights', place: 'switch', goal: true },
  { id: 'glide', place: 'steps', goal: true, step: 'tunnel' },
  { id: 'step', place: 'steps', after: whoIsIt.skip, loads: 'roof' },
  /** up through the house */
  { id: 'house', place: 'roof', goal: true },
  /** Shing says goodnight from every window, and Yun sits on the parapet */
  { id: 'goodnight', place: 'roof', goal: true },
  { id: 'nine', place: 'roof', goal: false, step: 'roof' },
] as const satisfies readonly Beat[];
export type M5Beat = (typeof M5)[number]['id'];

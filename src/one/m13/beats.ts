// The beats of the thirteenth mission, Nobody Believes a Screen, in the order they are played (missions/m11-m15.md, M13). What each of them is, index.ts brings.
import oneWay from '../../../story/talks/m13/one-way.json';
import slowly from '../../../story/talks/m13/slowly.json';
import tea from '../../../story/talks/m13/tea.json';
import ten from '../../../story/talks/m13/ten.json';
import type { Beat } from '../run';

export const M13 = [
  /** out of the bronze doors, into the falling water, and the river seen from outside */
  { id: 'fall', place: 'falls', goal: true },
  /** fifty-four metres of wet rock beside it, two ledges, and a door whose bolt is on the inside */
  { id: 'climb', place: 'falls' },
  /** nine guards at the top of the pump shaft, and Yun's rope left hanging on purpose */
  { id: 'shaft', place: 'falls', loads: 'bridge' },
  { id: 'relay', place: 'bridge', step: 'front' },
  { id: 'ten', place: 'bridge', goal: false, after: ten.skip },
  /** he fights in the beam: they see an arm go up behind him before he does */
  { id: 'beam', place: 'bridge', step: 'guards', goal: true, loads: 'studio' },
  /** eleven seconds of the truth, and then Uncle Shing */
  { id: 'is-it-on', place: 'bridge', goal: false },
  { id: 'lift', place: 'studio', goal: true },
  { id: 'tea', place: 'studio', step: 'tea', after: tea.skip },
  /** the towel, the spike, the arrest sheet; and the telephone */
  { id: 'desk', place: 'studio', goal: true, loads: 'valley' },
  { id: 'one-night', place: 'studio', step: 'ask', goal: false, takes: 'nothing' },
  /** four glides on Kang's umbrella, right across the valley */
  { id: 'glide', place: 'valley', step: 'window', goal: true },
  { id: 'ten-past', place: 'valley', goal: false },
  { id: 'one-way', place: 'valley', after: oneWay.skip, loads: 'valves' },
  { id: 'slowly', place: 'valves', step: 'fong', goal: true, after: slowly.skip },
  { id: 'clinics', place: 'valves', step: 'clinics', goal: true },
] as const satisfies readonly Beat[];
export type M13Beat = (typeof M13)[number]['id'];

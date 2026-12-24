// The beats of the thirteenth mission, Nobody Believes a Screen, in the order they are played (missions/m11-m15.md, M13). Where they are in the city, where.ts says; what each of them is and
// how they are put together, src/one/stories/city/nobody-believes-a-screen.ts brings.
import type { Beat } from '../run';

export const M13 = [
  /** out of the bronze doors, into the falling water, and the river seen from outside */
  { id: 'fall', place: 'falls', goal: true },
  /** fifty metres of wet rock beside it, two shelves to rest on, and a door whose bolt is on the inside */
  { id: 'climb', place: 'rock' },
  /** nine guards at the top of the pump shaft, and Yun's rope left hanging on purpose */
  { id: 'shaft', place: 'pit' },
  { id: 'relay', place: 'boards', step: 'front' }, { id: 'ten', place: 'boards', goal: false },
  /** he fights in the beam: they see an arm go up behind him before he does */
  { id: 'beam', place: 'boards', step: 'guards', goal: true },
  /** eleven seconds of the truth, and then Uncle Shing */
  { id: 'is-it-on', place: 'boards', goal: false },
  { id: 'lift', place: 'studio', goal: true }, { id: 'tea', place: 'studio', step: 'tea' },
  /** the towel, the spike, the arrest sheet; and the telephone */
  { id: 'desk', place: 'studio', goal: true }, { id: 'one-night', place: 'studio', step: 'ask', goal: false },
  /** four glides on Kang's umbrella, right across the gorge */
  { id: 'glide', place: 'gorge', step: 'window', goal: true },
  { id: 'ten-past', place: 'frame', goal: false }, { id: 'one-way', place: 'frame', goal: false },
  { id: 'slowly', place: 'valves', step: 'fong', goal: true }, { id: 'clinics', place: 'ring', step: 'clinics', goal: true },
] as const satisfies readonly Beat[];
export type M13Beat = (typeof M13)[number]['id'];

// Mission 18's beats in their order, where each is played and which step of the quest is done with it.
import type { Beat } from '../run';

export const M18 = [
  { id: 'door', place: 'gate', goal: true }, { id: 'climb', place: 'well', goal: true }, { id: 'lift', place: 'well', goal: true },
  { id: 'loud', place: 'thirty-one', goal: true }, { id: 'loud-talk', place: 'thirty-one', goal: false }, { id: 'door-talk', place: 'forty', goal: true },
  { id: 'softly', place: 'forty', goal: false }, { id: 'bottles', place: 'forty', goal: false }, { id: 'edge', place: 'forty', goal: false }, { id: 'tassel', place: 'forty', goal: false },
  { id: 'knock', place: 'forty', goal: false }, { id: 'that-night', place: 'roof', goal: false }, { id: 'next', place: 'forty', goal: false, step: 'forty' },
  { id: 'street', place: 'gate-night', goal: true, step: 'home' },
] as const satisfies readonly Beat[];
export type M18Beat = (typeof M18)[number]['id'];

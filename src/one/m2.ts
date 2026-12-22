// The beats of the second mission, The Rent, in the order they are played (missions/m01-m05.md, M2). What each of them is, m2-play.ts brings.
import envelope from '../../story/talks/m2/envelope.json';
import footbridge from '../../story/talks/m2/footbridge.json';
import lateFee from '../../story/talks/m2/late-fee.json';
import oneMinute from '../../story/talks/m2/one-minute.json';
import rent from '../../story/talks/m2/rent.json';
import sixForty from '../../story/talks/m2/six-forty.json';
import type { Beat } from './run';

export const M2 = [
  /** black, and Yun's voice */
  { id: 'kilos', place: 'wall' },
  /** on her back, in three pieces that go over into one another: each has words of its own */
  { id: 'carried', place: 'wall', goal: true },
  { id: 'burnt', place: 'wall' },
  { id: 'fair', place: 'wall' },
  /** she lets him down, pulls his brace straight, and he does the last wall by himself */
  { id: 'alone', place: 'wall' },
  { id: 'view', place: 'wall', step: 'climb', loads: 'station' },
  { id: 'platform', place: 'station', goal: true },
  { id: 'rent', place: 'station', step: 'tea', after: rent.skip },
  { id: 'bridge', place: 'station', goal: true },
  { id: 'fei', place: 'station', step: 'footbridge', after: footbridge.skip },
  /** from the bridge on to the last car as it goes by */
  { id: 'drop', place: 'station', goal: true, step: 'train', loads: 'nine' },
  { id: 'thieves', place: 'nine' },
  { id: 'one-minute', place: 'nine', after: oneMinute.skip, loads: 'roof' },
  { id: 'king', place: 'roof', goal: true, step: 'king' },
  /** the train stands in the terminus */
  { id: 'six-forty', place: 'roof', after: sixForty.skip },
  { id: 'bag', place: 'nine', goal: true, step: 'bag' },
  { id: 'envelope', place: 'nine', after: envelope.skip, loads: 'market' },
  { id: 'home', place: 'market', goal: true },
  { id: 'late-fee', place: 'market', step: 'carried-home', after: lateFee.skip },
] as const satisfies readonly Beat[];
export type M2Beat = (typeof M2)[number]['id'];

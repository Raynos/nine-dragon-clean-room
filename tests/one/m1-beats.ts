// The beats the first mission had while it was played on a page of its own: the longest list the runner (src/one/run.ts) is tried with. It plays in the city now (src/one/stories/city).
import bothHands from '../../story/talks/m1/both-hands.json';
import bucket from '../../story/talks/m1/bucket.json';
import wreck from '../../story/talks/m1/wreck.json';
import type { Beat } from '../../src/one/run';

export const M1 = [
  /** the film over the valley, 12 s */
  { id: 'c1', place: 'car' },
  /** (the market is made from here on, after the men of the roof: in a fight every body and every shop front would be a jolt) */
  { id: 'bucket', place: 'car', after: bucket.skip, loads: 'market' },
  /** from the seat through the hatch: done when he stands on the roof */
  { id: 'hatch', place: 'car', step: 'roof', goal: true },
  { id: 'three', place: 'car' },
  /** the line stops: five over the plank */
  { id: 'five', place: 'car', step: 'three' },
  /** over to the other car and its guard: done when he has pulled the handle */
  { id: 'gap', place: 'car', step: 'car', goal: true },
  /** six seconds to hook back. Lost, or left in the middle: again from the gap would be mean, so from here */
  { id: 'over', place: 'car' },
  { id: 'ten', place: 'car' },
  { id: 'ho', place: 'car' },
  /** the film: Zhen lands, 14 s. If he comes back in here it begins with Ho */
  { id: 'c2', place: 'car', back: 'ho' },
  { id: 'both-hands', place: 'car', step: 'ten', after: bothHands.skip },
  /** nobody loses this one: it ends in the third film either way */
  { id: 'fight', place: 'car', goal: true },
  /** the film: the first defeat, 28 s. It begins on the roof and ends in the market */
  { id: 'c3', place: 'car', step: 'zhen' },
  /** four guards and the sergeant, then the boots on the stair */
  { id: 'wreck', place: 'market', goal: true },
  /** every light goes out, one comes on */
  { id: 'dark', place: 'market', goal: false },
  { id: 'fong', place: 'market', step: 'stand', after: wreck.skip },
] as const satisfies readonly Beat[];
export type M1Beat = (typeof M1)[number]['id'];

// The beats of the sixth mission, One More Cut, in the order they are played (missions/m06-m10.md, M6). What each of them is, index.ts brings.
import anotherHand from '../../../story/talks/m6/another-hand.json';
import fistUp from '../../../story/talks/m6/fist-up.json';
import hisPlay from '../../../story/talks/m6/his-play.json';
import supper from '../../../story/talks/m6/supper.json';
import type { Beat } from '../run';

export const M6 = [
  /** the first talk, the one after the show and supper are on the city's own terrace, dressed; the climb and the roof are the block's */
  { id: 'door', place: 'terrace', goal: true, step: 'home', loads: 'block', after: fistUp.skip },
  { id: 'race', place: 'block', goal: true, step: 'race' },
  /** he steps on to it and lets the brake off; the ride itself is black for now */
  { id: 'platform', place: 'block', goal: true, step: 'platform' },
  { id: 'last-scene', place: 'block' },
  { id: 'his-play', place: 'terrace', after: hisPlay.skip },
  { id: 'supper', place: 'terrace', goal: true, step: 'eat', after: supper.skip },
  { id: 'wall', place: 'block', goal: true, step: 'roof' },
  /** two short cuts and the long thrust, twice over: forty seconds, and he may not leave the step */
  { id: 'exchange', place: 'block', goal: true, step: 'exchange', loads: 'fall' },
  { id: 'free', place: 'block', goal: true, step: 'one-try' },
  { id: 'cart', place: 'block', goal: true, step: 'one-more-cut' },
  { id: 'c7', place: 'block' },
  { id: 'open-room', place: 'fall', goal: true, step: 'open-room' },
  { id: 'well', place: 'fall', goal: true, step: 'well' },
  { id: 'corridor', place: 'fall', goal: true, step: 'corridor', loads: 'theatre' },
  { id: 'one-stair', place: 'fall', goal: true, step: 'one-stair' },
  { id: 'old-floors', place: 'fall', goal: true, step: 'old-floors' },
  { id: 'theatre', place: 'theatre', goal: true, step: 'theatre', loads: 'street' },
  { id: 'c8', place: 'theatre' },
  { id: 'another-hand', place: 'street', goal: true, step: 'another-hand', after: anotherHand.skip },
] as const satisfies readonly Beat[];
export type M6Beat = (typeof M6)[number]['id'];

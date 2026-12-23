// The beats of the eleventh mission, The Count, in the order they are played (missions/m11-m15.md, M11). What each of them is, index.ts brings.
import queue from '../../../story/talks/m11/queue.json';
import rope from '../../../story/talks/m11/rope.json';
import sealed from '../../../story/talks/m11/sealed.json';
import six from '../../../story/talks/m11/six.json';
import warm from '../../../story/talks/m11/warm-wall.json';
import type { Beat } from '../run';

export const M11 = [
  /** pitch dark, and one lamp: bags, feet, a birdcage, and then all of them, in the right order */
  { id: 'dark', place: 'riverside', goal: true },
  { id: 'queue', place: 'riverside', goal: true, after: queue.skip },
  /** the flame shows the way to the pit */
  { id: 'way', place: 'riverside', step: 'hatch', goal: true },
  { id: 'sealed', place: 'riverside', goal: true, after: sealed.skip },
  /** fourteen men in masks sit on the only good air, and he has one breath */
  { id: 'pit', place: 'riverside', step: 'pit', goal: true, loads: 'drains' },
  { id: 'six', place: 'riverside', goal: true, after: six.skip },
  /** two forks: the flame leans away from the tunnel that is shut */
  { id: 'forks', place: 'drains', step: 'ahead', goal: true },
  { id: 'rope', place: 'drains', goal: true, after: rope.skip },
  /** forty metres, four rings, and the river comes in behind him */
  { id: 'drop', place: 'drains', goal: true },
  /** nine metres to keep clear, and the number is the clock: 811 */
  { id: 'door', place: 'drains', step: 'rings', goal: true },
  /** one short */
  { id: 'click', place: 'drains', goal: true },
  /** dry, and the oil runs out */
  { id: 'warm', place: 'drains', step: 'one-short', goal: false, after: warm.skip },
] as const satisfies readonly Beat[];
export type M11Beat = (typeof M11)[number]['id'];

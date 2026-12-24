// Mission 20's beats in their order, where each is played and which step of the quest is done with it. It ends with her last tenth: the last clash, the choice, the switch and what comes
// afterwards are not decided, and no beat stands for them.
import type { Beat } from '../run';

export const M20 = [
  { id: 'screen', place: 'street', goal: true }, { id: 'click', place: 'street', goal: false, step: 'street' },
  { id: 'stairs-one', place: 'stairs', goal: true }, { id: 'seniors', place: 'stairs', goal: false }, { id: 'stairs-two', place: 'stairs', goal: true }, { id: 'students', place: 'stairs', goal: true, step: 'tower' },
  { id: 'roof-talk', place: 'top', goal: false }, { id: 'last-lamp', place: 'top', goal: true, step: 'lamp' }, { id: 'paper', place: 'top', goal: false, step: 'paper' }, { id: 'c10', place: 'top', goal: false },
  // fight five, and each stage of it is a save
  { id: 'gap', place: 'top', goal: false }, { id: 'pairs', place: 'top', goal: false }, { id: 'runs', place: 'top', goal: false }, { id: 'hers', place: 'top', goal: false, step: 'duel' },
] as const satisfies readonly Beat[];
export type M20Beat = (typeof M20)[number]['id'];

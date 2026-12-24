// Mission 20's beats in their order, where each is played and which step of the quest is done with it. Whatever he does with her, the beats are the same ones; each has three ways to go
// (end.ts, lever.ts, answers.ts, evening.ts).
import type { Beat } from '../run';

export const M20 = [
  { id: 'screen', place: 'street', goal: true }, { id: 'click', place: 'street', goal: false, step: 'street' },
  { id: 'stairs-one', place: 'stairs', goal: true }, { id: 'seniors', place: 'stairs', goal: false }, { id: 'stairs-two', place: 'stairs', goal: true }, { id: 'students', place: 'stairs', goal: true, step: 'tower' },
  { id: 'roof-talk', place: 'top', goal: false }, { id: 'last-lamp', place: 'top', goal: true, step: 'lamp' }, { id: 'paper', place: 'top', goal: false, step: 'paper' }, { id: 'c10', place: 'top', goal: false },
  // fight five, and each stage of it is a save
  { id: 'gap', place: 'top', goal: false }, { id: 'pairs', place: 'top', goal: false }, { id: 'runs', place: 'top', goal: false }, { id: 'hers', place: 'top', goal: false, step: 'duel' },
  // C11, and his turn to be Master Ren; then the switch, and what the city says to it
  { id: 'clash', place: 'top', goal: false }, { id: 'choice', place: 'top', goal: false, step: 'zhen' }, { id: 'deed', place: 'top', goal: false }, { id: 'lever', place: 'top', goal: false, step: 'lever' }, { id: 'answers', place: 'top', goal: false },
  // some weeks later: by Kang's red door, and up on the ridge, where he counts alone
  { id: 'evening', place: 'door', goal: false }, { id: 'last', place: 'ridge', goal: false, step: 'home' },
] as const satisfies readonly Beat[];
export type M20Beat = (typeof M20)[number]['id'];

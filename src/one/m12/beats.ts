// The beats of the twelfth mission, The First Station, in the order they are played (missions/m11-m15.md, M12). What each of them is, index.ts brings.
import cable from '../../../story/talks/m12/cable.json';
import helmets from '../../../story/talks/m12/helmets.json';
import oneMan from '../../../story/talks/m12/one-man.json';
import running from '../../../story/talks/m12/running.json';
import tookAges from '../../../story/talks/m12/took-ages.json';
import type { Beat } from '../run';

export const M12 = [
  /** the flood knock, one stroke of a bell, and the wall is a door */
  { id: 'knock', place: 'nave' },
  { id: 'helmets', place: 'nave', after: helmets.skip },
  /** Captain Yip, and through the doors with her */
  { id: 'yip', place: 'nave', step: 'past', goal: true, loads: 'hall' },
  /** nine thousand people with their chopsticks in the air, and a bowl */
  { id: 'doors', place: 'hall', goal: false },
  /** the telephone: his hand over Kit's mouth, until the line is dead */
  { id: 'telephone', place: 'hall' },
  { id: 'one-man', place: 'hall', after: oneMan.skip, loads: 'nave' },
  /** up on the rim of a slow wheel, and the two handwheels together */
  { id: 'rim', place: 'nave', goal: true },
  { id: 'gate', place: 'nave', step: 'gate', goal: true, loads: 'hall' },
  { id: 'c9', place: 'nave' },
  /** its light, over the tables; and a needle somewhere else */
  { id: 'light', place: 'hall', goal: false },
  { id: 'running', place: 'hall', after: running.skip },
  /** one lamp, right at the top */
  { id: 'bunks', place: 'hall', goal: true },
  { id: 'took-ages', place: 'hall', step: 'yun', after: tookAges.skip },
  { id: 'wen', place: 'hall', step: 'wen', goal: true },
  /** the brass handle, forty lamps, five seconds */
  { id: 'lamps', place: 'hall', goal: true },
  { id: 'five-seconds', place: 'hall', step: 'lamps' },
  { id: 'cable', place: 'hall', step: 'cable', goal: true, after: cable.skip },
] as const satisfies readonly Beat[];
export type M12Beat = (typeof M12)[number]['id'];

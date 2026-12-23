// The beats of the sixteenth mission, Their Windows, in the order they are played (missions/m16-m20.md, M16). What each of them is, index.ts brings.
import tse from '../../../story/talks/m16/mr-tse.json';
import nine from '../../../story/talks/m16/nine.json';
import siu from '../../../story/talks/m16/siu.json';
import type { Beat } from '../run';

export const M16 = [
  /** late afternoon, wind: hired blades who don't call out first, and a string that nobody sees */
  { id: 'ridge', place: 'ridge', goal: true },
  /** one stage, and it runs: post by post back to the cable */
  { id: 'siu', place: 'ridge', goal: true },
  /** flat on his back. He whistles, and the lamps go out */
  { id: 'lamps', place: 'ridge', goal: false, after: siu.skip },
  /** the lift is empty; the one way off is the cable, 370 m through the dusk */
  { id: 'cable', place: 'ridge', step: 'lift', goal: true, loads: 'ledge' },
  { id: 'door', place: 'ledge', goal: true },
  /** not a sixth fight: she stands in the way, till he comes from above, and the door gives */
  { id: 'clash', place: 'ledge', step: 'door', goal: true, loads: 'beach' },
  { id: 'beach', place: 'beach', goal: true },
  /** the first evening that room has ever had */
  { id: 'wheel', place: 'beach', step: 'sun', goal: true },
  { id: 'supper', place: 'beach', goal: true, after: tse.skip, loads: 'night' },
  /** he counts from the top, she from the bottom */
  { id: 'count', place: 'night', goal: true },
  { id: 'nine', place: 'night', step: 'ridge', goal: false, after: nine.skip },
  { id: 'goes', place: 'night', step: 'climb', goal: true },
] as const satisfies readonly Beat[];
export type M16Beat = (typeof M16)[number]['id'];

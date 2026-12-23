// The beats of the tenth mission, The Gate, in the order they are played (missions/m06-m10.md, M10). What each of them is, index.ts brings.
import before from '../../../story/talks/m10/before.json';
import bench from '../../../story/talks/m10/bench.json';
import pump from '../../../story/talks/m10/the-pump.json';
import yard from '../../../story/talks/m10/yard.json';
import type { Beat } from '../run';

export const M10 = [
  /** over the ladles and along the chains, past two torch men, to the small quiet door */
  { id: 'floor', place: 'hall', step: 'find', goal: true, loads: 'foundry' },
  { id: 'bench', place: 'foundry', step: 'bench', goal: true, after: bench.skip },
  { id: 'lo', place: 'foundry', step: 'lo', goal: true, loads: 'gate' },
  /** ten to one: the pumps come in, and Sung's third roller hides him up to five metres from the gate */
  { id: 'yard', place: 'gate', step: 'yard', goal: true, after: yard.skip },
  /** he holds out the page. She looks at the gate */
  { id: 'before', place: 'gate', goal: true, after: before.skip },
  /** she is a wall: only what moves brings him to her left */
  { id: 'wall', place: 'gate', step: 'wall', goal: true },
  /** a pump rolls between them, and they talk across it */
  { id: 'pump', place: 'gate', goal: false, after: pump.skip },
  /** now she comes to him */
  { id: 'comes', place: 'gate', goal: true },
  /** a man hangs over the pit, and her side is open. He waits, whatever is pressed */
  { id: 'lip', place: 'gate', step: 'pump', goal: false },
  { id: 'cheek', place: 'gate', step: 'cheek', goal: true },
  /** blades locked, step by step backwards, and the Slide */
  { id: 'under', place: 'gate', step: 'under', goal: true },
] as const satisfies readonly Beat[];
export type M10Beat = (typeof M10)[number]['id'];

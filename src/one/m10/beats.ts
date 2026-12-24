// The beats of the tenth mission, The Gate, in the order they are played (missions/m06-m10.md, M10); where each of them plays; the step of the quest it is over with; and whether a task stands on the screen (tests/one/marks.test.ts asks each of those how he finds it).
export const M10 = [
  /** up the Foundry's street, past two torch men, to the small quiet door */
  { id: 'floor', place: 'hall', step: 'find', goal: true },
  { id: 'bench', place: 'foundry', step: 'bench', goal: true },
  { id: 'lo', place: 'foundry', step: 'lo', goal: true },
  /** ten to one: the pumps come in, and Sung's third roller hides him up to five metres from the gate */
  { id: 'yard', place: 'gate', step: 'yard', goal: true },
  /** he holds out the page. She looks at the gate */
  { id: 'before', place: 'gate', goal: true },
  /** she is a wall: only what moves brings him to her left */
  { id: 'wall', place: 'gate', step: 'wall', goal: true },
  /** a pump rolls between them, and they talk across it */
  { id: 'pump', place: 'gate', goal: false },
  /** now she comes to him */
  { id: 'comes', place: 'gate', goal: true },
  /** a man hangs over the pit, and her side is open. He waits, whatever is pressed */
  { id: 'lip', place: 'gate', step: 'pump', goal: false },
  { id: 'cheek', place: 'gate', step: 'cheek', goal: true },
  /** blades locked, step by step backwards, and the Slide */
  { id: 'under', place: 'gate', step: 'under', goal: true },
] as const;
export type M10Beat = (typeof M10)[number]['id'];
export type M10Place = (typeof M10)[number]['place'];

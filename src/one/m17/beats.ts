// The beats of the seventeenth mission, The Cut, in the order they are played (missions/m16-m20.md, M17). What each of them is, index.ts brings.
import beforeMok from '../../../story/talks/m17/before-mok.json';
import breaks from '../../../story/talks/m17/break.json';
import cells from '../../../story/talks/m17/cells.json';
import ho from '../../../story/talks/m17/ho.json';
import leaveItOff from '../../../story/talks/m17/leave-it-off.json';
import longCell from '../../../story/talks/m17/long-cell.json';
import stamp from '../../../story/talks/m17/stamp.json';
import type { Beat } from '../run';

export const M17 = [
  /** wet, grey, blind: red lines in the mist, and then a lit window and music */
  { id: 'cloud', place: 'ledge', step: 'climb', goal: true, loads: 'ballroom' },
  /** the hat, the sword, a black coat; and a woman in grey silk holds out her hand */
  { id: 'coat', place: 'ballroom', goal: true },
  { id: 'hold', place: 'ballroom' },
  /** she always offers him the empty one */
  { id: 'figure', place: 'ballroom' },
  { id: 'chorus', place: 'ballroom', step: 'dance', loads: 'garden' },
  /** a chair by the glass, and a child's drawing of a sun */
  { id: 'chair', place: 'ballroom', goal: false },
  { id: 'stair', place: 'garden', goal: true, loads: 'cells' },
  { id: 'ho', place: 'garden', after: ho.skip },
  /** two doors, side by side */
  { id: 'doors', place: 'cells', goal: true },
  { id: 'on-her-back', place: 'cells', goal: false, after: cells.skip },
  { id: 'long-cell', place: 'cells', goal: true, after: longCell.skip },
  /** two metres wide: he stands in the middle, and eleven people behind him have no shoes */
  { id: 'footbridge', place: 'garden', step: 'cells', goal: true },
  { id: 'before', place: 'garden', goal: true, after: beforeMok.skip },
  { id: 'cut', place: 'garden' },
  { id: 'draw', place: 'garden' },
  { id: 'break', place: 'garden', goal: false, after: breaks.skip },
  /** hers: he has to live through it once */
  { id: 'hers', place: 'garden', step: 'mok' },
  { id: 'stamp', place: 'garden', goal: false, after: stamp.skip },
  { id: 'leave-it-off', place: 'garden', step: 'tonight', goal: false, after: leaveItOff.skip },
] as const satisfies readonly Beat[];
export type M17Beat = (typeof M17)[number]['id'];

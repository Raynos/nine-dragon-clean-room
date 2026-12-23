// The beats of the seventh mission, Six Hundred and Eleven, in the order they are played (missions/m06-m10.md, M7). What each of them is, index.ts brings.
import book from '../../../story/talks/m7/book.json';
import forty from '../../../story/talks/m7/forty.json';
import frame from '../../../story/talks/m7/frame.json';
import goodNews from '../../../story/talks/m7/good-news.json';
import type { Beat } from '../run';

export const M7 = [
  /** dawn, on the hill that was the house: he walks up to Mrs Fong and Yun */
  { id: 'book', place: 'gap', after: book.skip },
  { id: 'slabs', place: 'gap', step: 'lift', goal: true, loads: 'heap' },
  /** in under them, as far as there is light */
  { id: 'way-in', place: 'gap', goal: true },
  { id: 'way-down', place: 'heap', goal: true },
  /** the red door in its frame, the counter, the drain, the drone */
  { id: 'sill', place: 'heap', step: 'knocking', goal: true, loads: 'gap' },
  { id: 'roll-call', place: 'gap', step: 'missing', goal: true },
  { id: 'good-news', place: 'gap', step: 'fei', goal: true, after: goodNews.skip, loads: 'lift' },
  /** over from the plank onto the company's lift, the forty under the glass, and the first two who find him there */
  { id: 'faces', place: 'lift', step: 'faces', goal: true },
  /** the drone at the second bridge. (No words of the story stand for it: its own line does) */
  { id: 'drone', place: 'lift', goal: false },
  /** the guards over the third, and the winchman on the way to the head */
  { id: 'guards', place: 'lift', goal: false },
  { id: 'winchman', place: 'lift', goal: false, loads: 'room' },
  /** the changing room: the log, the seals, and what he tells them */
  { id: 'forty', place: 'room', step: 'forty', goal: true, takes: 'wave', after: forty.skip, loads: 'roofs' },
  /** down over three roofs under Kang's umbrella */
  { id: 'glide', place: 'roofs', step: 'glide', goal: true, loads: 'evening' },
  /** the same evening: a door without a house, and the table behind it */
  { id: 'frame', place: 'evening', step: 'knock', goal: true, after: frame.skip },
] as const satisfies readonly Beat[];
export type M7Beat = (typeof M7)[number]['id'];

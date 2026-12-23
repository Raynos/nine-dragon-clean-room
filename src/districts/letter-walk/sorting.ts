// The post in the letter room: he goes round the counter, and the clerk leaves nine of the pigeonholes to him.
import type { SortingAt } from '../../life/sorting';
import { DEEP, ROOM, at, frame } from './plan';

const RAD = Math.PI / 180, OUT = frame(ROOM).turn * RAD, /** m from one pigeonhole to the next, across and up: 12 by 9 of them (shapes.ts, `room`) */ STEP = [3.7 / 12, 2.35 / 9] as const;
export const post: SortingAt = {
  id: 'letter-walk.post', name: 'The right box', word: 'Sort the post', start: at(ROOM, 1.15, -3.45, .05), facing: OUT + Math.PI,
  // columns 4 to 6 and rows 3 to 5, from the lower left: at the height of his eyes, and clear of the clerk
  wall: at(ROOM, -1.85 + STEP[0] * 4.5, -DEEP + .366, .75 + STEP[1] * 3.5), turn: OUT, step: STEP, rest: -.56, letters: 18, medals: { gold: 21, silver: 29, bronze: 42 }, prize: 'post-coat',
};

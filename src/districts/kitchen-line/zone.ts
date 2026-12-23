// Kitchen Line as a place of its own in his save: a counter where he eats, served by the cook who stands there (people.ts). Its camps, contracts and finds
// come to it here; the spots kept free for them are in card.ts.
import type { Ground } from '../../zone/grounds';
import { FOOT } from './card';
import { at, STANDS } from './where';

const RAD = Math.PI / 180, stall = STANDS[2]!, mark = (a: number, out: number, turn: number) => { const [x, , z] = at(stall, a, out); return { at: { x, y: FOOT + 0.02, z }, facing: (stall.turn + turn) * RAD }; };
export const zone: Ground = {
  id: 'kitchen-line', name: 'Kitchen Line', levels: [1, 3], camps: [], rares: [], jobs: [],
  spots: { /** between two stools at the third stall of the yard, and the cook behind it */ noodles: mark(-0.24, 1.4, 180), 'noodles-keeper': mark(-0.35, -0.55, 0), /** where the lens stands while he eats: past the awning's posts */ 'noodles-lens': mark(1.21, 2.95, 180) },
};

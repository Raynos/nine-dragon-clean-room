// Who is on the bank at the wall stair: two porters who rest before the climb, a woman over her nets, and one who carries eels in from the lane.
// The most important first; an id never changes once it is out. src/zone/open/people.ts reads it.
import type { Vec } from '../../core/hook';
import type { People } from '../../zone/people';
import { SEAT, SEATS, Y } from './plan';

const at = (x: number, z: number): Vec => ({ x, y: Y + .02, z }), NORTH = Math.PI, EAST = Math.PI / 2;
export const people: People = {
  sky: .5, work: true,
  stands: [
    { id: 'rests', at: at(SEATS[0][0], SEATS[0][1]), facing: NORTH, does: 'cup', role: 'sitter', seat: SEAT, voice: 'porter', dry: true }, { id: 'rests-too', at: at(SEATS[1][0], SEATS[1][1]), facing: NORTH - .3, does: 'tells', role: 'sitter', seat: SEAT, voice: 'bun', dry: true },
    { id: 'nets', at: at(199.1, 185.3), facing: EAST, does: 'over', role: 'watcher', voice: 'granny', dry: true },
  ],
  rounds: [{ id: 'eels', along: [at(189.6, 181.6), at(192, 183.6), at(193.4, 185.6), at(195.6, 186.2)], pace: .9, carries: 'crate', stops: [{ at: 0, secs: 9 }, { at: 3, secs: 7, does: 'hip', facing: EAST }] }],
};

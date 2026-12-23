// Who is on the wire bridge: the electrician at her table, somebody on the bench over the gorge, one at the railing, and a porter who goes to and fro. The most important first; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { People } from '../../zone/people';
import { BENCH, TABLE } from './plan';
import { D, on } from './where';

const AHEAD = Math.atan2(D[0], D[1]), SEAT = .46, at = (s: number, a: number): Vec => { const [x, y, z] = on(s, a, .02); return { x, y, z }; };
export const people: People = {
  stands: [
    { id: 'electrician', at: at(TABLE.s - .75, TABLE.a - .1), facing: AHEAD, does: 'over', role: 'watcher' }, { id: 'balcony-bench', at: at(BENCH.s, BENCH.a - .05), facing: AHEAD - Math.PI / 2, does: 'cup', role: 'sitter', seat: SEAT },
    { id: 'at-the-corner', at: at(9.5, 1.15), facing: AHEAD - Math.PI / 2, does: 'rail', role: 'watcher' },
  ],
  rounds: [{ id: 'over-and-back', along: [at(3, .5), at(20, .6), at(37, .2), at(52, .6), at(66, .5), at(52, -.6), at(37, -.6), at(20, -.5)], pace: 1, stops: [{ at: 2, secs: 8, does: 'pockets' }, { at: 4, secs: 6 }] }],
};

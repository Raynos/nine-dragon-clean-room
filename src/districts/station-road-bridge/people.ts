// Who is at the bridge south of Station Road of an evening: two on the benches, one at the railing, and somebody who walks to the tower's shut gate and back.
// The most important first. Data only; an id never changes once it is out. src/zone/open/people.ts reads it.
import type { Vec } from '../../core/hook';
import type { People, Stands } from '../../zone/people';
import { bridge, corner, STANDS } from './plan';

/** the height of the bench's seat over the deck (m), and how far before its middle one sits */
const SEAT = .46, FORE = .08;
const over = (along: number, across: number): Vec => { const [x, y, z] = bridge.on(along, across, .02).at; return { x, y, z }; }, round = (along: number, across: number): Vec => { const [x, y, z] = corner.on(along, across, .02).at; return { x, y, z }; };
/** on the bench, `side` m from its middle, with the sea before them */
const sits = (id: string, bench: number, side: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const q = STANDS[bench]!; return { id, at: over(q.along + side, q.across + FORE), facing: 0, does, role: 'sitter', seat: SEAT, ...more }; };
const GATE = [[44, -.6], [38, -.8], [32, -.4], [26, -.9], [20, -.6], [14, -.8], [8, -.5]] as const;
export const people: People = {
  stands: [
    sits('bench-1', 0, -.38, 'fan', { voice: 'granny' }), { id: 'looks-out', at: over(33.4, 3.3), facing: -.35, does: 'rail', role: 'watcher' },
    sits('bench-2', 1, .1, 'phone'), sits('bench-3', 0, .4, 'hears'),
  ],
  rounds: [{ id: 'to-the-gate', along: [round(11.2, 1.4), round(8, -.6), ...GATE.map(([a, c]) => over(a, c))], pace: .95, stops: [{ at: 0, secs: 7 }, { at: 4, secs: 6, does: 'phone' }, { at: 8, secs: 9, does: 'up', facing: -Math.PI / 2 }] }],
};

// Who is in the street north of Station Road of an evening: two on the benches over the drop, one at the railing, a porter on the dock, one who waits at the
// stair's foot, and somebody who walks from the arch to the stair and back. The most important first. src/zone/open/people.ts reads it.
import type { Vec } from '../../core/hook';
import type { People } from '../../zone/people';
import { BENCHES, on, Y } from './plan';

const SEAT = .46, at = (x: number, z: number, up = .12): Vec => ({ x, y: Y + up, z }), way = (along: number, across: number): Vec => { const [x, y, z] = on(along, across, .02).at; return { x, y, z }; };
const [NEAR, FAR] = BENCHES, sea = NEAR[2] * Math.PI / 180;
export const people: People = {
  stands: [
    { id: 'porter', at: at(142.9, -65.3, 1.07), facing: -1.5, does: 'fold', role: 'watcher' }, { id: 'bench-1', at: at(NEAR[0] - .25, NEAR[1] + .15), facing: sea, does: 'fan', role: 'sitter', seat: SEAT },
    { id: 'looks-out', at: at(118.6, -60.4), facing: sea, does: 'rail', role: 'watcher' }, { id: 'stair-foot', at: at(110.8, -103.4), facing: 2.6, does: 'pockets', role: 'watcher' }, { id: 'bench-2', at: at(FAR[0] + .3, FAR[1] - .2), facing: sea, does: 'phone', role: 'sitter', seat: SEAT },
  ],
  // on the terrace with the evening before them, before the shops of the yard, and up and down between the arch and the stair
  crowd: { places: [
    { does: 'walks', along: [way(6, -.6), way(22, -.8), way(38, -.5)], many: 3 }, { does: 'walks', along: [way(40, .4), way(26, .2), way(10, .5)], many: 3 }, { does: 'stands', along: [at(125.4, -56), at(122.6, -58)], facing: -.6, many: 2 }, { does: 'stands', along: [at(110, -67.2), at(106.6, -69)], facing: -.6, many: 2 },
    { does: 'stands', along: [at(123, -78.6), at(128, -76.6)], facing: Math.PI, many: 3 }], most: 13, phone: 5 },
  rounds: [{ id: 'arch-to-stair', along: [way(8, 1.2), way(18, .6), way(28, 1), way(38, 1.6), at(112.2, -82.6), at(110.4, -90), at(109.6, -97.6)], pace: .95, stops: [{ at: 0, secs: 6 }, { at: 3, secs: 5, does: 'phone' }, { at: 6, secs: 9, does: 'up', facing: 2 }] }],
};

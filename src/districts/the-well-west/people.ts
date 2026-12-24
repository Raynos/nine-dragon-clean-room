// Who works on the Long Line: they take off, hang on, and see to the wheels. The nearest to The Well first: on a phone the end of each list is left out.
// Data only; an id never changes once it is out.
import type { Does, Goes, People, Stands } from '../../zone/people';
import { BEND, mark } from './where';

/** `turn`: 0 looks west along the deck, 90 to the right, -90 to the left, 180 home */
const stand = (id: string, m: number, by: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}): Stands => ({ id, ...mark(m, by, turn, 0.03), does, role, ...more }), at = (m: number, by: number) => mark(m, by, 0, 0.03).at;
const goes = (id: string, along: Goes['along'], pace: number, more: Partial<Goes> = {}): Goes => ({ id, along, pace, ...more });
export const people: People = {
  stands: [
    stand('takes-off', 4, 1.9, 0, 'up', 'watcher'), stand('weighs', 5.4, 2.2, 90, 'phone', 'watcher'), stand('packs', 6.3, -2.3, -90, 'strap', 'watcher'), stand('bench', 27.4, -3.1, 90, 'tells', 'sitter'), stand('looks', 24.5, 3.45, 90, 'rail', 'watcher'),
    stand('tea', BEND - 4.4, -3.55, 90, 'sell', 'vendor'), stand('tea-guest', BEND - 4.6, -2, -90, 'fan', 'customer'), stand('wheels', BEND + 1.5, 2.6, 180, 'up', 'watcher'), stand('hangs-on', BEND + 26, 2, 90, 'strap', 'watcher'), stand('hungry', BEND + 34, -3.1, 90, 'hears', 'sitter'),
  ],
  crowd: { places: [{ does: 'walks', along: [at(10, .9), at(24, .5)], many: 2 }, { does: 'stands', along: [at(BEND - 8.6, 2.9), at(BEND - 6.4, 2.9)], facing: mark(BEND, 0, 90, 0).facing, many: 2 }, { does: 'walks', along: [at(BEND + 27, .7), at(BEND + 40, .4)], many: 2 }, { does: 'stands', along: [at(13, -2.6), at(15.4, -2.6)], facing: mark(13, 0, -90, 0).facing, many: 2 }], most: 8, phone: 3 },
  rounds: [
    goes('out-and-back', [at(3, 0.4), at(16, 0.7), at(30, 0.2), at(BEND - 3, 0.6), at(BEND + 6, 0.2), at(BEND + 24, 0.8)], 1.05, { carries: 'pole', stops: [{ at: 0, secs: 7 }, { at: 5, secs: 9 }] }), goes('sacks', [at(19.6, 1.9), at(12, -0.8), at(4, -1)], 0.95, { carries: 'sack', stops: [{ at: 0, secs: 8, does: 'strap' }, { at: 2, secs: 6 }] }),
    goes('stroll', [at(BEND + 30, -0.9), at(BEND + 12, -0.6), at(BEND - 2, -1.2), at(20, -1)], 0.9, { stops: [{ at: 0, secs: 6, does: 'phone' }, { at: 2, secs: 9, does: 'up' }] }),
  ],
};

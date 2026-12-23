// Who has come down to the first black street, a year after: to fetch what was left, and to sit once more at their own table. Nobody lives here before
// that is allowed (card.ts, known). Whoever walks has a lamp in the hand; whoever sits has put one down (left.ts). Data only; an id never changes.
import type { Vec } from '../../core/hook';
import type { Does, Goes, People, Stands } from '../../zone/people';
import { card } from './card';
import { city, turnOf } from './where';

const RAD = Math.PI / 180, at = (n: number, x: number, z: number): Vec => { const [a, y, b] = city(n, x, z, 0.03); return { x: a, y, z: b }; };
/** `turn`: 0 looks over the river, 90 downstream */
const stand = (id: string, n: number, x: number, z: number, turn: number, more: Partial<Stands> = {}): Stands => ({ id, at: at(n, x, z), facing: (turnOf(n) + turn) * RAD, dry: true, ...more });
const sits = (id: string, n: number, x: number, z: number, turn: number, does: Does, more: Partial<Stands> = {}): Stands => stand(id, n, x, z, turn, { does, role: 'sitter', seat: 0.42, ...more });
/** along the street: on the lane before the piers, and a little into the bay between them */
const lane = (from: number, to: number, z: number): Vec[] => { const out: Vec[] = []; for (let n = from; n <= to; n++) { out.push(at(n, 0, z)); if (n < to) out.push(at(n, 4.6, z)); } return out; };
const goes = (id: string, along: Vec[], pace: number, more: Partial<Goes> = {}): Goes => ({ id, along, pace, dry: true, lamp: true, ...more });

/* (three with a day of their own: the sack porter carries until two and then sits down at the table that was laid; the name reader goes from door to door by day and is a guest over the
 *  river in the evening; the lamp walker strolls, and ends at the rail. Whom a contract asks for, zone.ts, has no hours: they are always there) */
export const people: People = {
  stands: [
    // whom one speaks to: the trader behind his table, and who gives work
    { id: 'trader-keeper', ...card.spots['shop-keeper']!, does: 'sell', role: 'vendor', dry: true, voice: 'shop' }, stand('work', 11, 1.95, 2.75, 200, { does: 'talk', voice: 'tiles' }),
    { id: 'noodles-keeper', ...card.spots['noodles-keeper']!, does: 'pot', role: 'vendor', dry: true, voice: 'skewer' },
    // at the tables that were laid: two over the river, one inside, one alone
    sits('table-host', 10, 2.25, 2.8, 90, 'chats', { voice: 'tiles' }), sits('table-guest', 10, 4.18, 2.65, -84, 'cup', { voice: 'granny', name: 'Name reader', hours: [18, 1] }),
    sits('eats', 9, 3.75, -2.2, 86, 'eat', { voice: 'porter' }), sits('opposite', 9, 5.68, -2.35, -84, 'hears', { voice: 'shop', name: 'Sack porter', hours: [14, 23] }), sits('alone', 11, 3.65, -2.1, 90, 'cup', { voice: 'granny' }),
    // and on their feet
    stand('folds', 9, 1.8, 3.1, 10, { does: 'fold', voice: 'bun' }), stand('strolls-late', 9, 6.4, 3.9, 0, { does: 'rail', voice: 'tiles', name: 'Lamp walker', hours: [20, 2] }), stand('looks', 10, 6.4, 3.9, 0, { does: 'rail', voice: 'skewer' }),
  ],
  rounds: [
    goes('fetches', lane(9, 12, 0.35), 0.95, { voice: 'shop', name: 'Sack porter', hours: [5, 14], carries: 'sack', stops: [{ at: 0, secs: 6 }, { at: 6, secs: 8, does: 'over' }] }), goes('reads-names', lane(9, 12, -0.15), 0.6, { voice: 'granny', name: 'Name reader', hours: [6, 18], stops: [{ at: 1, secs: 9 }, { at: 3, secs: 9 }, { at: 6, secs: 12 }] }),
    goes('porter', lane(9, 12, -0.4), 1.1, { voice: 'porter', carries: 'crate', stops: [{ at: 0, secs: 4 }, { at: 6, secs: 5 }] }), goes('searches', [at(11, 3.2, 0.3), at(11, 5.6, -0.6), at(12, 0, 0.1), at(12, 4.6, -0.4)], 0.8, { voice: 'shop', stops: [{ at: 1, secs: 7 }, { at: 3, secs: 7 }] }),
    goes('strolls', lane(9, 11, 0.6), 0.8, { voice: 'tiles', name: 'Lamp walker', hours: [8, 20], stops: [{ at: 0, secs: 5 }, { at: 4, secs: 10 }] }),
  ],
};
/** the walkers' lamps, in the order of the lanterns that are theirs; and last the night watchman's (src/zone/open/fok.ts), who brings his own tin */
export const WATCHMAN = 'fok', CARRY = [...people.rounds.map((p) => p.id), WATCHMAN];

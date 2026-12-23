// Who lives on the terrace before the theatre, and when: those who wait for the doors, the noodle cook and his guests, whoever leans at the railing. `s` and
// `q` are metres along the theatre's wall and out from it (look/street/where.ts). The street life reads the list (src/zone/open/people.ts).
import { ALONG, inLane, spot } from '../../look/street/where';
import type { People } from '../../zone/people';
import { card } from './card';
import { searchers } from './fallen';
import { eaters } from './trade';

const { u, out } = ALONG, OUT = Math.atan2(out[0], out[1]), IN = OUT + Math.PI, SOUTH = Math.atan2(u[0], u[1]), NORTH = SOUTH + Math.PI;
/** along the lane to its far end */
const ALONG_LANE = Math.atan2(-0.5123, -0.8588);
const vec = ([x, y, z]: readonly [number, number, number]) => ({ x, y, z }), at = (s: number, q: number) => vec(spot(s, q)), lane = (s: number, q: number) => vec(inLane(s, q));
/** Three who have a day here, and a trade for a name: it stands over them, and tells the street that they are one person at every hour. Before the theatre fell and after */
const PAINTER = { name: 'Mask painter', voice: 'tiles' } as const, HAND = { name: 'Kitchen hand', voice: 'bun' } as const, TICKETS = { name: 'Ticket woman', voice: 'skewer' } as const;
/** the hand's evenings are the round with the bags; both lists have him */
const hand: People['stands'] = [
  { ...HAND, id: 'hand-dawn', at: lane(20.6, 2.45), facing: ALONG_LANE + 2.6, does: 'wash', hours: [6, 10], dry: true }, { ...HAND, id: 'hand-night', at: lane(22.4, 2.5), facing: ALONG_LANE + 2.2, does: 'cup', hours: [22, 6], dry: true },
], bags: People['rounds'][number] = { ...HAND, id: 'kitchen', along: [lane(20, 1.6), lane(23, 1.65), lane(26.5, 1.6)], carries: 'bag', pace: 0.95, stops: [{ at: 0, secs: 9 }, { at: 2, secs: 12, does: 'hip' }], dry: true, hours: [10, 22] };
const before: People = {
  stands: [
    ...hand,
    { id: 'cook', at: at(10.4, 7.72), facing: IN, does: 'pot', role: 'vendor', voice: 'bun' }, // (in the rain too, under his canvas: he sells there)
    { id: 'eats', at: at(9.9, 5.75), facing: OUT, does: 'eat', role: 'sitter', voice: 'porter', seat: 0.45, dry: true },
    { id: 'eats-too', at: at(10.8, 5.6), facing: OUT - 0.4, does: 'bowl', role: 'sitter', voice: 'tiles', seat: 0.45, dry: true, hours: [17, 2] },
    // the mask painter by his mirror, looking at what dries
    { ...PAINTER, id: 'painter', at: at(6.55, 1.1), facing: NORTH - 0.4, does: 'wash', role: 'vendor', hours: [10, 18] },
    { ...PAINTER, id: 'painter-early', at: at(4.4, 4.9), facing: OUT, does: 'cup', hours: [6, 10], dry: true }, { ...PAINTER, id: 'painter-late', at: at(14.4, 2.9), facing: IN + 0.5, does: 'proud', hours: [18, 23], dry: true }, { ...PAINTER, id: 'painter-night', at: at(-1.8, 4.6), facing: OUT + 0.2, does: 'over', hours: [23, 6], dry: true },
    // they wait for the door, an hour before it opens
    { id: 'early', at: at(13.6, 2.7), facing: OUT + 0.4, does: 'fold', voice: 'granny', hours: [17, 1] },
    { id: 'friends', at: at(18.9, 3.4), facing: SOUTH + 0.2, does: 'talk', voice: 'shop', hours: [18, 1] },
    { id: 'friends-too', at: at(19.9, 3.7), facing: NORTH - 0.1, does: 'listen', voice: 'bun', hours: [18, 1] },
    { ...TICKETS, id: 'ticket', at: at(18.6, 1.7), facing: IN, does: 'bag', role: 'customer', hours: [16, 0] },
    { ...TICKETS, id: 'ticket-morning', at: at(17.4, 3.2), facing: IN, does: 'wash', hours: [7, 11] }, { ...TICKETS, id: 'ticket-noon', at: at(24.2, 9.6), facing: OUT - 0.3, does: 'fan', hours: [11, 16] },
    // at the railing, with the whole gorge before them
    { id: 'looks-out', at: at(25.3, 10.9), facing: OUT, does: 'over', voice: 'porter' },
    { id: 'rings', at: at(27, 10.6), facing: OUT - 0.5, does: 'phone', voice: 'tiles', dry: true, hours: [15, 3] },
    { id: 'old-one', at: at(2.6, 5.7), facing: OUT + 0.3, does: 'behind', voice: 'granny' },
    { id: 'north-end', at: at(-3.6, 2.2), facing: SOUTH, does: 'pockets', voice: 'shop' },
  ],
  rounds: [
    { id: 'porter', along: [at(-5.6, 3.3), at(1, 3.6), at(8.4, 4.3), at(15.4, 4.9), at(23, 5.6), at(30.4, 6.9)], carries: 'pole', voice: 'porter', pace: 1.05, stops: [{ at: 0, secs: 7 }, { at: 5, secs: 9 }] },
    { id: 'guest', along: [at(30.8, 5.6), at(23, 4.6), at(16.4, 4), at(7.6, 3.5), at(1.2, 2.8)], voice: 'skewer', pace: 1.2, stops: [{ at: 0, secs: 6 }, { at: 2, secs: 14, does: 'up', facing: IN }, { at: 4, secs: 5 }], dry: true, hours: [16, 2] },
    bags,
  ],
};
/** After mission 6 they search the heap; only the kitchens behind the neighbour's house go on as they were (the card says which it is: district.ts, `after`) */
// (the crate people carry is full of fruit, and this is no market: they carry sacks. The old woman sits, on the stool that shapes.ts puts there)
/** what the two do whose theatre it was: he looks for his masks in the heap, washes what he has found, and eats; she shows people what stood where */
const theirs: People['stands'] = [
  { ...PAINTER, id: 'painter-looks', at: at(12.4, 6.9), facing: IN, does: 'hip', hours: [6, 12], dry: true }, { ...PAINTER, id: 'painter-washes', at: at(3.6, 5.3), facing: IN + 0.6, does: 'wash', hours: [12, 17] },
  { ...PAINTER, id: 'painter-eats', at: at(26.9, 9.1), facing: SOUTH - 0.3, does: 'bowl', hours: [17, 22], dry: true }, { ...PAINTER, id: 'painter-rail', at: at(-1.4, 4.5), facing: OUT, does: 'over', hours: [22, 6], dry: true },
  { ...TICKETS, id: 'ticket-morning', at: at(30.4, 6.7), facing: NORTH, does: 'fold', hours: [7, 12], dry: true }, { ...TICKETS, id: 'ticket-noon', at: at(20.6, 9.2), facing: IN, does: 'point', hours: [12, 17], dry: true }, { ...TICKETS, id: 'ticket', at: at(32.2, 8.1), facing: NORTH - 0.2, does: 'talk', hours: [17, 23], dry: true },
];
const after: People = { stands: [...eaters, ...hand, ...theirs, ...searchers.stands].map((p) => (p.id === 'waits' ? { ...p, role: 'sitter' as const, seat: 0.45 } : p.does === 'crate' ? { ...p, does: 'sack' as const } : p)), rounds: [...searchers.rounds!.map((r) => (r.carries === 'crate' ? { ...r, carries: 'sack' as const } : r)), bags] }, now = (): People => ('heap-foot' in card.spots ? after : before);
export const people: People = { get stands() { return now().stands; }, get rounds() { return now().rounds; } };

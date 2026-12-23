// Who stands and walks on West Market's streets, the first street's before those north of the painted gate, and the most important first: on a phone, or where the picture gets slow, the end of each
// list is left out. Data only; an id never changes once it is out. What reads it is the street life's (row O12).
import type { Gathering } from '../../zone/gather';
import { NORTH_STALLS, RAIL_STALLS, YARD_STALLS } from './stalls';
import { HALF, HOIST, MENDER, ROAD, SHELF, SHUT, east, inRoom, spot } from './where';

interface At { x: number; y: number; z: number }
export interface Stands { id: string; at: At; /** 0 looks along +z, a quarter turn along +x */ facing: number; does: string; role: 'vendor' | 'customer' | 'sitter' | 'watcher'; /** the height of their seat (m) */ seat?: number; wears?: readonly string[]; /** only while that camp is beaten, which comes back after so many seconds */ beaten?: readonly [camp: string, secs: number] }
export interface Round { id: string; along: readonly At[]; carries?: string; /** m a second */ pace: number; /** `at`: number of the point he stops at */ stops: readonly { at: number; secs: number }[]; wears?: readonly string[] }
export const PORTER = ['rubber shoes', 'towel'] as const, OUT = 0, ROCK = 180, NORTH = 90, SOUTH = -90;
export const at = (s: number, q: number): At => { const [x, , z] = spot(s, q); return { x, y: q < -HALF ? SHELF + .03 : ROAD + .015, z }; };
/** `turn`: degrees off the view over the gorge (OUT, ROCK, NORTH, SOUTH) */
const roof = (x: number, z: number): At => { const [a, y, b] = inRoom(x, z, .03); return { x: a, y, z: b }; };
export const stand = (id: string, s: number, q: number, turn: number, does: string, role: Stands['role'], wears?: readonly string[]): Stands => ({ id, at: at(s, q), facing: (east(s) + turn) * Math.PI / 180, does, role, ...(wears ? { wears } : {}) });
/** a way along the road: from s to s, q metres out, a point every 6 m or so */
export const way = (from: number, to: number, q: number): At[] => { const n = Math.max(1, Math.round(Math.abs(to - from) / 6)); return Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, q)); };
/** over the bridge, from the gate towards the square, along its middle and `by` m beside it */
const bridge = (by: number): At[] => ([[-213.4, 138.4], [-204, 140.4], [-196, 142.1], [-180, 141.9], [-160, 141.6], [-138, 141.3]] as const).map(([x, z]) => ({ x, y: SHELF + .06, z: z + by }));

/** what a seller does: some call, most weigh and hand over, one brews */
const WORK = ['sell', 'calls', 'sell', 'haggles', 'sell', 'calls', 'sell', 'pot', 'sell', 'haggles', 'sell'] as const;
/** nearest to the bridge first: that is what one sees on coming */
const near = RAIL_STALLS.map(([s], i) => ({ s, i })).sort((a, b) => Math.abs(a.s) - Math.abs(b.s));
const seller = ({ s, i }: { s: number; i: number }): Stands => stand(`rail-${i}`, s + .2, HALF - .72, ROCK, WORK[i % WORK.length]!, 'vendor');
const buyer = ({ s, i }: { s: number; i: number }): Stands => stand(`rail-${i}-buys`, s - .35, 1.25, OUT, i % 3 ? 'over' : 'haggles', 'customer');
const yard = YARD_STALLS.map(([s, q, , , out], i) => stand(`yard-${i}`, s + (out ? -.5 : .5), q + (out ? -.35 : .35), out ? OUT : ROCK, i % 2 ? 'sell' : 'calls', 'vendor'));

const north = NORTH_STALLS.flatMap(([s], i) => [stand(`north-${i}`, s + .2, HALF - .72, ROCK, WORK[(i + 3) % WORK.length]!, 'vendor'), ...(i % 2 ? [stand(`north-${i}-buys`, s - .35, 1.25, OUT, i % 3 ? 'over' : 'haggles', 'customer')] : [])]);

/** more people, 8 to 30 m from him wherever he stands; the middle of the road stays free, and so do the toll, the loads and Luk's yard, where he fights */
const face = (s: number, turn: number): number => (east(s) + turn) * Math.PI / 180;
const crowd: Gathering = { most: 20, phone: 7, places: [
  // north of the painted gate, where the street was empty: before the houses' shops, at the railing's stalls, on two benches, and on their way along the houses
  { does: 'stands', along: way(57.5, 68, -7.3), facing: face(63, ROCK), many: 3 }, { does: 'stands', along: way(82, 90.5, -6.7), facing: face(86, ROCK), many: 3 },
  { does: 'stands', along: way(77.5, 90, 1.45), facing: face(84, OUT), many: 3 }, /* (beside the patrol's lane, which goes from q -3.4 to q -1.9) */ { does: 'walks', along: way(57, 70, -5.5), many: 2 }, { does: 'walks', along: way(73, 98, .35), many: 2 },
  // the first street: the row before the gate, the railing's stalls, the yard's north, and along the shelf
  { does: 'stands', along: way(29.5, 38, -7.2), facing: face(34, ROCK), many: 3 }, { does: 'stands', along: way(9.5, 23, 1.45), facing: face(16, OUT), many: 3 },
  { does: 'stands', along: way(-18.5, -9.5, 1.4), facing: face(-14, OUT), many: 2 }, { does: 'walks', along: way(6.5, 38, -4.75), many: 2 }, { does: 'stands', along: way(29, 36, 1.45), facing: face(33, OUT), many: 2 },
  { does: 'sits', along: [at(72.2, -6.4)], facing: face(72, OUT), seat: .454, many: 1 }, { does: 'sits', along: [at(16.2, 3.1)], facing: face(16, ROCK), seat: .454, many: 1 },
] };

export const people: { stands: readonly Stands[]; rounds: readonly Round[]; crowd: Gathering } = {
  crowd,
  stands: [
    // he who mends radios on the lodging's roof, on his stool at the bench (room.ts)
    ...(SHUT ? [] : [{ id: 'mender', at: roof(.75, -1.02), facing: (east(MENDER.s) + ROCK) * Math.PI / 180, does: 'winds', role: 'sitter' as const, seat: .558 }]),
    // the scale, where the day's loads are weighed: one reads the beam, one waits for his money
    stand('weigher', -3.9, -7.1, ROCK, 'tells', 'vendor'), stand('weighed', -2.7, -6.9, ROCK + 40, 'hears', 'customer', PORTER),
    // the hoist: they take a net off when it rests at the bottom (6 s, moving.ts)
    stand('hoist-1', HOIST.s - 1.75, HOIST.q + 3.5, NORTH, 'up', 'vendor', PORTER), stand('hoist-2', HOIST.s + 1.65, HOIST.q + 3.6, SOUTH, 'crate', 'vendor', PORTER),
    ...near.slice(0, 5).flatMap((r) => [seller(r), buyer(r)]), yard[0]!, yard[1]!, yard[4]!,
    stand('yard-buys-1', -12.3, -4.5, ROCK, 'over', 'customer'), stand('yard-buys-2', -8.4, -4.5, ROCK, 'haggles', 'customer'), stand('yard-buys-3', 8.4, -4.4, ROCK, 'over', 'customer'),
    // tea at the table before the noodle shop (hands.ts)
    stand('tea-1', 26.2 + Math.cos(.4) * .78, -5.4 + Math.sin(.4) * .78, ROCK, 'bowl', 'sitter'), stand('tea-2', 26.2 + Math.cos(2.3) * .78, -5.4 + Math.sin(2.3) * .78, SOUTH, 'eat', 'sitter', PORTER),
    ...near.slice(5).map(seller), yard[2]!, yard[3]!,
    stand('rice-shop', .6, -13.6, OUT, 'calls', 'vendor'), stand('tea-shop', -11.6, -13.4, OUT, 'sell', 'vendor'), stand('herb-shop', 5.3, -13.6, OUT, 'sell', 'vendor'),
    ...near.slice(5).map(buyer), stand('talk-1', 23, -3.9, NORTH, 'tells', 'watcher'), stand('talk-2', 24.1, -3.9, SOUTH, 'hears', 'watcher'), stand('looks-out', 6.8, 3.35, OUT, 'rail', 'watcher'),
    stand('noodles-keeper', 17.3, -6.5, OUT, 'pot', 'vendor'), stand('trader-keeper', 38, -6.95, OUT, 'sell', 'vendor'),
    // north of the painted gate. (Luk's yard, s 42 to 55 west of the road, is kept free: he fights there)
    ...north, stand('tea-counter', 75.4, -7.75, OUT, 'pot', 'vendor'), stand('tea-counter-1', 75.1, -5.7, ROCK, 'cup', 'customer', PORTER), stand('bins', 86, -8.1, OUT, 'calls', 'vendor'), stand('bins-buys', 85.6, -5.9, ROCK, 'over', 'customer'),
  ],
  rounds: [
    // from the square's side to the scale, a rest, and back; along the street both ways; sacks from one end to the other
    { id: 'porter-bridge', along: [...bridge(1.1).reverse(), at(-3, -1.4), at(-4.6, -5.6)], carries: 'pole', pace: 1.2, stops: [{ at: 0, secs: 4 }, { at: 7, secs: 9 }], wears: PORTER },
    { id: 'porter-north', along: way(-31, 38, -1.1), carries: 'pole', pace: 1.25, stops: [{ at: 0, secs: 6 }, { at: 12, secs: 7 }], wears: PORTER },
    { id: 'porter-south', along: way(36, -32, -2.7), carries: 'sack', pace: 1.05, stops: [{ at: 0, secs: 5 }, { at: 11, secs: 8 }], wears: PORTER },
    { id: 'shopper-1', along: way(-26, 22, 0), carries: 'bag', pace: .95, stops: [{ at: 0, secs: 8 }, { at: 3, secs: 10 }, { at: 8, secs: 12 }] },
    { id: 'porter-bridge-2', along: bridge(-1.1), carries: 'crate', pace: 1.1, stops: [{ at: 0, secs: 6 }, { at: 5, secs: 4 }], wears: PORTER },
    { id: 'shopper-2', along: way(30, -8, -3.4), carries: 'parcel', pace: 1, stops: [{ at: 0, secs: 12 }, { at: 6, secs: 9 }] },
    // to Kitchen Line and back, on the railing's side past Luk's yard
    { id: 'porter-far', along: way(100, 40, .5), carries: 'pole', pace: 1.2, stops: [{ at: 0, secs: 9 }, { at: 10, secs: 5 }], wears: PORTER },
    { id: 'shopper-3', along: way(58, 98, -1.4), carries: 'bag', pace: .95, stops: [{ at: 0, secs: 9 }, { at: 3, secs: 12 }, { at: 7, secs: 6 }] },
  ],
};

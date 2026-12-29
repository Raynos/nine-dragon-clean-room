// Who lives in The Well's first street. The nearest to the bridge first: on a phone the end of each list is left out. Data only; an id never changes
// once it is out. Everybody has something to do with a rope, or waits for the lift.
import type { Vec } from '../../core/hook';
import type { Does, Goes, People, Stands } from '../../zone/people';
import { peopleOf } from '../../zone/rooms/open/inside';
import { indoors } from './indoors';
import { candleRounds, candleStops } from '../../zone/neighbourhood/the-well/workers';
import { RAD, on, toCity } from './where';

const at = (deg: number, r: number, by = 0, y = 0.03): Vec => toCity(...on(deg, r, y, by));
/** `turn`: 0 looks out to the houses, 180 in over the edge, 90 on to larger angles, back to the south bridge */
const stand = (id: string, deg: number, r: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> & { by?: number } = {}): Stands => { const { by = 0, ...rest } = more; return { id, at: at(deg, r, by), facing: (deg + turn) * RAD, does, role, dry: true, ...rest }; };
/** the one narrow spot of the street, 1 m between a leg's foot and the houses */
const PAST = [at(-44.6, 37.6), at(-46.1, 38.2), at(-48, 38.75), at(-50.2, 38.15), at(-52, 37.1)] as const;
const arc = (from: number, to: number, r: number): Vec[] => { const n = Math.max(1, Math.round(Math.abs(to - from) / 5.5)); return Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, r)); };
const goes = (id: string, along: Vec[], pace: number, more: Partial<Goes> = {}): Goes => ({ id, along, pace, dry: true, ...more });

/** three with a day of their own; each wears the same colours at every hour */
const WINCH: Partial<Stands> = { is: 'winch-man', name: 'Winch man', voice: 'porter', dye: { coat: [0.05, 0.1, 0.16], trim: [0.3, 0.22, 0.1], legs: [0.06, 0.055, 0.05] } };
const COOK: Partial<Stands> = { is: 'basket-cook', name: 'Basket cook', voice: 'granny', dye: { coat: [0.42, 0.34, 0.24], trim: [0.4, 0.07, 0.05], legs: [0.07, 0.07, 0.08] } };
const BINDS: Partial<Stands> = { is: 'basket-porter', name: 'Basket porter', voice: 'tiles', dye: { coat: [0.34, 0.1, 0.05], trim: [0.1, 0.09, 0.08], legs: [0.05, 0.06, 0.08] } };

export const people: People = {
  stands: [
    ...candleStops,
    // the counter's own guest; the porter who ties the dinner basket, and the one who holds the sacks off the rail
    stand('eats', -8.9, 37.4, 0, 'eat', 'customer', { by: -0.4 }), stand('ties-dinner', -3.4, 35, 90, 'strap', 'watcher', { ...BINDS, hours: [11, 21] }), stand('sacks', -3.5, 33.9, 180, 'up', 'watcher'),
    /* whose hen it is (hen-way.ts) */ stand('hen-owner', -13.3, 34.3, 90, 'hip', 'watcher', { voice: 'granny' }), stand('rope-seller', -15.7, 39.45, 180, 'sell', 'vendor', { by: 0.45 }), stand('rope-buyer', -15.7, 37.6, 0, 'haggles', 'customer', { by: -1 }), stand('tea-seller', -26, 37.8, 180, 'sell', 'vendor', { by: -1.1 }),
    // at the winch: the man at the brake, one who listens for the bell; on the bench they wait for the lift
    stand('brake', -41.6, 37.7, 180, 'lean', 'watcher', { ...WINCH, hours: [6, 20] }), stand('brake-night', -41.6, 37.7, 180, 'lean', 'watcher', { hours: [20, 6] }), stand('hears-bell', -34, 34.6, 0, 'hears', 'watcher'), stand('waits-1', -55.7, 37.9, 180, 'tells', 'sitter'), stand('waits-2', -56.9, 37.9, 180, 'fan', 'sitter', { voice: 'granny' }),
    stand('mends', -52.75, 37.7, 180, 'fold', 'vendor', { by: 1 }), stand('looks', -18.8, 33.75, 180, 'rail', 'watcher'), stand('child', -50, 34.4, 180, 'wave', 'watcher', { child: true }), stand('looks-2', -65, 33.75, 180, 'rail', 'watcher'), stand('bridge', -100.5, 34.6, 180, 'phone', 'watcher'),
    // where those three are at other hours. The winch man eats when his turn is over, and listens at the rail at night whether the rope holds. The basket cook buys tea before she
    // carries her pots up, and looks down after her baskets when the last one has gone. The basket porter hauls up what comes in the morning, and rests on the deck at night
    stand('winch-eats', -8.9, 37.4, 0, 'bowl', 'watcher', { by: 0.5, ...WINCH, hours: [20, 23] }), stand('winch-listens', -38.6, 33.8, 180, 'rail', 'watcher', { ...WINCH, hours: [23, 6] }),
    stand('cook-buys', -26, 37.45, 0, 'haggles', 'watcher', { by: -0.4, ...COOK, hours: [5, 10] }), { id: 'cook-looks', at: toCity(...on(-31, 31.2, 5.44, -1.2)), facing: (-31 + 180) * RAD, does: 'rail', role: 'watcher', dry: true, ...COOK, hours: [21, 1] },
    stand('binds-hauls', -6.6, 33.9, 180, 'up', 'watcher', { ...BINDS, hours: [5, 11] }), { id: 'binds-rests', at: toCity(1.75, 0.03, 66.4), facing: 90 * RAD, does: 'fan', role: 'sitter', dry: true, ...BINDS, hours: [21, 5] },
    // the deck: two porters at rest, one who counts what goes over the scale
    { id: 'deck-rests', at: toCity(1.75, 0.03, 66.4), facing: 90 * RAD, does: 'fan', role: 'sitter', dry: true, hours: [5, 21] }, { id: 'deck-counts', at: toCity(6.9, 0.03, 60.2), facing: 90 * RAD, does: 'phone', role: 'watcher', dry: true }, { id: 'deck-ties', at: toCity(2.9, 0.03, 57), facing: -90 * RAD, does: 'strap', role: 'watcher', dry: true },
    // the hall at the deck's far end: two cooks behind their counters, a guest, a woman at the pots under the tin roof
    { id: 'hall-cook', at: toCity(1.3, 0.03, 90.75), facing: Math.PI, does: 'cook', role: 'vendor', dry: true }, { id: 'hall-eats', at: toCity(2, 0.03, 88.95), facing: 0, does: 'eat', role: 'customer', dry: true }, { id: 'hall-pots', at: toCity(0.15, 0.03, 82.6), facing: 90 * RAD, does: 'pot', role: 'vendor', dry: true },
    // on the terrace, over everybody's heads
    { id: 'terrace-cook', at: toCity(...on(-31, 34.7, 5.44, -3.6)), facing: -31 * RAD, does: 'pot', role: 'watcher', dry: true, ...COOK, hours: [10, 21] }, { id: 'terrace-pulls', at: toCity(...on(-31, 30.3, 5.44, 0.4)), facing: (-31 + 180) * RAD, does: 'up', role: 'watcher', dry: true },
    // Rope burn (rooms-open.ts): the doctor, and whoever holds out their hands
    ...peopleOf(indoors.find((c) => c.id === 'rope-burn')!),
  ],
  // who else is out: two pairs along the edge between the round table and the winch, one coming, one going; and by the noodle shop three who come toward whoever gets out at the stop
  crowd: { places: [{ does: 'walks', along: arc(-22.5, -36, 35.4), many: 2 }, { does: 'walks', along: arc(-37, -23, 34.9), many: 2 }, { does: 'walks', along: arc(-23, -3, 36.3), many: 3 }, { does: 'walks', along: arc(-3, -21, 36.85), many: 1 },
    // the deck and the hall at its end, where the porters eat; the street's end before the yard; and who has stopped on the crooked bridge
    { does: 'walks', along: [toCity(4.6, .03, 79), toCity(4.8, .03, 56)], many: 3 }, { does: 'stands', along: [toCity(3.2, .03, 86.6), toCity(7.4, .03, 87)], facing: 0, many: 3 }, { does: 'walks', along: arc(-54, -63, 36.2), many: 2 }, { does: 'stands', along: [toCity(12, .03, 17.6), toCity(16, .03, 17.8)], facing: Math.PI, many: 2 }], most: 19 },
  rounds: [
    ...candleRounds,
    goes('up-down', [at(-5.4, 35.2), ...arc(-7, -42, 36.9), ...PAST, ...arc(-53, -63, 36.9), at(-64.4, 34.8)], 1.1, { stops: [{ at: 0, secs: 5 }, { at: 16, secs: 8, does: 'phone' }] }), goes('carries', [at(4.6, 60), at(4.6, 50), at(4, 41), ...arc(1, -36, 36.3), at(-34.7, 35.7)], 1, { carries: 'sack', stops: [{ at: 0, secs: 7 }, { at: 11, secs: 12, does: 'strap' }] }),
    goes('pole', [at(-55.4, 35.2), at(-53, 36.6), ...[...PAST].reverse(), ...arc(-42, -13, 36.6), at(-12.3, 35.4)], 0.95, { carries: 'pole', stops: [{ at: 0, secs: 9 }, { at: 13, secs: 6 }] }),
    goes('stair-porter', [toCity(10.6, 0.03, 85), toCity(4.4, 0.03, 85.2), toCity(4.6, 0.03, 78), toCity(5, 0.03, 66)], 1, { carries: 'crate', stops: [{ at: 0, secs: 5 }, { at: 3, secs: 9, does: 'strap' }] }),
    goes('crooked', [[-30.6, -6.2], [-20, -2], [-11, 7], [-2, 16], [8, 16.5], [18, 17]].map(([x, z]) => toCity(x!, 0.03, z!)), 0.9, { stops: [{ at: 0, secs: 4 }, { at: 3, secs: 12, does: 'rail' }, { at: 5, secs: 10, does: 'rail' }] }),
  ],
};

// Who works and who mourns in Temple Street. By day there is work behind every door; from the evening on most of them are gone, and those who are left come to the
// urn and to the wall. The nearest to the hollow's middle first: on a phone the end of each list is left out. Data only; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { Gathering } from '../../zone/gather';
import type { Does, Goes, People, Stands } from '../../zone/people';
import { card } from './card';
import { TEA } from './tea';
import { BURIAL, GIFTS, HOUSES, TURN, URN, toCity, edge } from './where';

const RAD = Math.PI / 180, SOUTH = 0, GORGE = 90, NORTH = 180, ROCK = -90, at = (q: number, s: number): Vec => toCity(q, 0.03, s);
const stand = (id: string, q: number, s: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}): Stands => ({ id, at: at(q, s), facing: (TURN + turn) * RAD, does, role, dry: true, ...more });
/** behind their open fronts, `by` m to the south of the shop's middle */
const inside = (id: string, house: number, by: number, deep: number, turn: number, does: Does, hours?: Stands['hours']): Stands => { const h = HOUSES[house]!; return stand(id, h.front - deep, h.s + by, turn, does, 'vendor', hours ? { hours } : {}); };
const walk = (id: string, way: readonly (readonly [q: number, s: number])[], pace: number, more: Partial<Goes> = {}): Goes => ({ id, along: way.map(([q, s]) => at(q, s)), pace, dry: true, ...more });
const DAY = [7, 19] as const, LATE = [16, 2] as const;

/** More of them for the middle distance: before the shops, at the rail, on their way. Nobody where the robbers are (their box lies across the hollow: between the columns it reaches from s 23.5 to 39.5), at the trader's counter or
 *  at the stop (s 5 to 8 and 10 to 16, there the lens stands behind him), nor behind whoever looks over the rail (s 44 to 49), and the way between the columns stays free. Few, for it is a quiet street */
const crowd: Gathering = { most: 10, phone: 5, places: [
  { does: 'stands', along: [at(-2.3, 40.3), at(-2.3, 42.4)], facing: (TURN + ROCK) * RAD, many: 2 },
  { does: 'stands', along: [at(5.6, 6), at(5.6, 7.6)], facing: (TURN + GORGE) * RAD, many: 2 }, { does: 'stands', along: [at(1.75, 39), at(1.35, 43)], facing: (TURN + GORGE) * RAD, many: 2 },
  { does: 'walks', along: [at(2.2, 19.4), at(2.1, 25.4)], many: 1 },
] };

/** one of the street through their day: the first id is the one they always had */
const day = (name: string, voice: NonNullable<Stands['voice']>, hours: readonly (readonly [from: number, to: number, at: Stands])[]): Stands[] => hours.map(([from, to, at]) => ({ ...at, name, voice, hours: [from, to] as const }));
/** Three with a day. The coil maker rolls from seven, drinks his tea with the others at noon, warms his hands when the coils are hung, and sits before his door at night, for somebody has
 *  to watch what burns. The paper folder eats standing, and in the evening takes one house to the wall that nobody has paid for. She who turns the fans drinks tea when the sun has gone,
 *  and at night stands by the bell */
const DAYS: readonly Stands[] = [
  ...day('Coil maker', 'tiles', [[7, 12, inside('coil-maker', 1, 0.75, 1.75, GORGE, 'wash')], [12, 14, stand('coil-maker-tea', TEA.q + 1.75, TEA.s - 0.95, ROCK, 'cup', 'sitter', { seat: 0.47 })], [14, 20, inside('coil-maker-late', 1, 0.75, 1.75, GORGE, 'wash')], [20, 23, stand('coil-maker-warm', 3.45, 22.7, ROCK, 'hears', 'watcher')], [23, 7, stand('coil-maker-night', -2.95, 22.3, GORGE, 'old', 'watcher')]]),
  ...day('Paper folder', 'bun', [[8, 12, inside('paper-folder', 2, 0.6, 1.15, ROCK, 'fold')], [12, 13.5, stand('paper-folder-eats', -2.1, 37.9, GORGE, 'eat', 'watcher')], [13.5, 20, inside('paper-folder-late', 2, 0.6, 1.15, ROCK, 'fold')], [20, 24, stand('paper-folder-wall', -8.4, BURIAL.s + 1.45, ROCK, 'hears', 'watcher')], [0, 8, stand('paper-folder-door', -2.7, 38.9, GORGE, 'over', 'watcher')]]),
  ...day('Fan keeper', 'granny', [[6, 12, stand('turns-fans', -7.6, -2.1, ROCK, 'over', 'vendor')], [12, 14, stand('fan-keeper-pastes', -4.35, -1.95, SOUTH, 'wash', 'vendor')], [14, 19, stand('fan-keeper-late', -7.6, -2.9, ROCK, 'over', 'vendor')], [19, 23, stand('fan-keeper-tea', TEA.q - 0.95, TEA.s - 1.15, SOUTH, 'cup', 'customer')], [23, 6, stand('fan-keeper-bell', 4.95, 9.9, GORGE, 'hears', 'watcher')]]),
];

export const people: People = {
  crowd,
  stands: [
    ...DAYS,
    // before the wall, at the urn
    stand('mourns-1', -8.7, BURIAL.s - 0.5, ROCK, 'hears', 'watcher'), stand('mourns-2', -8.5, BURIAL.s + 0.45, ROCK - 8, 'old', 'watcher', { voice: 'granny' }), stand('urn-1', URN.q - 1.6, URN.s - 0.8, 62, 'hears', 'customer', { hours: LATE }), stand('urn-2', URN.q + 0.3, URN.s - 1.4, SOUTH, 'over', 'customer'),
    // at work: the gold beater bends over his block, the joiner planes (the coil maker and the paper folder: DAYS)
    inside('gold-beater', 0, 0.25, 1.65, GORGE, 'wash'), inside('joiner', 3, -0.5, 1.45, GORGE, 'wash'),
    stand('coils-buys', -2.75, HOUSES[1].s - 0.5, ROCK, 'haggles', 'customer'), stand('coils-sells', -3.05, HOUSES[1].s + 0.75, GORGE, 'sell', 'vendor', { hours: DAY }), stand('paper-buys', -2.55, HOUSES[2].s + 0.3, ROCK, 'over', 'customer', { hours: LATE }),
    // north, in the open: he ties new fans (who turns them: DAYS); at the vat somebody lets the wheel down, before the counters somebody chooses
    stand('ties-fans', -5.2, -1.85, SOUTH, 'wash', 'vendor', { hours: DAY }), stand('dips', -3.9, -20.35, NORTH, 'wash', 'vendor'), stand('candles-buys', -4.05, -16.4, ROCK, 'haggles', 'customer'), stand('candles-looks', -4.1, -23.2, ROCK, 'over', 'customer', { hours: LATE }), { ...stand('puts-up', 0.44, -9.03, ROCK, 'pastes', 'watcher', { voice: 'granny' }), beaten: ['temple-street.papers', 90] }, stand('ledge-looks', edge(-11.8) - 0.95, -11.8, GORGE, 'rail', 'watcher'),
    // two who talk by the brazier, one at the rail
    stand('warm-1', 1.6, 22.5, GORGE, 'tells', 'watcher'), stand('warm-2', 2.7, 24, NORTH, 'hears', 'watcher', { voice: 'porter' }), stand('looks-out', 4.1, 19.4, GORGE, 'rail', 'watcher'),
    stand('altar', -8.75, 35.9, ROCK, 'hears', 'watcher', { hours: LATE, voice: 'granny' }), inside('paper-boy', 2, -0.9, 1.1, GORGE, 'fold', DAY), { id: 'trader-keeper', ...card.spots['trader-keeper']!, does: 'sell', role: 'vendor', dry: true }, stand('gives-work', -6.5, 17.3, GORGE, 'tells', 'watcher', { voice: 'porter' }), stand('gifts-sells', GIFTS.q - 0.1, GIFTS.s - 0.62, SOUTH, 'sell', 'vendor'), stand('gifts-buys', GIFTS.q + 0.45, GIFTS.s + 0.75, NORTH, 'haggles', 'customer', { hours: LATE }), { id: 'tea-keeper', ...card.spots['tea-keeper']!, does: 'sell', role: 'vendor', dry: true, voice: 'granny' },
  ],
  rounds: [
    walk('brings-coils', [[-2.5, 10.4], [-2.6, 13], [-2.6, 19], [-2.5, 25.4]], 1, { carries: 'crate', stops: [{ at: 0, secs: 7 }, { at: 3, secs: 9 }] }),
    walk('comes-to-mourn', [[-2.4, 20.6], [-3.2, 17.4], [-5, 15.2], [-6.4, 14.4]], 0.8, { carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 3, secs: 24, does: 'hears', facing: (TURN + ROCK) * RAD }] }),
    walk('takes-candles', [[4.7, 0.4], [4.4, 4.8], [3.2, 9]], 1, { carries: 'crate', stops: [{ at: 0, secs: 9 }, { at: 2, secs: 7 }] }),
    /* (away from the stop) */ walk('along-the-rail', [[2.6, 17.6], [3.6, 20.8], [2.4, 25.6]], 0.75, { stops: [{ at: 0, secs: 10 }, { at: 1, secs: 14, does: 'rail', facing: (TURN + GORGE) * RAD }, { at: 2, secs: 8 }] }),
    walk('planks', [[-2.5, 43.2], [-2.3, 41], [-2.2, 39.6]], 1.05, { carries: 'pole', hours: DAY, stops: [{ at: 0, secs: 8 }, { at: 2, secs: 8 }] }),
  ],
};

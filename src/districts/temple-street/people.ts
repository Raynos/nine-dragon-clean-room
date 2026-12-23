// Who works and who mourns in Temple Street. By day there is work behind every door; from the evening on most of them are gone, and those who are left come to the
// urn and to the wall. The nearest to the hollow's middle first: on a phone the end of each list is left out. Data only; an id never changes once it is out.
import type { Vec } from '../../core/hook';
import type { Does, Goes, People, Stands } from '../../zone/people';
import { card } from './card';
import { BURIAL, HOUSES, TURN, URN, toCity } from './where';

const RAD = Math.PI / 180, SOUTH = 0, GORGE = 90, NORTH = 180, ROCK = -90, at = (q: number, s: number): Vec => toCity(q, 0.03, s);
const stand = (id: string, q: number, s: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}): Stands => ({ id, at: at(q, s), facing: (TURN + turn) * RAD, does, role, dry: true, ...more });
/** behind their open fronts, `by` m to the south of the shop's middle */
const inside = (id: string, house: number, by: number, deep: number, turn: number, does: Does, hours?: Stands['hours']): Stands => { const h = HOUSES[house]!; return stand(id, h.front - deep, h.s + by, turn, does, 'vendor', hours ? { hours } : {}); };
const walk = (id: string, way: readonly (readonly [q: number, s: number])[], pace: number, more: Partial<Goes> = {}): Goes => ({ id, along: way.map(([q, s]) => at(q, s)), pace, dry: true, ...more });
const DAY = [7, 19] as const, LATE = [16, 2] as const;

export const people: People = {
  stands: [
    // before the wall, at the urn
    stand('mourns-1', -8.7, BURIAL.s - 0.5, ROCK, 'hears', 'watcher'), stand('mourns-2', -8.5, BURIAL.s + 0.45, ROCK - 8, 'old', 'watcher', { voice: 'granny' }), stand('urn-1', URN.q - 1.35, URN.s + 0.2, GORGE, 'cup', 'customer', { hours: LATE }), stand('urn-2', URN.q + 0.3, URN.s - 1.4, SOUTH, 'over', 'customer'),
    // at work: the coil maker rolls, the gold beater bends over his block, the folder pastes, the joiner planes
    inside('coil-maker', 1, 0.75, 1.75, GORGE, 'wash'), inside('gold-beater', 0, 0.25, 1.65, GORGE, 'wash'), inside('paper-folder', 2, 0.6, 1.15, ROCK, 'fold'), inside('joiner', 3, -0.5, 1.45, GORGE, 'wash'),
    stand('coils-buys', -2.75, HOUSES[1].s - 0.5, ROCK, 'haggles', 'customer'), stand('coils-sells', -3.05, HOUSES[1].s + 0.75, GORGE, 'sell', 'vendor', { hours: DAY }), stand('paper-buys', -2.55, HOUSES[2].s + 0.3, ROCK, 'over', 'customer', { hours: LATE }),
    // two who talk by the brazier, one at the rail
    stand('warm-1', 1.6, 22.5, GORGE, 'tells', 'watcher'), stand('warm-2', 2.7, 24, NORTH, 'hears', 'watcher', { voice: 'porter' }), stand('looks-out', 4.1, 19.4, GORGE, 'rail', 'watcher'),
    stand('altar', -8.75, 35.9, ROCK, 'hears', 'watcher', { hours: LATE, voice: 'granny' }), inside('paper-boy', 2, -0.9, 1.1, GORGE, 'fold', DAY), { id: 'trader-keeper', ...card.spots['trader-keeper']!, does: 'sell', role: 'vendor', dry: true }, stand('gives-work', -6.5, 17.3, GORGE, 'tells', 'watcher', { voice: 'porter' }), stand('coffin-asks', -2.6, HOUSES[3].s - 0.4, ROCK, 'hears', 'customer', { hours: DAY }),
  ],
  rounds: [
    walk('brings-coils', [[-2.6, 5], [-2.6, 13], [-2.6, 19], [-2.5, 25.4]], 1, { carries: 'crate', stops: [{ at: 0, secs: 7 }, { at: 3, secs: 9 }] }),
    walk('comes-to-mourn', [[-2.3, 5.2], [-2.6, 8.4], [-4.4, 13.2], [-6.4, 14.4]], 0.8, { carries: 'bag', stops: [{ at: 0, secs: 6 }, { at: 3, secs: 24, does: 'hears', facing: (TURN + ROCK) * RAD }] }),
    walk('along-the-rail', [[2.6, 6], [2.9, 13], [2.6, 20], [2.4, 25.6]], 0.75, { stops: [{ at: 0, secs: 10 }, { at: 2, secs: 14, does: 'rail', facing: (TURN + GORGE) * RAD }, { at: 3, secs: 8 }] }),
    walk('planks', [[-2.4, 49.6], [-2.3, 45], [-2.2, 39.5]], 1.05, { carries: 'pole', hours: DAY, stops: [{ at: 0, secs: 8 }, { at: 2, secs: 8 }] }),
  ],
};

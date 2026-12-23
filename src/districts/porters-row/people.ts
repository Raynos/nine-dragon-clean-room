// Who lives in Porters' Row by the hour: those who sell at the railing, porters at the tables and on the benches, and those still on the way with a load.
// The most important first: on a phone the end of each list is left out. Data only; an id never changes once it is out.
import type { Gathering } from '../../zone/gather';
import { at, NORTH, OUT, PORTER, ROCK, SOUTH, stand, way, type Round, type Stands } from '../west-market/people';
import { HALF, east } from '../west-market/where';
import { STALLS } from './dressing';

/** a stool at a table (hands.ts `table`): the table's place, and the seat's angle */
const sits = (id: string, s: number, q: number, a: number, does: string, wears?: readonly string[]): Stands => stand(id, s + Math.cos(a) * .78, q + Math.sin(a) * .78, Math.sin(a) > 0 ? ROCK : OUT, does, 'sitter', wears);
const WORK = ['pot', 'sell', 'haggles', 'calls', 'sell'] as const;
const face = (s: number, turn: number): number => (east(s) + turn) * Math.PI / 180;
/** more people, 8 to 30 m from him: on the benches at the railing, before the houses, at the stalls. The ground stays free before the water, where the thieves stand */
const crowd: Gathering = { most: 16, phone: 5, places: [
  { does: 'sits', along: [at(-60.6, 3.1)], facing: face(-60.6, ROCK), seat: .454, many: 1 }, { does: 'sits', along: [at(-69.8, 3.1)], facing: face(-69.8, ROCK), seat: .454, many: 1 },
  { does: 'stands', along: way(-72.6, -69.3, -6.9), facing: face(-71, ROCK), many: 2 }, { does: 'stands', along: way(-97, -92.5, -6.8), facing: face(-95, ROCK), many: 3 }, { does: 'stands', along: way(-98, -95, 1.4), facing: face(-96, OUT), many: 2 },
  { does: 'walks', along: way(-49, -72, -4.4), many: 2 }, /* (and in the middle, on both sides of the thieves) */ { does: 'walks', along: way(-68, -46, -1.4), many: 2 }, { does: 'walks', along: way(-103, -88, -1.5), many: 2 },
] };
export const people: { stands: readonly Stands[]; rounds: readonly Round[]; crowd: Gathering } = {
  crowd,
  stands: [
    // supper before the first house
    sits('eats-1', -54.5, -6.2, .2, 'bowl', PORTER), sits('eats-2', -54.5, -6.2, 1.8, 'eat', PORTER), sits('eats-3', -54.5, -6.2, 3.4, 'eat'), stand('cook', -56.9, -7.7, OUT, 'pot', 'vendor'),
    ...STALLS.map(([s], i) => stand(`rail-${i}`, s + .2, HALF - .72, ROCK, WORK[i]!, 'vendor')),
    // before the hall one counts what comes in, the other waits for his money
    stand('counts', -43.6, -10.4, OUT, 'tells', 'vendor'), stand('counted', -42.4, -9.2, ROCK, 'hears', 'customer', PORTER), stand('hall-1', -42, -20.4, SOUTH, 'up', 'vendor', PORTER), stand('hall-2', -41.3, -23, ROCK, 'crate', 'vendor', PORTER),
    stand('tea-house', -90, -7.8, OUT, 'pot', 'vendor'), sits('tea-1', -86.4, -6, .1, 'cup', PORTER), sits('tea-2', -86.4, -6, 1.7, 'tells'), sits('tea-3', -86.4, -6, 3.3, 'hears', PORTER),
    ...STALLS.flatMap(([s], i) => (i % 2 ? [] : [stand(`rail-${i}-buys`, s - .35, 1.25, OUT, i ? 'haggles' : 'over', 'customer', PORTER)])),
    sits('eats-4', -58.2, -5.9, .9, 'bowl', PORTER), sits('eats-5', -58.2, -5.9, 2.9, 'eat', PORTER),
    stand('talk-1', -79.2, 2.9, ROCK, 'tells', 'watcher', PORTER), stand('talk-2', -80, 1.9, OUT, 'hears', 'watcher', PORTER), stand('mid-1', -70.4, 1.7, NORTH, 'tells', 'watcher', PORTER), stand('mid-2', -69.2, 1.9, SOUTH, 'hears', 'watcher', PORTER), stand('mid-3', -72, -4.6, OUT, 'crate', 'vendor', PORTER),
    // once the water is free again they come for it
    { ...stand('water-1', -79.2, 1.6, OUT, 'up', 'customer', PORTER), beaten: ['west-market.cans', 60] as const }, { ...stand('water-2', -80.6, 1.5, OUT, 'haggles', 'customer', PORTER), beaten: ['west-market.cans', 60] as const },
    // two have put down their cans at the railing and rest, before the first stall
    stand('rests-1', -53.6, 2.2, ROCK, 'cup', 'sitter', PORTER), stand('rests-2', -52.3, 1.95, ROCK - 40, 'tells', 'sitter', PORTER),
    stand('looks-out', -92.6, 3.35, OUT, 'rail', 'watcher'), stand('shoes', -70.2, -7.2, OUT, 'calls', 'vendor'),
  ],
  rounds: [
    { id: 'porter-in', along: way(-41, -104, -.6), carries: 'pole', pace: 1.2, stops: [{ at: 0, secs: 7 }, { at: 11, secs: 6 }], wears: PORTER },
    { id: 'porter-out', along: way(-102, -42, -2.2), carries: 'sack', pace: 1.05, stops: [{ at: 0, secs: 6 }, { at: 10, secs: 8 }], wears: PORTER },
    { id: 'porter-mid', along: way(-60, -100, 1.2), carries: 'pole', pace: 1.15, stops: [{ at: 0, secs: 5 }, { at: 7, secs: 7 }], wears: PORTER },
    { id: 'porter-crate', along: way(-94, -58, -3.1), carries: 'crate', pace: 1.1, stops: [{ at: 0, secs: 7 }, { at: 6, secs: 6 }], wears: PORTER },
    { id: 'shopper-1', along: way(-50, -96, .5), carries: 'bag', pace: .95, stops: [{ at: 0, secs: 9 }, { at: 3, secs: 11 }, { at: 8, secs: 9 }] },
  ],
};

// Who lives on the west quay, and what they do: fishmongers and their buyers, boat people, and those who sit by a packed bag. The most important first: on a
// phone, or where the picture gets slow, the end of each list is left out.
import type { Does, Goes, People, Stands } from '../../zone/people';
import type { Dye } from '../../town/clothes';
import { BANK, SHOPS, STREET, TRADER, arcade, by, over } from './where';
import { STALLS } from './quay';

const RAD = Math.PI / 180, Y = STREET + 0.03, RIVER = 0, SOUTHWARD = -90, HOUSES = 180, NORTHWARD = 90;
/** on the open quay, m from the river's middle; `turn`: degrees off looking over the river */
const open = (id: string, z: number, out: number, turn: number, does: Does | undefined, role: Stands['role'], more: Partial<Stands> = {}): Stands => { const p = by(z, out, Y); return { id, at: p, facing: over(z) + turn * RAD, does, role, ...more }; };
/** under the arcade, m from its middle towards the shops */
const under = (id: string, z: number, q: number, turn: number, does: Does | undefined, role: Stands['role'], more: Partial<Stands> = {}): Stands => { const [x, w] = arcade(z, q); return { id, at: { x, y: Y, z: w }, facing: over(z) + turn * RAD, does, role, dry: true, ...more }; };
const coat = (r: number, g: number, b: number): Dye => ({ coat: [r, g, b], trim: [r * 0.6, g * 0.6, b * 0.6], legs: [0.022, 0.021, 0.024] });
const WORK: readonly Does[] = ['calls', 'sell', 'haggles', 'sell'];
const line = (from: number, to: number, at: (z: number) => { x: number; y: number; z: number }): Goes['along'] => { const n = Math.max(1, Math.round(Math.abs(to - from) / 6)); return Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n)); };
const arc = (q: number) => (z: number) => { const [x, w] = arcade(z, q); return { x, y: Y, z: w }; }, bank = (out: number) => (z: number) => by(z, out, Y);

/** one person at the hours of the day (src/zone/people.ts, name) */
const day = (name: string, voice: NonNullable<Stands['voice']>, hours: readonly (readonly [from: number, to: number, at: Stands])[]): Stands[] => hours.map(([from, to, s]) => ({ ...s, name, voice, hours: [from, to] as const }));
/** Three with a day of their own. The mark reader looks at the steps in the morning, whether it comes, eats when he knows, and watches the water by night. The crane hand lifts until two,
 *  then drinks tea, and tells it all in the evening. And a woman by her packed bag, who goes down to the river every afternoon to see whether her boat has been called */
const DAYS: readonly Stands[] = [
  ...day('Mark reader', 'tiles', [[5, 12, open('marks', -90.9, BANK + 1.3, RIVER, 'lean', 'watcher')], [12, 18, under('marks-soup', -84.4, SHOPS - 0.6, RIVER, 'bowl', 'sitter')], [18, 5, open('marks-night', -100.3, BANK + 1.4, RIVER, 'watch', 'watcher')]]),
  ...day('Crane hand', 'porter', [[6, 14, open('crane', -98.6, BANK + 1.9, NORTHWARD, 'up', 'vendor')], [14, 19, under('crane-tea', -110.4, SHOPS - 0.6, RIVER + 10, 'cup', 'sitter')], [19, 24, under('crane-tells', -115.4, 0.9, NORTHWARD, 'tells', 'watcher')]]),
  ...day('Boat guest', 'granny', [[6, 14, under('bag-2', -101.3, SHOPS - 0.6, RIVER + 20, 'fan', 'sitter')], [14, 18, open('boat-asks', -110.8, BANK + 1.5, RIVER, 'bag', 'watcher')], [18, 6, under('bag-2-night', -101.3, SHOPS - 0.6, RIVER + 20, 'old', 'sitter')]]),
];

export const people: People = {
  stands: [
    ...DAYS,
    ...STALLS.flatMap(([z, out], i) => [open(`stall-${i}`, z + 0.2, out + 0.42, RIVER, WORK[i % WORK.length], 'vendor'), open(`stall-${i}-buys`, z - 0.4, out - 1.75, HOUSES, i % 2 ? 'over' : 'haggles', 'customer')]),
    // he sells what the river leaves
    open('trader-keeper', TRADER.z, TRADER.out + 0.75, RIVER, 'sell', 'vendor', { voice: 'shop', dye: coat(0.07, 0.12, 0.14) }),
    // whoever waits for what hangs on the crane
    open('waits-1', -104.9, BANK + 1.3, RIVER, 'tells', 'watcher'), open('waits-2', -105.9, BANK + 1.4, SOUTHWARD, 'hears', 'watcher'),
    // by their bags: they do not know for what day
    under('bag-1', -79.6, SHOPS - 0.6, RIVER, undefined, 'sitter'), under('bag-3', -124.3, SHOPS - 0.6, RIVER - 15, 'bowl', 'sitter'),
    // under the arcade, at the shops
    under('shop-1', -76, SHOPS - 1.1, HOUSES, 'over', 'customer'), under('shop-2', -88, SHOPS - 1.1, HOUSES, 'haggles', 'customer'), under('talk-1', -94.6, 0.7, SOUTHWARD, 'tells', 'watcher'), under('talk-2', -93.5, 0.7, NORTHWARD, 'hears', 'watcher'), under('shop-3', -106, SHOPS - 1.1, HOUSES, 'over', 'customer'), under('shop-4', -121, SHOPS - 1.1, HOUSES, 'over', 'customer'),
    // behind the shops, by the rock: one at his net, and one who rests
    under('back-net', -90.2, 9.1, RIVER + 10, undefined, 'sitter', { voice: 'tiles' }), under('back-rests', -111.1, 9.7, RIVER - 12, undefined, 'sitter', { voice: 'granny' }),
    // three who wait for the ferry, with all they have
    open('ferry-1', -96.6, BANK + 1.6, RIVER + 12, 'bag', 'watcher', { dye: coat(0.1, 0.16, 0.13) }), open('ferry-2', -88.7, BANK + 1.75, RIVER - 6, 'sack', 'watcher', { voice: 'granny', dye: coat(0.27, 0.05, 0.045) }), open('ferry-3', -87.6, BANK + 1.55, RIVER - 14, 'crate', 'watcher', { dye: coat(0.3, 0.2, 0.11) }),
    open('forge', -123.4, BANK + 4, RIVER + 30, 'watch', 'watcher'),
  ],
  // whoever waits at the northern edge, and the many before the shops
  crowd: { most: 9, places: [
    { does: 'stands', along: [by(-91.4, BANK + 1.6, Y), by(-92.7, BANK + 1.6, Y)], many: 2, facing: over(-92) },
    { does: 'stands', along: line(-79, -121, arc(SHOPS - 1.2)), many: 4, facing: over(-97) + Math.PI }, { does: 'walks', along: line(-74, -124, arc(-1.1)), many: 3 }] },
  rounds: [
    { id: 'carries-fish', along: line(-117.5, -75.5, arc(0.2)), carries: 'crate', pace: 1.05, stops: [{ at: 0, secs: 6 }, { at: 7, secs: 7 }] },
    { id: 'along-the-bank', along: line(-107.4, -92.6, bank(BANK + 6.2)), pace: 0.9, stops: [{ at: 0, secs: 9 }, { at: 2, secs: 5 }] },
    { id: 'to-the-shops', along: line(-76.5, -98, arc(-0.6)), pace: 1, carries: 'bag', stops: [{ at: 0, secs: 5 }, { at: 4, secs: 12 }] },
    { id: 'child', along: line(-99, -123, arc(-0.4)), pace: 1.5, child: true, stops: [{ at: 0, secs: 3 }, { at: 4, secs: 4 }] },
  ],
};

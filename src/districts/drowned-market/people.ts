// Who lives in the Drowned Market: ring 1 is a busy street, the hall under it quiet. The nearest to where he arrives first: on a phone the end
// of each list is left out. Data only; an id never changes once it is out. Nobody within 10.6 m of the hall's middle: that is Madam Rain's.
import type { Vec } from '../../core/hook';
import type { Does, Goes, People, Stands } from '../../zone/people';
import { card } from './card';
import { HOMES, RING, facing, isOpen, round, toCity } from './where';

/** hall degrees and metres from the middle; `by`: m aside, to the right of whoever looks out from the middle */
const on = (floor: number, deg: number, r: number, by = 0): Vec => { const [x, z] = round(deg, r), a = (deg * Math.PI) / 180; return toCity(x - Math.cos(a) * by, floor + 0.03, z + Math.sin(a) * by); };
const OUT = 0, IN = 180, HALL = 0, WET = ['rubber shoes'] as const;
const stand = (id: string, at: Vec, deg: number, turn: number, does: Does, role: Stands['role'], more: Partial<Stands> = {}): Stands => ({ id, at, facing: facing(deg + turn), does, role, dry: true, ...more });
const WORK: readonly Does[] = ['sell', 'calls', 'haggles', 'sell', 'pot', 'calls', 'sell'], BUYS: readonly Does[] = ['over', 'haggles', 'over'];
/** hall degrees: the two ends of the patrol's beat (zone.ts). Nobody buys or sells along it, however open the shop */
const BEAT = [219, 247] as const, onBeat = (deg: number): boolean => { const a = (deg + 360) % 360; return a > BEAT[0] - 6 && a < BEAT[1] + 6; };
/** the open shops, from the bridge round both ways */
const shops = HOMES.map(([deg], i) => ({ deg, i })).filter(({ deg, i }) => isOpen(i) && !onBeat(deg)).sort((a, b) => Math.abs(a.deg) - Math.abs(b.deg));
const seller = ({ deg, i }: { deg: number; i: number }): Stands => stand(`shop-${i}`, on(RING.y, deg, 29.5, 1.75), deg, IN, WORK[i % WORK.length]!, 'vendor');
const buyer = ({ deg, i }: { deg: number; i: number }): Stands => stand(`shop-${i}-buys`, on(RING.y, deg, 29.35, -0.35), deg, OUT, BUYS[i % 3]!, 'customer');
/** a stall in the hall, by its bay */
const bay = (k: number): number => k * 11.25 + 5.6;
const arc = (floor: number, from: number, to: number, r: number): Vec[] => { const n = Math.max(1, Math.round(Math.abs(to - from) / 7)); return Array.from({ length: n + 1 }, (_, i) => on(floor, from + ((to - from) * i) / n, r)); };
/** Hall degrees: the camp on the ring, and the patrol's beat. Nobody walks nearer to them than 12 degrees (5.7 m): each has the part between
 *  the two on one side, and turns back at its end */
const CAMP = 62, KEEPS = 12;
const side = (r: number, west: boolean): Vec[] => (west ? arc(RING.y, CAMP + 360 - KEEPS, BEAT[1] + KEEPS, r) : arc(RING.y, CAMP + KEEPS, BEAT[0] - KEEPS, r));
const goes = (id: string, along: Vec[], pace: number, more: Partial<Goes> = {}): Goes => ({ id, along, pace, dry: true, ...more });

/** At the ring of tiled counters round the hall's middle (r 12 to 16 m, 1.3 m high): who sells stands behind, who buys on the side of the middle.
 *  `k`: the counter, one every 30 degrees; 0 and 6 are the way in and the noodle bar */
const counter = (k: number, sells: Does, buys: Does | null, by = 0.7): Stands[] => [
  stand(`ring-${k}`, on(HALL, k * 30, 16.55, by), k * 30, IN, sells, 'vendor', { wears: WET }), ...(buys ? [stand(`ring-${k}-buys`, on(HALL, k * 30, 11.45, by - 0.6), k * 30, OUT, buys, 'customer')] : []),
];
/** one person at the hours of the day (src/zone/people.ts, name) */
const day = (name: string, voice: NonNullable<Stands['voice']>, hours: readonly (readonly [from: number, to: number, at: Stands])[]): Stands[] => hours.map(([from, to, at]) => ({ ...at, name, voice, hours: [from, to] as const }));
/** Three with a day of their own. The net mender: at her nets till noon and again till evening, over the water while she rests, then a cup with the two who talk. The eel seller is in the hall
 *  before it is light, drinks when all is sold, and sits before a shutter at night. Who scrubs the tubs comes when he goes, and has his supper when the others get up */
const mender = day('Net mender', 'granny', [
  [6, 12, stand('mends-1', on(RING.y, 34, 28.6), 34, 100, 'fold', 'sitter')], [12, 14, stand('mends-noon', on(RING.y, 45, 25.15), 45, IN, 'rail', 'watcher')],
  [14, 20, stand('mends-late', on(RING.y, 34, 28.6), 34, 100, 'fold', 'sitter')], [20, 1, stand('mends-evening', on(RING.y, -67.4, 28.4), -67.4, -90, 'cup', 'watcher')],
]);
const eels = day('Eel seller', 'shop', [[4, 15, stand('hall-eels', on(HALL, bay(7), 28.1, 1.2), bay(7), IN, 'calls', 'vendor', { wears: WET })], [15, 21, stand('eels-tea', on(RING.y, 108, 25.15), 108, IN, 'cup', 'watcher', { wears: WET })], [21, 4, stand('eels-night', on(RING.y, 118, 28.7), 118, IN, 'old', 'watcher', { wears: WET })]]);
const tubs = day('Tub washer', 'porter', [[15, 4, stand('hall-tubs', on(HALL, bay(28), 28, 0.9), bay(28), IN, 'wash', 'vendor', { wears: WET })], [4, 9, stand('tubs-supper', on(RING.y, -34, 25.15), -34, IN, 'bowl', 'watcher', { wears: WET })], [9, 15, stand('tubs-rests', on(HALL, bay(27), 27.6), bay(27), IN, 'hears', 'watcher', { wears: WET })]]);
/** two who came together, before a tank: one looks in, the other turns to him and talks */
const pair = (k: number, by: number, looks: Does, talks: Does): Stands[] => [stand(`pair-${k}-looks`, on(HALL, k * 30, 11.4, by), k * 30, OUT, looks, 'customer'), stand(`pair-${k}-talks`, on(HALL, k * 30, 11.2, by + 0.95), k * 30, -62, talks, 'customer')];
/** in a boat, on its thwart */
const afloat = (id: string, deg: number, by: number, does: Does): Stands => stand(id, on(0.1, deg, 24.2, by), deg, by > 0 ? -90 : 90, does, 'sitter', { seat: 0.34, wears: WET });

/** customers for the middle distance, on the counters' outer side and before the stalls on the wall: the ring's inner side belongs to whoever fights */
const before = (k: number, r: number, half: number): Vec[] => [on(HALL, k - half, r), on(HALL, k, r), on(HALL, k + half, r)];
export const people: People = {
  crowd: { most: 12, phone: 5, places: [
    ...[2, 4, 8, 10].map((k) => ({ does: 'stands' as const, along: before(k * 30, 17.15, 3.5), facing: facing(k * 30 + IN), many: k % 4 ? 2 : 1 })),
    ...[7, 25, 28].map((k) => ({ does: 'stands' as const, along: before(bay(k), 27.4, 4), facing: facing(bay(k) + OUT), many: 2 })),
  ] },
  stands: [
    ...shops.slice(0, 5).flatMap((s) => [seller(s), buyer(s)]),
    // whom one speaks to: the trader and the cook in their two blind yards, each at the card's own spot behind a counter, and who gives work
    { id: 'trader-keeper', ...card.spots['shop-keeper']!, does: 'sell', role: 'vendor', dry: true }, { id: 'noodles-keeper', ...card.spots['noodles-keeper']!, does: 'pot', role: 'vendor', dry: true }, stand('gives-work', on(RING.y, 84.4, 28.9, -1.5), 84.4, IN, 'tells', 'watcher'),
    // the net menders under their nets, and two who look down at the water
    ...mender, stand('mends-2', on(RING.y, 37, 28.7), 37, -90, 'tells', 'sitter'),
    stand('looks-1', on(RING.y, -24, 25.15), -24, IN, 'rail', 'watcher'), stand('looks-2', on(RING.y, 100, 25.15), 100, IN, 'rail', 'watcher'),
    ...shops.slice(5, 9).map(seller), ...shops.slice(5, 7).map(buyer),
    stand('talk-1', on(RING.y, -62, 27.9), -62, 90, 'tells', 'watcher'), stand('talk-2', on(RING.y, -64.4, 27.9), -64.4, -90, 'hears', 'watcher'),
    // the lit tanks before the shutters (ring-lit.ts): who sells stands beside, who buys before the glass
    stand('tank-1', on(RING.y, 80, 28.8), 80, IN, 'calls', 'vendor', { wears: WET }), stand('tank-1-buys', on(RING.y, 82, 28.4), 82, OUT, 'over', 'customer'), stand('tank-2', on(RING.y, 43, 29.4), 43, IN, 'sell', 'vendor', { wears: WET }), stand('tank-2-buys', on(RING.y, 40.6, 28.5), 40.6, OUT, 'haggles', 'customer'),
    // the hall: three stalls that are kept, one at the noodle bar
    ...eels, stand('hall-eels-buys', on(HALL, bay(7), 28, -0.5), bay(7), OUT, 'over', 'customer', { hours: [5, 14] }),
    stand('hall-shells', on(HALL, bay(25), 28.1, 1.2), bay(25), IN, 'sell', 'vendor', { wears: WET }), stand('hall-shells-buys', on(HALL, bay(25), 28, -0.5), bay(25), OUT, 'haggles', 'customer'),
    ...tubs, stand('hall-guest', toCity(-2.3, 0.03, -12.55), 180, 0, 'eat', 'sitter', { hours: [11, 2] }),
    // the cook, between the noodle bar and its sign; and trade at the counters, as one sees it from the middle
    stand('hall-cook', toCity(0.9, 0.03, -14.55), 0, 0, 'pot', 'vendor', { wears: WET }), ...counter(5, 'sell', 'haggles'), ...counter(7, 'calls', 'over', -0.6), ...counter(3, 'sell', 'over'), ...counter(9, 'wash', 'haggles', -0.8), ...counter(1, 'calls', 'over', 0.2), ...counter(11, 'sell', null), ...pair(4, -1.6, 'over', 'tells'), ...pair(8, 0.5, 'haggles', 'phone'), ...pair(10, -0.4, 'over', 'tells'),
    afloat('boat-goods', 100, 1.1, 'sell'), afloat('boat-noodles', 262, -0.9, 'pot'),
  ],
  rounds: [
    goes('ring-round', side(27.4, true), 1.1, { stops: [{ at: 0, secs: 8 }, { at: 9, secs: 7, does: 'phone' }] }), goes('ring-back', side(26.3, false), 0.95, { carries: 'sack', stops: [{ at: 0, secs: 9, does: 'strap' }] }),
    goes('from-bridge', [on(RING.y, -5.625, 60), on(RING.y, -5.625, 46), on(RING.y, -5.625, 33), ...arc(RING.y, -8, -60, 28.2)], 1.15, { carries: 'pole', stops: [{ at: 0, secs: 6 }, { at: 10, secs: 14, does: 'strap' }] }),
    goes('yard', [on(RING.y, 16.9, 37), ...arc(RING.y, 16.9, 30, 27.9)], 1, { carries: 'crate', stops: [{ at: 0, secs: 12, does: 'fold' }, { at: 3, secs: 9 }] }),
    goes('ice', arc(RING.y, 78, 118, 27.4), .95, { carries: 'pole', stops: [{ at: 0, secs: 10, does: 'strap' }, { at: 6, secs: 7, does: 'tells' }] }),
    goes('hall-round', arc(HALL, 40, 160, 18.4), 0.75, { carries: 'sack', wears: WET, stops: [{ at: 0, secs: 8 }, { at: 9, secs: 11, does: 'tells' }] }),
    goes('hall-carries', arc(HALL, bay(9), bay(12), 26), 0.8, { carries: 'crate', wears: WET, stops: [{ at: 0, secs: 10 }, { at: 5, secs: 16, does: 'up' }] }),
  ],
};

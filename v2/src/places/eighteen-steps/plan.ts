// Eighteen Steps by hand (quest 4): the numbers its grey (layout.ts) and its checks are made from.
// Metres; x east, z south, y up, in the city's own place (docs/v2/city-plan.json).
//
// One idea: one stair. It starts at the train and ends at the Water Gate, dead straight, and you see its foot from its
// head. Houses on your right hand going down, with a bay cut in them at each landing and one thing in each bay: a barber,
// a herbalist, a cobbler. On your left the goods funicular, and past it the sun over the Bay. Nothing else goes down:
// what leaves the stair comes back to it in the same place. Going up, red hooks on poles pull you from landing to landing.
import type { LifeSpot, LifeWay, PlaceLife } from '../../town/spots';
import type { P3, Span } from '../build';
import { EDGE, STOPS } from '../line';

/** the platform; the Head; the barber's, the long and the cobbler's landing; the Foot */
export const PLAT = STOPS['eighteen-steps'].at[1], HEAD = 249, BARBER = 240, LONG = 230, COBBLER = 220.5, FOOT = 211;
export const BOX = { x: [-55, -25], z: [112, 248] } as const satisfies Record<string, Span>;
/** the stair, the same width all the way down */
export const WIDE = { x: [-47, -33], mid: -40 } as const;
/** the flights from the top, each from its upper end to its lower (z), and the floors they join */
export const FLIGHTS: readonly { z: readonly [number, number]; y: readonly [number, number] }[] = [
  { z: [236, 210], y: [PLAT, HEAD] }, { z: [197, 183.5], y: [HEAD, BARBER] }, { z: [178, 163], y: [BARBER, LONG] }, { z: [152, 138.5], y: [LONG, COBBLER] }, { z: [133, 119.5], y: [COBBLER, FOOT] },
];
/** the level places between them */
export const LEVELS = { head: [197, 210], barber: [178, 183.5], long: [152, 163], cobbler: [133, 138.5], foot: [112, 119.5] } as const satisfies Record<string, Span>;
/** how high the stair is under z */
export const stairY = (z: number): number => { for (const { z: [a, b], y: [p, q] } of FLIGHTS) { if (z >= a) return p; if (z > b) return q + ((p - q) * (z - b)) / (a - b); } return FOOT; };
/** the goods funicular: one straight bed from the Foot to the Head */
export const BED = { x: [-54, -49.4], z: [119.5, 197], y: [FOOT, 247] } as const;
export const bedY = (z: number): number => BED.y[0] + ((BED.y[1] - BED.y[0]) * (z - BED.z[0])) / (BED.z[1] - BED.z[0]);
/** the train's line, across the south end */
export const TRACK = { z: STOPS['eighteen-steps'].at[2], edge: STOPS['eighteen-steps'].at[2] - EDGE } as const;
/** the join with Taiping Ward: both floors level there (taiping-ward/plan.ts STEPS_JOIN) */
export const GATE_JOIN = { at: [-40, FOOT, 112] as P3, wide: 10 } as const;
/** the join with South Road, east: shut until it is built */
export const SOUTH_ROAD = { at: [-25, HEAD, 203.6] as P3, z: [199.6, 207.6] } as const;
/** the bridge house over the lowest flight */
export const BRIDGE = { z: [123, 129.5], y: [226.5, 233.5] } as const;

/** where each part of the story stands (quests/places.ts). Who talks at the stair's head stands back from its edge: on the first step they are hidden by it */
export const spots: Record<string, P3> = {
  'eighteen-steps:station': [-40, PLAT, 238.4], 'eighteen-steps:stair-top': [-50, HEAD, 203.6], 'eighteen-steps:road-out': [-28, HEAD, 203.6], 'eighteen-steps:dye-works': [-31, HEAD, 206.6],
  'eighteen-steps:stair-high': [-41, HEAD, 198.8], 'eighteen-steps:stair-high-2': [-38.4, HEAD, 198.6], 'eighteen-steps:barber': [-31.8, BARBER, 179.6], 'eighteen-steps:heart': [-40, LONG, 157.4],
  'eighteen-steps:cobbler': [-29.8, COBBLER, 135.4], 'eighteen-steps:bench': [-35, COBBLER, 134.2], 'eighteen-steps:brother-up': [-45, LONG, 153.2], 'eighteen-steps:brother-down': [-37, FOOT, 117.8], 'eighteen-steps:back-stair': [-50, FOOT, 115.8],
};
export const perches: Record<string, readonly P3[]> = { 'eighteen-steps:dye-works': [[-50, HEAD + 3, 213], [-52, HEAD + 3, 217]], 'eighteen-steps:stair-top': [[-50, HEAD + 3, 213]] };

/** where there is something to do: nobody walks 50 m without one */
export const DOES: readonly (readonly [what: string, at: P3])[] = [
  ['the train', [-40, PLAT, 240]], ['melons off the funicular', [-50, HEAD, 200.4]], ['the dye vats', [-31, HEAD, 206.6]], ['the barber', [-30, BARBER, 180.6]], ['the herbalist', [-30, LONG, 157.4]], ['the cobbler', [-29.8, COBBLER, 135.4]], ['soup at the Foot', [-30, FOOT, 115.6]],
];

// ---------------------------------------------------------------- the life
const E = Math.PI / 2, W = -Math.PI / 2, S = 0, N = Math.PI, id = (s: string): string => `eighteen-steps/${s}`;
const step = (n: string, x: number, z: number, doing: LifeSpot['doing'], facing: number, group: string): LifeSpot => ({ id: id(n), at: [x, stairY(z), z], facing, doing, group });
const life: LifeSpot[] = [
  { id: id('wait-1'), at: [-49, PLAT, 241.6], facing: S, doing: 'stand', group: 'train' }, { id: id('wait-2'), at: [-33.2, PLAT, 241.4], facing: S, doing: 'stand', group: 'train-b' }, { id: id('wait-3'), at: [-52.6, PLAT, 238.1], facing: S, doing: 'sit', on: 'bench', group: 'train' },
  // (a tea-egg cart and a small shrine: who waits for the train has somewhere to go)
  { id: id('eggs-sell'), at: [-54.2, PLAT, 240], facing: E, doing: 'sell', group: 'eggs', who: 'granny', always: true, dry: true }, { id: id('eggs-buy'), at: [-52.1, PLAT, 240.2], facing: W, doing: 'buy', group: 'eggs' }, { id: id('shrine-bow'), at: [-26.7, PLAT, 240.8], facing: E, doing: 'bow', group: 'shrine' },
  { id: id('melons-sell'), at: [-49.9, HEAD, 197.95], facing: S, doing: 'sell', group: 'melons', who: 'porter', always: true }, { id: id('melons-buy'), at: [-50.5, HEAD, 200.6], facing: N, doing: 'buy', group: 'melons' }, { id: id('melons-buy-2'), at: [-49.2, HEAD, 200.6], facing: N, doing: 'buy', group: 'melons' },
  { id: id('melons-talk-1'), at: [-48.4, HEAD, 201.6], facing: S, doing: 'talk', group: 'melons' }, { id: id('melons-talk-2'), at: [-48.4, HEAD, 202.6], facing: N, doing: 'talk', group: 'melons' },
  { id: id('dye-buy'), at: [-27.2, HEAD, 206.9], facing: S, doing: 'buy', group: 'dye' }, { id: id('dye-talk-1'), at: [-28, HEAD, 203.4], facing: E, doing: 'talk', group: 'dye' }, { id: id('dye-talk-2'), at: [-27, HEAD, 203.4], facing: W, doing: 'talk', group: 'dye' },
  { id: id('view-1'), at: [-53.6, HEAD, 205], facing: W, doing: 'lean', group: 'view' }, { id: id('view-2'), at: [-53.6, HEAD, 206.2], facing: W, doing: 'lean', group: 'view', who: 'child' },
  { id: id('dyer'), at: [-29.6, HEAD, 207], facing: S, doing: 'stand', group: 'dye', who: 'auntie', always: true },
  { id: id('barber'), at: [-29.6, BARBER, 181.6], facing: N, doing: 'stand', group: 'barber', always: true, dry: true }, { id: id('shave'), at: [-29.4, BARBER, 180.5], facing: W, doing: 'sit', on: 'bench', group: 'barber', always: true }, { id: id('next'), at: [-33.4, BARBER, 182.8], facing: N, doing: 'sit', on: 'bench', group: 'barber' },
  { id: id('herbs-sell'), at: [-26.5, LONG, 159.4], facing: W, doing: 'sell', group: 'herbs', always: true, dry: true }, { id: id('herbs-buy'), at: [-28.1, LONG, 159.4], facing: E, doing: 'buy', group: 'herbs' }, { id: id('tree-1'), at: [-30, LONG, 154.9], facing: W, doing: 'sit', on: 'bench', group: 'tree', who: 'old man' },
  { id: id('tree-2'), at: [-28.2, LONG, 156.7], facing: S, doing: 'sit', on: 'bench', group: 'tree', who: 'granny' }, { id: id('tree-3'), at: [-31.2, LONG, 155.8], facing: E, doing: 'talk', group: 'tree', who: 'child' },
  { id: id('cards-1'), at: [-32.4, LONG, 161], facing: E, doing: 'sit', on: 'stool', group: 'cards' }, { id: id('cards-2'), at: [-31, LONG, 161], facing: W, doing: 'sit', on: 'stool', group: 'cards' }, { id: id('cards-3'), at: [-31.7, LONG, 162.2], facing: N, doing: 'talk', group: 'cards' },
  { id: id('shoes-buy'), at: [-28.2, COBBLER, 136.8], facing: E, doing: 'buy', group: 'shoes' }, { id: id('rail-talk-1'), at: [-45.9, COBBLER, 134.9], facing: S, doing: 'talk', group: 'rail' }, { id: id('rail-talk-2'), at: [-45.9, COBBLER, 136], facing: N, doing: 'talk', group: 'rail' },
  { id: id('long-view'), at: [-46.2, LONG, 160.6], facing: W, doing: 'lean', group: 'long' },
  { id: id('soup-sell'), at: [-26.5, FOOT, 115.6], facing: W, doing: 'sell', group: 'soup', always: true, dry: true }, { id: id('soup-buy'), at: [-28.1, FOOT, 115.6], facing: E, doing: 'buy', group: 'soup' },
  { id: id('soup-1'), at: [-31.8, FOOT, 117.4], facing: S, doing: 'sit', on: 'stool', group: 'soup' }, { id: id('soup-2'), at: [-31.8, FOOT, 118.8], facing: N, doing: 'sit', on: 'stool', group: 'soup' },
  // people sit on stairs
  step('sit-1', -34, 190.4, 'sit', W, 'sit-a'), step('sit-2', -34, 172, 'sit', W, 'sit-b'), step('sit-3', -34.1, 171, 'sit', W, 'sit-b'), step('sit-4', -34, 142.6, 'sit', W, 'sit-c'),
];
/** up one side and down the other, with a point at each end of a flight */
const line = (x: number): P3[] => [[x, PLAT, 238.5], ...FLIGHTS.flatMap(({ z: [a, b], y: [p, q] }): P3[] => [[x, p, a + 0.2], [x, (p + q) / 2, (a + b) / 2], [x, q, b - 0.2]]), [x, FOOT, 115]];
const ways: LifeWay[] = [
  { id: id('down'), loop: false, who: 'strollers', people: 7, points: line(-43.6) }, { id: id('up'), loop: false, who: 'porters', people: 4, points: line(-36).reverse() },
  { id: id('tag'), loop: true, who: 'children', people: 3, points: [[-52.4, FOOT, 114.5], [-47.4, FOOT, 114.6], [-44.2, FOOT, 115.6], [-44.2, FOOT, 118], [-47.6, FOOT, 118.1], [-52.4, FOOT, 117.9]] },
];
export const LIFE: PlaceLife = { place: 'eighteen-steps', spots: life, ways };

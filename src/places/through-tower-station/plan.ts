// The numbers of Train Street and Through-Tower Station that more than one file needs, and its life: where people are
// and what they are at, for the street's people (town/spots.ts). The floors and walls are in layout.ts.
import type { P3, Span } from '../build';
import type { LifeSpot, LifeWay, PlaceLife } from '../../town/spots';

/** the deck; the top of the line's beam, which is the platforms' floor; the line */
export const G = 262, LINE = 268, MID = 31;
/** the road between its kerbs; then, north to south as z runs: the street, the forecourt, the tower, the back court */
export const ROAD: Span = [24, 38], STREET: Span = [-120, -50], COURT: Span = [-160, -120], TOWER: Span = [-182, -160], BACK: Span = [-232, -182];
export const YARD = { x: [-16, 12], z: [-156, -120] } as const, PASS = { x: [2, 12], z: [-182, -156] } as const;
/** the tower's top, the top of its hole, the height of a shop */
export const TOP = 318, HOLE = 282, SHOP = 4.2;
/** the three rows of shops: along which stretch of the street, and how many */
export const SHOPS = { west: { u: STREET, n: 13 }, east: { u: [-120, -86] as Span, n: 6 }, rim: { u: [-76, -50] as Span, n: 5 } } as const;
/** a shop's stretch between its piers, and the middle of its counter, which stands 0.8 to 1.3 m in from the front */
export const shopOf = (row: { u: Span; n: number }, i: number): { a: number; c: number; counter: Span; mid: number } => { const w = (row.u[1] - row.u[0]) / row.n, a = row.u[0] + w * i + 0.25, c = a + w - 0.5; return { a, c, counter: [a + 0.4, c - 1.5], mid: (a + c - 1.1) / 2 }; };
/** things people gather at in the forecourt: the clock, the chess board, the tea table */
export const CLOCK = [20, -138] as const, CHESS = [17, -151] as const, TEA = [17.5, -124.4] as const;
/** the tea-egg cart at the foot of the east stair; the paper stand in the hall, against the west leg: its middle along z */
export const EGGS = [41.8, -156.6] as const, NEWS = -174.5;
/** benches along the forecourt's east wall: their middles */
export const BENCH = { x: 48.55, z: [-152, -144, -136, -128] } as const;

/** what of the plain city (places/massing.ts) this place has built its own way: its homes stand before the Tea Block's west face along the back court, and so does the corner of the tower */
export const TAKEN = { cover: [{ min: [48, G, BACK[0]], size: [3, 17.5, BACK[1] - BACK[0]] }, { min: [48, G, TOWER[0]], size: [3, TOP - G, 7] }] as { min: [number, number, number]; size: [number, number, number] }[] };

// ---------------------------------------------------------------- the life: 25 people and more have 52 spots and three ways
const E = Math.PI / 2, W = -Math.PI / 2, S = 0, N = Math.PI, id = (s: string): string => `through-tower-station/${s}`;
const ring = (n: number, cx: number, cz: number, r: number, from = 0): { x: number; z: number; in: number }[] => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * Math.PI * 2; return { x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r, in: a + Math.PI }; });
/** who keeps a shop and who buys there: the keeper 0.3 m behind the counter, the buyer before it, both clear of the road */
const shop = (name: string, row: { u: Span; n: number }, i: number, west: boolean, o: { cook?: boolean; buys?: boolean } = {}): LifeSpot[] => {
  const z = shopOf(row, i).mid, front = west ? ROAD[0] : ROAD[1], s = west ? -1 : 1;
  return [
    { id: id(`${name}-keeper`), at: [front + s * 1.6, G, z], facing: west ? E : W, doing: o.cook ? 'cook' : 'sell', group: name, dry: true, always: true },
    ...(o.buys === false ? [] : [{ id: id(`${name}-buyer`), at: [front + s * 0.25, G, z + 0.3], facing: west ? W : E, doing: 'buy', group: name } as LifeSpot]),
  ];
};
const life: LifeSpot[] = [
  // Train Street: the shops, never the road
  ...shop('noodles', SHOPS.west, 0, true, { cook: true }), ...shop('west-2', SHOPS.west, 2, true), ...shop('west-4', SHOPS.west, 4, true), ...shop('west-7', SHOPS.west, 7, true, { buys: false }),
  ...shop('west-9', SHOPS.west, 9, true), ...shop('west-11', SHOPS.west, 11, true),
  ...shop('east-1', SHOPS.east, 1, false), ...shop('east-3', SHOPS.east, 3, false), ...shop('east-5', SHOPS.east, 5, false, { buys: false }),
  ...shop('rim-0', SHOPS.rim, 0, false), ...shop('rim-2', SHOPS.rim, 2, false), ...shop('rim-4', SHOPS.rim, 4, false, { buys: false }),
  // over the stalls, at the rail above the Throat
  { id: id('rim-roof-1'), at: [41.55, G + SHOP, -60], facing: E, doing: 'lean', group: 'rim-roof' }, { id: id('rim-roof-2'), at: [41.55, G + SHOP, -61.2], facing: E, doing: 'lean', group: 'rim-roof' },
  // the forecourt. The tea table by the noodle shop: the street brings the stools
  ...ring(4, TEA[0], TEA[1], 1, 0.4).map((p, i): LifeSpot => ({ id: id(`tea-${'abcd'[i]}`), at: [p.x, G, p.z], facing: p.in, doing: 'sit', on: 'stool', group: 'tea-table' })),
  // under the clock, where people meet
  ...ring(3, CLOCK[0], CLOCK[1], 1.1, 1).map((p, i): LifeSpot => ({ id: id(`clock-${i}`), at: [p.x, G, p.z], facing: p.in, doing: i ? 'talk' : 'stand', group: 'clock' })),
  // the one thing they do together: two old men at a chess board, and whoever has an opinion
  { id: id('chess-red'), at: [CHESS[0] - 0.85, G, CHESS[1]], facing: E, doing: 'sit', on: 'stool', group: 'chess', who: 'old man', always: true }, { id: id('chess-black'), at: [CHESS[0] + 0.85, G, CHESS[1]], facing: W, doing: 'sit', on: 'stool', group: 'chess', who: 'old man', always: true },
  ...ring(5, CHESS[0], CHESS[1], 1.7, 0).filter((_, i) => i !== 1 && i !== 4).map((p, i): LifeSpot => ({ id: id(`chess-watch-${i}`), at: [p.x, G, p.z], facing: p.in, doing: 'stand', group: 'chess' })),
  // on the benches along the east wall
  ...[[0, 0.5], [1, -0.5], [1, 0.5], [3, 0]].map(([b, d], i): LifeSpot => ({ id: id(`bench-${i}`), at: [BENCH.x, G, BENCH.z[b] + d], facing: W, doing: 'sit', on: 'bench', group: `bench-${b}` })),
  // waiting for the train: by the foot of the east stair, and up on the east platform, against the wall (it is 5.3 m wide)
  { id: id('wait-1'), at: [44, G, -154.5], facing: W, doing: 'stand', group: 'wait' }, { id: id('wait-2'), at: [45.3, G, -154], facing: W, doing: 'talk', group: 'wait' }, { id: id('wait-3'), at: [44.6, G, -152.9], facing: N, doing: 'talk', group: 'wait', who: 'auntie' },
  { id: id('platform-1'), at: [37.3, LINE, -168], facing: W, doing: 'stand', group: 'platform', dry: true }, { id: id('platform-2'), at: [37.3, LINE, -174.4], facing: W, doing: 'stand', group: 'platform', dry: true },
  // things to walk over to from the forecourt and the platforms: a ticket at the toll booth's window, a tea egg, a paper
  { id: id('ticket-buyer'), at: [15.5, G, -129.5], facing: W, doing: 'buy', group: 'tickets' },
  { id: id('eggs-keeper'), at: [EGGS[0] + 1.45, G, EGGS[1] + 0.1], facing: W, doing: 'cook', group: 'eggs', always: true }, { id: id('eggs-buyer'), at: [EGGS[0] - 0.1, G, EGGS[1] + 1.3], facing: N, doing: 'buy', group: 'eggs' },
  { id: id('paper-keeper'), at: [ROAD[0] + 0.85, G, NEWS], facing: E, doing: 'sell', group: 'paper', dry: true, always: true }, { id: id('paper-buyer'), at: [ROAD[0] + 2.6, G, NEWS + 0.3], facing: W, doing: 'buy', group: 'paper', dry: true },
  // at the rail of the east landing, over the forecourt
  { id: id('landing-1'), at: [35, LINE, -157.72], facing: S, doing: 'lean', group: 'landing' }, { id: id('landing-2'), at: [36.2, LINE, -157.72], facing: S, doing: 'lean', group: 'landing', who: 'child' },
];
/** the same line with a point at least every 7 m */
const dense = (p: readonly P3[], loop: boolean): P3[] => p.flatMap((a, i): P3[] => { const c = p[(i + 1) % p.length], n = i === p.length - 1 && !loop ? 1 : Math.ceil(Math.hypot(c[0] - a[0], c[2] - a[2]) / 7); return Array.from({ length: n }, (_, k) => [0, 1, 2].map((j) => a[j] + ((c[j] - a[j]) * k) / n) as unknown as P3); });
const ways: LifeWay[] = [
  // up one side of the street, round the south of the forecourt, down the other: 2 m off the shop fronts, never the middle
  { id: id('stroll'), loop: true, who: 'strollers', people: 5, points: [[26, G, -54], [26, G, -116], [28, G, -124], [34, G, -124], [36, G, -116], [36, G, -54]] },
  // goods from the dock in the back court, under the east platform, to a shop on the street
  { id: id('porters'), loop: false, who: 'porters', people: 2, points: [[6.2, G + 1.1, -196], [6.2, G + 1.1, -190.4], [6.2, G, -187], [14, G, -186.6], [34.5, G, -186.6], [34.5, G, -158], [34.5, G, -146], [33.6, G, -122], [36.4, G, -112], [38.6, G, shopOf(SHOPS.east, 1).c - 0.75], [40.2, G, shopOf(SHOPS.east, 1).c - 0.75]] },
  // children round the east half of the forecourt
  { id: id('children'), loop: true, who: 'children', people: 3, points: [[40, G, -126], [45, G, -132], [45, G, -146], [40, G, -150], [36.5, G, -144], [36.5, G, -131]] },
];
export const LIFE: PlaceLife = { place: 'through-tower-station', spots: life, ways: ways.map((w) => ({ ...w, points: dense(w.points as P3[], w.loop) })) };

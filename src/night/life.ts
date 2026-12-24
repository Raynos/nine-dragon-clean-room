// Where things stand and people go on the market's great floor (floor.ts): the two stages, the islands of tables and goods between the lanes, the streams of
// people through the lanes, who sells, buys, eats and looks on. Only places, in the city's metres: stages.ts draws them, people.ts puts people there.
import type { Pose } from '../crowd/poses';
import type { Thing } from '../crowd/things';
import type { Way } from './walk';
import { MORE } from './loud';

/** the square's middle under the open sky, with the round stage */
export const MIDDLE = { x: 1, z: 114, wide: 20 } as const, ROUND = { r: 2.6, high: 0.46 } as const;
/** the opera's stage under the great sign: its boards, and how high they lie */
export const OPERA = { x0: -8.1, x1: 0.1, z0: 144.7, z1: 148, high: 0.95 } as const;
const D = Math.PI / 180;
/** a house on the square in the north (square.ts): shops below, a roof with a pavilion to sit in, and on which side the stair goes up */
export interface House { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number; readonly high: number; readonly stair: 'west' | 'east'; readonly seed: number; readonly sign: string; readonly light: readonly [number, number, number]; readonly tiles: [number, number, number] }
export const HOUSES: readonly House[] = [{ x0: -48, x1: -36.4, z0: 75, z1: 82.3, high: 3.3, stair: 'east', seed: 811, sign: '酒', light: [0.1, 0.8, 0.95], tiles: [0.3, 0.6, 0.62] }, { x0: 36, x1: 48, z0: 74.6, z1: 82.3, high: 3.5, stair: 'west', seed: 829, sign: '茶', light: [0.05, 0.85, 0.5], tiles: [0.4, 0.75, 0.5] }];
export const TREE = { x: 22, z: 73.4, r: 2.1, high: 8.6 } as const;

/** a stall: the middle of its back, and where it looks (0 south, 90 east). Between the groups one stands at the railing */
export const STALLS: readonly (readonly [x: number, z: number, turn: number])[] = [
  ...[99.5, 102.8, 106.1, 119.5, 122.8, 126.1, 138, 141.3].map((z) => [-28, z, 90] as const), ...[126.5, 129.8, 137, 140.3].map((z) => [-11, z, -90] as const),
  ...[-25.5, -22.2, -15.5, -12.2, 4.2, 7.5, 10.8, 15, 18.3, 24.5, 27.8].map((x) => [x, 143.2, 180] as const), ...[14, 17.3, 24.5, 27.8].map((x) => [x, 126.6, 0] as const),
  /* (none before the stair down to the dyers, z 96.6 to 100.8) */ ...[109.4, 102.8, 106.1, 118, 121.3, 137.5, 140.8].map((z) => [30, z, -90] as const),
  // on the square: along its northern railing, two groups back to back on the middle deck, and before the house fronts in the south
  ...[-46, -42.7, -26.6, -23.3].map((x) => [x, 63.6, 0] as const), ...[-13.4, -10.1, 7.6, 10.9].flatMap((x) => [[x, 62.6, 0], [x, 61.4, 180]] as const), ...[37, 40.3, 46, 49.3].map((x) => [x, 66.6, 0] as const), ...[-6, -2.7, 5.5, 8.8, 14, 17.3].map((x) => [x, 81.2, 180] as const),
  // and the second half of them (loud.ts)
  ...MORE,
];
/** round tables with four stools each: round the middle, in the islands of the street along the gorge, before the kitchens, and in the long hall */
export const TABLES: readonly (readonly [x: number, z: number, /** on a roof */ y?: number])[] = [
  [-6.9, 109.4], [-7.2, 119.4], [12.6, 110.4], [-2.8, 122.6], [5.2, 123.4], [-17.6, 107.4], [-17.2, 110.4], [-17.4, 118], [-17.2, 121.2], [15.5, 107.5], [18.9, 107.1], [16.8, 110.2], [19.4, 118], [15.8, 119.8], [19.2, 121.8],
  [5.4, 134.2], [8.6, 133.8], [11.8, 134.2], [15, 133.8],
  // by the house of the stair, and in the west street's northern end
  [20.6, 98], [20.4, 101.3], [-20.4, 87.3], [-20.6, 98.7],
  // on the square, and on the two roofs
  [-32.2, 78.4], [-32, 81], [-19.2, 64.6], [-35.2, 64.9], [-35, 67.4], [-30.2, 64.9], [-30.6, 67.5], [26.8, 67.5], [33.6, 67.4], [18.6, 68.4], [52, 79.8], [55.2, 79.6], [52.4, 76.4],
  ...HOUSES.flatMap(({ x0, x1, z0, z1, high }): [number, number, number][] => [[x0 + 1.6, z0 + 1.6, high + 0.1], [(x0 + x1) / 2, (z0 + z1) / 2, high + 0.1], [x1 - 1.6, z0 + 1.6, high + 0.1]]),
];
/** rugs on the ground: their middle, half their length and width, which way they lie, and their colour (0 red, 1 blue, 2 green) */
export const RUGS: readonly (readonly [x: number, z: number, hx: number, hz: number, tint: 0 | 1 | 2])[] = [[-17.4, 98.4, 1.3, 2.2, 0], [-17.4, 108.9, 1.9, 3.4, 1], [-17.3, 119.6, 1.9, 3.3, 0], [17.1, 108.4, 3.2, 3.1, 0], [17.6, 119.9, 3.5, 3.5, 2], [10.2, 134, 6.6, 1.6, 1], [-21.7, 127, 1.7, 1.2, 0]];
/** what lies on the rugs of those who sell on the ground, and what stands beside the lanes: porters' goods */
export const HEAPS: readonly (readonly [part: 'basket' | 'crates' | 'crate' | 'carton', x: number, z: number, turn: number])[] = [
  ['basket', -18.1, 97, 0], ['basket', -16.8, 97.2, 30], ['basket', -18, 98.4, 60], ['basket', -16.7, 98.7, 10], ['crate', -17.9, 99.8, 20],
  ['crates', 21, 110.2, 100], ['carton', 21.2, 111, 40], ['crates', 21.2, 116.4, 260], ['crates', 14, 125.4, 180], ['crates', 26, 125.3, 170], ['carton', 25.2, 125.5, 65], ['crates', -9.7, 132.3, 90],
];
/** carts with their turn */
export const CARTS: readonly (readonly [x: number, z: number, turn: number])[] = [[-18.6, 91.2, 90], [30.2, 88.4, 80]];
/** benches before the opera, one behind the other: x0, x1, z */
export const BENCHES: readonly (readonly [x0: number, x1: number, z: number])[] = [[-7.6, -4.6, 142], [-3.4, -0.4, 142], [-7.6, -4.6, 140.4], [-3.4, -0.4, 140.4], [-7.6, -4.6, 138.8], [-3.4, -0.4, 138.8]];

/** Somebody who stays: where, which way he looks, how high he stands or sits, what he does and holds */
export interface Stays { readonly x: number; readonly z: number; readonly face: number; readonly y?: number; readonly seat?: number; readonly pose: Pose; readonly holds?: readonly Thing[]; readonly robe?: Robe; /** one of many: a cheap figure from 15 m on */ readonly many?: true; readonly child?: true }
export type Robe = 'red' | 'gold' | 'jade' | 'white';
const pick = <T>(list: readonly T[], i: number): T => list[((i % list.length) + list.length) % list.length]!;

/** at every stall somebody sells: with pan and ladle over the steam, calling, or behind his goods */
export const SELLERS: readonly Stays[] = STALLS.map(([x, z, turn], i) => { const a = turn * D, cooks = i % 4 === 1, /* (back to back with another: each a step to his own side, or two stand in one place) */ by = STALLS.some(([u, w], k) => k !== i && Math.hypot(u - x, w - z) < 1.9) ? 0.55 : 0; return { x: x - Math.sin(a) * 0.55 + Math.cos(a) * by, z: z - Math.cos(a) * 0.55 - Math.sin(a) * by, face: a, pose: cooks ? 'pot' : pick(['behind', 'calls', 'fold', 'haggles'] as const, i), ...(cooks && { holds: ['pan', 'ladle'] as const }) }; });
const BUYS: readonly (readonly [Pose, readonly Thing[]])[] = [['bag', ['bag']], ['listen', []], ['haggles', []], ['bowl', ['bowl', 'sticks']], ['strap', ['pack']], ['fold', []], ['talk', []]];
/** and before it one or two who buy */
export const BUYERS: readonly Stays[] = STALLS.flatMap(([x, z, turn], i) => { const a = turn * D, c = Math.cos(a), s = Math.sin(a); return (i % 3 === 0 ? [0.1] : [-0.55, 0.5]).map((along, k) => { const [pose, holds] = pick(BUYS, i * 2 + k * 3); return { x: x + s * 1.72 + c * along, z: z + c * 1.72 - s * along, face: a + Math.PI + along * 0.3, pose, holds, many: true as const }; }); });
/** at the round tables, two or three of the four stools taken */
export const DINERS: readonly Stays[] = TABLES.flatMap(([x, z, y], i) => [0, 1, 2, 3].filter((k) => (k + i) % 4 !== 3 && !(i % 3 === 1 && k === 1)).map((k) => { const a = k * Math.PI / 2 + x, c = Math.cos(a), d = Math.sin(a); return { x: x + c * 0.92, z: z + d * 0.92, face: Math.atan2(-c, -d), ...(y && { y }), seat: 0.46, pose: 'eat' as const, holds: ['bowl', 'sticks'] as const, many: true as const }; }));
/** on the round stage: who beats the great drum, and who plays beside him */
export const PLAYERS: readonly Stays[] = [{ x: MIDDLE.x, z: MIDDLE.z + 1.48, y: ROUND.high, face: Math.PI, pose: 'wash', robe: 'red' }, { x: MIDDLE.x + 1.3, z: MIDDLE.z - 0.7, y: ROUND.high, face: 120 * D, seat: 0.46, pose: 'chats', robe: 'gold' }, { x: MIDDLE.x - 1.35, z: MIDDLE.z - 0.6, y: ROUND.high, face: -120 * D, seat: 0.46, pose: 'chats', robe: 'jade' }];
/** the dancers with their umbrellas go round them */
export const DANCE = { r: 2, count: 4, pace: 0.75 } as const;
/** on the opera's boards: a lady with a fan, a general, and who holds the umbrella over her */
export const SINGERS: readonly Stays[] = [{ x: -4.9, z: 146, y: OPERA.high, face: Math.PI, pose: 'fan', holds: ['fan'], robe: 'red' }, { x: -2.6, z: 145.9, y: OPERA.high, face: Math.PI + 0.35, pose: 'proud', robe: 'gold' }, { x: -5.6, z: 147, y: OPERA.high, face: Math.PI, pose: 'umbrella', holds: ['umbrella'], robe: 'jade' }, { x: -0.8, z: 146.8, y: OPERA.high, face: Math.PI + 0.4, pose: 'tells', robe: 'white' }];
/** on the benches, and standing behind them */
export const AUDIENCE: readonly Stays[] = [
  ...BENCHES.flatMap(([x0, x1, z], i) => [0.35, 0.95, 1.55, 2.2, 2.7].filter((_, k) => (k * 3 + i * 2) % 5 !== 4).map((d, k) => ({ x: Math.min(x1 - 0.25, x0 + d), z, face: 0, seat: 0.46, pose: (k + i) % 4 === 1 ? 'chats' as const : 'hears' as const, many: true as const }))),
  ...[[-8.6, 139.4], [-6.6, 137.6], [-5, 137.4], [-2.4, 137.5], [-0.9, 137.7], [0.9, 139.8]].map(([x, z], i) => ({ x: x!, z: z!, face: Math.atan2(-4 - x!, 146 - z!), pose: pick(['fold', 'points', 'behind', 'hip'] as const, i), many: true as const })),
];
/** round the round stage, in a loose ring with gaps */
export const LOOKERS: readonly Stays[] = [8, 34, 58, 104, 128, 152, 196, 222, 262, 288, 330].map((deg, i) => { const a = deg * D, r = 3.7 + (i % 3) * 0.3; return { x: MIDDLE.x + Math.sin(a) * r, z: MIDDLE.z + Math.cos(a) * r, face: a + Math.PI, pose: pick(['fold', 'laughs', 'behind', 'points', 'phone', 'hip'] as const, i), ...(i % 6 === 4 && { holds: ['phone'] as const }), many: true as const }; });

/** On the square: the ring where two lions dance, each with two people under it, one so far behind the other; and who beats the drum for them */
export const LIONS = { x: -1, z: 63.4, r: 1.8, ring: 3.3, pace: 1.15, count: 2, behind: 1.35 } as const, DRUM = { x: 1.6, z: 60.5 } as const;
/** the kitchen in the west, a stove with three pans under a hood of tin: its middle, half its length and depth */
export const KITCHEN = { x: -35, z: 64.6, hx: 2.3, hz: 0.5 } as const;
/** benches at the northern railing, and the telescopes between them */
export const VIEWS = { benches: [[-12.6, -10.2], [6.6, 9]], z: 57.2, glasses: [[-5.6, 56.95], [3.4, 56.95]] } as const;
/** the wall of lanterns at the square's eastern end, on a frame of bamboo along the railing: it looks west down the whole lane */
export const LANTERNS = { x: 58.9, z0: 67.2, z1: 74.8, high: 3.9 } as const;
/** the dyers' cloths at its western end, over the railing */
export const CLOTHS = { x: -49.3, z0: 62.7, z1: 81.9, low: 1.35, high: 11.6 } as const;
/** the shadow play in the corner by the kitchens' street: its screen */
export const PLAY = { x: 32.4, z: 81.2 } as const;
const KID = { child: true as const, pose: 'points' as const }, N = Math.PI;
/** all others who are out on the square */
export const OUTSIDE: readonly Stays[] = [
  ...[20, 48, 76, 100, 128, 205, 232, 258, 284, 312, 338].map((deg, i): Stays => { const a = deg * D, r = 4.05 + (i % 3) * 0.22; return { x: LIONS.x + Math.sin(a) * r, z: LIONS.z + Math.cos(a) * r, face: a + N, pose: pick(['laughs', 'fold', 'points', 'behind', 'phone', 'hip', 'laughs'] as const, i), ...(i % 7 === 4 && { holds: ['phone'] as const }), many: true }; }),
  { ...KID, x: LIONS.x + 3.3, z: LIONS.z + 1.5, face: -2 }, { ...KID, x: LIONS.x - 3.2, z: LIONS.z + 1.7, face: 2, pose: 'laughs' }, { x: DRUM.x + 0.3, z: DRUM.z - 0.62, face: -0.4, pose: 'wash', robe: 'gold' },
  // three cooks behind the stove, and who waits before it
  ...[-1.5, 0, 1.5].map((d, i): Stays => ({ x: KITCHEN.x + d, z: KITCHEN.z - 0.95, face: 0, pose: i === 1 ? 'calls' : 'pot', ...(i !== 1 && { holds: ['pan', 'ladle'] as const }), robe: 'white' })), ...[-1.8, -0.7, 1.1].map((d, i): Stays => ({ x: KITCHEN.x + d, z: KITCHEN.z + 1.35, face: N + d * 0.1, pose: pick(['bowl', 'fold', 'bag'] as const, i), holds: pick([['bowl', 'sticks'], [], ['bag']] as const, i), many: true })),
  // the kite seller and the goldfish, with children
  { x: 10, z: 78.4, face: N, pose: 'calls', robe: 'jade' }, { ...KID, x: 9, z: 76.2, face: 0.2 }, { ...KID, x: 10.9, z: 76, face: -0.2, pose: 'laughs' }, { x: 12, z: 76.1, face: -0.5, pose: 'hip', many: true }, { x: -10.5, z: 78.2, face: N, pose: 'tells', robe: 'red' }, { ...KID, x: -11, z: 76.2, face: 0.1, pose: 'over' }, { ...KID, x: -9.9, z: 76.1, face: -0.2 },
  // at the view: they sit, lean on the railing, look through the glass
  { x: -11.9, z: VIEWS.z, face: N, seat: 0.46, pose: 'chats', many: true }, { x: -11, z: VIEWS.z, face: N, seat: 0.46, pose: 'hears', many: true }, { x: 8.2, z: VIEWS.z, face: N, seat: 0.46, pose: 'phone', holds: ['phone'], many: true }, { x: -2.6, z: 56.82, face: N, pose: 'rail' }, { x: -1.7, z: 56.82, face: N + 0.2, pose: 'rail', many: true }, { x: 3.4, z: 57.5, face: N, pose: 'over' }, { x: 53.6, z: 65.82, face: N, pose: 'rail', many: true },
  // before the wall of lanterns at the eastern end: who sells them, a mother with two children, and two who can't choose
  { x: 57.6, z: 74.4, face: -2.2, pose: 'calls', robe: 'red' }, { x: 56.7, z: 69.4, face: N / 2, pose: 'hip', robe: 'jade' }, { ...KID, x: 57.3, z: 70.1, face: N / 2 }, { ...KID, x: 57.2, z: 68.6, face: 1.3, pose: 'laughs' }, { x: 56.4, z: 73, face: 1.7, pose: 'points', many: true }, { x: 55.9, z: 72.4, face: 1.4, pose: 'fold', many: true },
  // before the shadow play
  ...[[-1.5, 2.2], [-0.8, 1.9], [0, 2.1], [0.75, 1.85], [-0.4, 2.8]].map(([dx, dz], i): Stays => ({ ...KID, x: PLAY.x + dx!, z: PLAY.z - dz!, face: -dx! * 0.35, pose: pick(['laughs', 'points', 'hip', 'laughs', 'points'] as const, i) })), ...[[-1.7, 3.3], [0.5, 3.3], [1.2, 3]].map(([dx, dz], i): Stays => ({ x: PLAY.x + dx!, z: PLAY.z - dz!, face: -dx! * 0.3, pose: pick(['fold', 'behind', 'hip'] as const, i), many: true })),
  // on the bench round the tree
  ...[20, 75, 170, 245, 300].map((deg, i): Stays => ({ x: TREE.x + Math.sin(deg * D) * (TREE.r - 0.26), z: TREE.z + Math.cos(deg * D) * (TREE.r - 0.26), face: deg * D, seat: 0.46, pose: pick(['chats', 'hears', 'phone', 'bowl', 'fan'] as const, i), holds: pick([[], [], ['phone'], ['bowl'], ['fan']] as const, i), many: true })),
];

/** A stream: people one after another along a ring, there on one side of the lane and back on the other */
export interface Stream { readonly ring: readonly (readonly [number, number])[]; readonly count: number; /** porters behind loaded carts, slowly, and everybody makes way for them */ readonly carts?: true }
/** the middle of a cart is so far before whoever pushes it (m), and others keep so far from there */
export const CART = { ahead: 1.75, room: 1.5 } as const;
export const STREAMS: readonly Stream[] = [
  // the street along the gorge, all its length
  // (nobody passes where the gangs are to stand: -22, 114, then 24, 134 and -42, 70, and x -28 to -14, z 132 to 141)
  { ring: [[-24.9, 71.6], [-24.9, 107.8], [-22.4, 107.8], [-22.4, 71.6]], count: 17 }, { ring: [[-26.4, 120.2], [-26.4, 131], [-25, 131], [-25, 120.2]], count: 5 },
  // between the islands and the hall
  { ring: [[-15.4, 92], [-15.4, 124.6], [-13.2, 135.4], [-13.6, 124.6], [-13, 104.6], [-14.5, 100.6], [-14.5, 92], [-15.4, 89.4], [-15.4, 86], [-12.4, 80], [-15.4, 79], [-17, 86], [-17, 89]], count: 13 },
  // round the round stage
  { ring: [[1, 108], [5.2, 109.8], [7, 114], [5.2, 118.2], [1, 120], [-3.2, 118.2], [-5, 114], [-3.2, 109.8]], count: 9 },
  // the long hall in the south, there and back on both sides of its tables
  { ring: [[-8.2, 131], [1, 131.6], [17.4, 131], [17.4, 137], [2.6, 136.6], [-8.2, 135.4]], count: 17 },
  // the kitchens' street
  { ring: [[26.6, 78], [26.6, 92], [27, 124], [24, 124], [24.6, 97], [25.3, 92], [25.3, 78]], count: 18 },
  // over the square from end to end, and the long way round by its stalls
  { ring: [[-36.3, 69.7], [-28, 69.6], [-17.6, 69], [-7, 69.2], [5, 69.2], [16, 71.8], [18, 75.6], [27.6, 77], [30, 72], [36, 69.6], [50, 69.4], [50, 71.4], [36, 71.6], [26, 68.4], [17.8, 71], [4, 71.2], [-17, 71], [-30, 71], [-36.3, 70.9]], count: 17 },
  { ring: [[-36.3, 69.3], [14, 69.4], [18, 70], [22, 70.2], [28, 71.6], [50, 70.2], [54.6, 71], [50, 72.2], [34, 72.4], [30, 74.4], [21, 78.2], [12, 73.2], [-31, 72.8], [-36.3, 72.5]], count: 24 },
  // round the lions' ring, along the view
  { ring: [[-6.4, 58.6], [4.6, 58.6], [5, 68], [2.8, 76], [-3.8, 76], [-6.8, 68]], count: 10 },
  // carts for the stalls: in along the open lane, round the tree and back
  { ring: [[-36.3, 73.3], [-30, 73.2], [-8, 73.2], [6, 73.4], [13.4, 74], [18, 75.7], [22, 77.4], [27, 77], [30.6, 73.4], [30, 70], [26, 69.8], [16.4, 69.9], [6, 69.9], [-8, 69.9], [-30, 69.9], [-36.3, 70.1]], count: 2, carts: true },
  // from the kitchens to the gorge
  { ring: [[22, 104.9], [22, 103], [13.4, 104.1], [9.8, 104.35], [1, 105.4], [-5, 104.2], [-20, 103.8], [-20, 105], [-7.8, 106.3], [1, 106.8], [9.8, 106.6], [13, 105.9]], count: 14 },
  // round the island of kitchens south of the round stage
  { ring: [[-8.6, 124.7], [-1, 125.2], [2.4, 125.4], [9.6, 125], [10.4, 130.6], [-8.6, 130.6]], count: 12 },
];
const LOADS: readonly (readonly [Pose | null, readonly Thing[]])[] = [[null, ['bag']], [null, []], ['sack', ['sack']], [null, ['pack']], [null, []], ['crate', ['crate']], [null, []], ['pole', ['pole']], [null, ['bag']], [null, []]];
/** everybody in the streams: his way, where on it he begins, and what he carries */
export const FLOWS: readonly { readonly way: Way; readonly start: number; readonly pose: Pose | null; readonly holds: readonly Thing[] }[] = STREAMS.flatMap(({ ring, count, carts }, n) => {
  // (a stop every four metres or so, so that they begin spread out; each a little beside the one before him)
  const line = ring.flatMap(([x, z], i) => { const [a, b] = ring[(i + 1) % ring.length]!, k = Math.max(1, Math.round(Math.hypot(a - x, b - z) / 4)); return Array.from({ length: k }, (_, j) => [x + (a - x) * j / k, z + (b - z) * j / k] as const); });
  return Array.from({ length: count }, (_, i) => { const off = ((i * 7 + n) % 5 - 2) * 0.16, [pose, holds] = carts ? ['cart', ['cart']] as const : pick(LOADS, i * 3 + n); return { way: { stops: line.map(([x, z]) => [x + off, z + off] as const), ring: true, pace: carts ? 0.72 : 0.95 + ((i * 5 + n) % 7) * 0.06 }, start: Math.floor(i * line.length / count), pose, holds }; });
});

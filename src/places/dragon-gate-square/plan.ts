// Dragon Gate Square and the Covered Road as numbers, on docs/v2/city-plan.json. Metres; x east, z south, y up.
//
// One idea: the opposite of a maze. One straight street climbs to one level floor, the temple's roof at its end from
// the first step. Four ways leave the floor, one a side, each under a gate that looks like where it leads. One thing
// to climb: the rim balcony over the Throat. Everything else is wall.
import type { LifeSpot, LifeWay, PlaceLife } from '../../town/spots';
import type { P3, Span } from '../build';

export const ROAD = { x: [250, 105], y: [252, 262], z: [-8, 8], /** shops stand in the strip between the street and the homes */ shops: 12 } as const;
/** the street's height at x */
export const roadY = (x: number): number => ROAD.y[0] + ((ROAD.x[0] - x) / (ROAD.x[0] - ROAD.x[1])) * (ROAD.y[1] - ROAD.y[0]);
export const SQUARE = { x: [5, 105], z: [-50, 50], y: 262 } as const;
export const HEART: P3 = [55, 262, 12];
/** On the street's own line, so that it ends the view. (At the plan's 55, 38 the street's south wall hides it, and it hides the South Road from the heart.) */
export const TEMPLE = { x: 19, z: -2 } as const;
/** the ways out: the middle of each, how wide, where it goes on to, and the landmark behind it */
export const GATES = {
  'covered-road': { at: [105, 262, 0], wide: 16, side: 'east', to: [250, 252, 0], mark: [249, 259.8, -5], sees: 'the bright East gate under the cloth' },
  'train-street': { at: [31, 262, -50], wide: 10, side: 'north', to: [31, 262, -150], mark: [42, 312, -159.5], sees: 'the top of the tower over the end of the street, and the train coming in' },
  'lantern-arcade': { at: [5, 262, 24], wide: 8, side: 'west', to: [-145, 262, 60], mark: [-145.6, 268.6, 60.5], sees: 'the gate of the West Market at the end of the lanterns' },
  'south-road': { at: [30, 262, 50], wide: 8, side: 'south', to: [-25, 253, 222], mark: [19, 279, 82], sees: 'red lanterns going down, and a red gate tower over the low roofs' },
} as const satisfies Record<string, { at: P3; wide: number; side: string; to: P3; mark: P3; sees: string }>;
/** the monorail (agreed with the Station): one beam 1.2 m wide, its top at 268, in over the middle of Train Street's mouth, then west to a platform in the corner */
export const BEAM = { top: 268, wide: 1.2, x: 31, z: -40, turn: 10, platform: [8, 24] } as const;
/** how far down a way one can walk until its District is built */
export const STUB = 46;
/** the Dragon's Throat, and the one rise: a stair at its west end, in sight from the mouth of the road, up to a balcony along it */
export const THROAT = { x: [42, 68], z: [-76, -50] } as const;
export const RIM = { y: 266, x: [50, 63], z: [-51, -45.6], foot: 42.5 } as const;
/** and a stair down from its middle, towards the tea: up by the red one, down by this */
export const TEA_STAIR = { x: [57.6, 60.4], foot: -38.1 } as const satisfies { x: Span; foot: number };
/** the kite-seller's house at the balcony's east end: roofs in steps of 2 m, down to the tea stall. The first hook goes to the top one */
export const STEPS: readonly (readonly [x0: number, x1: number, y: number])[] = [[64, 72, 270], [72, 77, 268], [77, 82, 266], [82, 86.4, 264]];
/** the low rows south and west: a roof to hook up to, and drop from */
export const ROOFS = { y: 269, south: [50, 56] as Span, west: [-1, 5] as Span } as const;
/** what of the plain city (places/massing.ts) this place has built its own way: the street cut into the deck, the South Road's cut, the street's south side */
export const TAKEN = { clear: [[105, 250, -12, 12], [8, 40, 50, 102]] as [number, number, number, number][], drop: ['east-row-south', 'east-terrace-south', 'covered-road', 'south-road', 'delivery-stair', 'train-street'],
  cover: [{ min: [74, 250, -50.5], size: [31, 38, 1] }, { min: [104.5, 250, -50], size: [1, 38, 40] }, { min: [105, 240, -12.5], size: [145, 76, 1] }] as { min: [number, number, number]; size: [number, number, number] }[] };
/** where its light is gathered */
export const LIGHT: readonly Span[] = [[-44, 254], [248, 300], [-125, 104]];

/** where a shooter stands over the first fight's ground: the stepped roofs, 4 and 6 m up */
export const perches: Record<string, readonly P3[]> = { 'dragon-gate-square:tea-yard': [[79.5, 266, -46.4], [74.5, 268, -46.4]] };
/** the places the story asks for, by the parts in quests/places.ts */
export const spots: Record<string, P3> = {
  'dragon-gate-square:way-in': [238, roadY(238), 0],
  'dragon-gate-square:gate': [102, 262, 0],
  'dragon-gate-square:heart': HEART,
  'dragon-gate-square:first-scene': [40.6, 262, -48],
  'dragon-gate-square:yeung': [51.4, 266, -48.4],
  'dragon-gate-square:rail': [58, 266, -50.3],
  'dragon-gate-square:ling': [55.2, 266, -49.6],
  'dragon-gate-square:far-rail': [61.8, 266, -50.3],
  'dragon-gate-square:tea-stall': [92.6, 262, -28.4],
  'dragon-gate-square:tea-yard': [82, 262, -24],
  'dragon-gate-square:clock-yard': [30.4, 262, -32],
  'dragon-gate-square:upper-street': [57.5, 266, -47],
  'dragon-gate-square:station': [10, 262, -44.8],
  'dragon-gate-square:cat-low': [98, 262, 45],
  'dragon-gate-square:cat-high': [61.4, 266, -47.2],
};

/** What stands out on the floor, so that nobody crosses bare paving: all of it low, but for thin trunks, so that the eye still crosses the whole Square.
 *  A grove is a tree in a round stone seat. A cart is a pedlar's, flowers or fruit. A booth is a small stall; `s` is the way its front looks along z. */
export const GROVES: readonly (readonly [x: number, z: number])[] = [[93.4, -16], [71, -11], [59.5, -20], [75, 9.5], [91, 10.5], [39, 25], [23, 30], [17, -27], [69, 31], [84, 28.6]];
export const CARTS: readonly (readonly [x: number, z: number, turn: number])[] = [[62.6, -7, 0.2], [73.6, -5, 0], [54, 21.6, 0.3], [51, -10.5, 0.4], [37.5, -19, 1.2], [74.5, -39, 0.1], [84, -8, -0.5], [98.6, 6.4, 0.2], [43, 37, 0.8], [97.5, -24, 1.4], [14.5, 27, 0.6]];
export const BOOTHS: readonly (readonly [x: number, z: number, s: 1 | -1, cloth: 'red' | 'ochre' | 'mint'])[] = [[43.6, 44.6, -1, 'ochre'], [22, 45.4, -1, 'mint'], [39.6, 13.4, -1, 'red'], [98.4, 34, -1, 'mint'], [90, 45.4, -1, 'ochre'], [44, -14.4, 1, 'red'], [66.4, -43, 1, 'mint']];
/** the broken clock, and Ma's yard under it */
export const CLOCK: readonly [x: number, z: number] = [24.6, -32];
/** where the lion dances: on its red stage before the temple's steps, on the street's own line, so that the first look from the gate ends on it */
export const LION = { x: 46, z: -2, r: 6, stage: 4, high: 0.3 } as const;
/** the court before the temple: the great incense burner at the foot of its steps, and two stone benches to watch from */
export const BURNER = { x: 36, z: -2 } as const, SEATS = { x: 36.4, z: [-13.4, 10.6] } as const;
/** the cooks' stalls, along the south row; a counter 3 m long, its front to the north */
export const COOKS: readonly (readonly [x: number, z: number, cloth: 'red' | 'ochre' | 'mint'])[] = [[51, 44.6, 'red'], [57.4, 44.6, 'ochre'], [63.8, 44.6, 'mint']];
export const TABLES: readonly (readonly [x: number, z: number])[] = [[54, 38.4], [61.4, 38.4], [87.4, -31], [87.4, -37], [47.4, -21], [66, -24], [19, 37], [32.6, 41.4]];

/** first-floor balconies where somebody leans: the person, and the way they look */
export const RAILS: readonly (readonly [x: number, z: number, facing: number])[] = [[98.2, -49.05, 0], [102.6, -49.05, 0], [104.05, -24, -Math.PI / 2], [104.05, -32, -Math.PI / 2], [104.05, 27, -Math.PI / 2], [104.05, 38, -Math.PI / 2]];
const E = Math.PI / 2, W = -Math.PI / 2, S = 0, N = Math.PI, id = (s: string): string => `dragon-gate-square/${s}`, y = SQUARE.y;
const ring = (n: number, cx: number, cz: number, r: number, from = 0): { x: number; z: number; in: number }[] => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * Math.PI * 2; return { x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r, in: a + Math.PI }; });
const life: LifeSpot[] = [
  // the lion, its drum and its ring
  { id: id('lion'), at: [LION.x, y + LION.high, LION.z], facing: E, doing: 'lion', group: 'lion', always: true },
  { id: id('drum'), at: [LION.x - 5.4, y, LION.z + 1], facing: E, doing: 'drum', group: 'lion', always: true },
  ...ring(14, LION.x, LION.z, 6, 0.2).filter((p) => Math.abs(p.z - LION.z) > 3 && p.x < LION.x + 4.6).map((p, i): LifeSpot => ({ id: id(`ring-${i}`), at: [p.x, y, p.z], facing: p.in, doing: 'watch', group: 'lion', ...(i % 4 === 1 ? { who: 'child' as const } : {}) })),
  // three cooks, who buys, who eats
  ...COOKS.flatMap(([x, z], i): LifeSpot[] => [{ id: id(`cook-${i}`), at: [x, y, z + 0.75], facing: N, doing: 'cook', group: `cook-${i}`, always: true, dry: true }, { id: id(`buy-${i}a`), at: [x - 0.6, y, z - 1.1], facing: S, doing: 'buy', group: `cook-${i}` }, { id: id(`buy-${i}b`), at: [x + 0.7, y, z - 1.2], facing: S, doing: 'buy', group: `cook-${i}` }]),
  ...TABLES.flatMap(([x, z], t) => ring(4, x, z, 0.85).slice(0, t % 2 ? 3 : 4).map((p, i): LifeSpot => ({ id: id(`table-${t}${'abcd'[i]}`), at: [p.x, y, p.z], facing: p.in, doing: 'sit', on: 'bench', seat: 0.5, group: `table-${t}` }))),
  // Auntie Seven's neighbours at the tea stall
  { id: id('tea-1'), at: [91.6, y, -36.6], facing: E, doing: 'buy', group: 'tea' }, { id: id('tea-2'), at: [91.6, y, -31.4], facing: E, doing: 'buy', group: 'tea' },
  // at the temple
  { id: id('bow-1'), at: [37.6, y, -4.5], facing: W, doing: 'bow', group: 'temple' }, { id: id('bow-2'), at: [37.6, y, 2.8], facing: W, doing: 'bow', group: 'temple' }, { id: id('incense'), at: [34.6, y, 9], facing: N, doing: 'sell', group: 'incense', who: 'granny', always: true }, { id: id('incense-b'), at: [34.4, y, 6.8], facing: S, doing: 'buy', group: 'incense' },
  // in the first look from the gate: who bows in two rows, who talks in the middle of the floor, and a crowd at the sweet cart (all off the hero's line)
  ...[[39, -5.6], [39, 1.8], [39, 3.6], [38.4, -7.4], [37.4, -6.2], [38.2, 5.2]].map(([x, z], i): LifeSpot => ({ id: id(`row-${i}`), at: [x, y, z], facing: W, doing: 'bow', group: 'temple', ...(i === 4 ? { who: 'child' as const } : {}) })),
  ...[[57.4, -5.4], [66.2, -5.6], [88, 3.5]].flatMap(([x, z], g): LifeSpot[] => ring(3, x, z, 0.62, 0.4).map((p, i) => ({ id: id(`mid-${g}${'abc'[i]}`), at: [p.x, y, p.z], facing: p.in, doing: 'talk', group: `mid-${g}`, ...(g === 2 && i === 1 ? { who: 'child' as const } : {}) }))),
  { id: id('mid-3a'), at: [78.4, y, 3], facing: E, doing: 'talk', group: 'mid-3' }, { id: id('mid-3b'), at: [79.4, y, 3], facing: W, doing: 'talk', group: 'mid-3' },
  ...[72.8, 73.7, 74.6].map((x, i): LifeSpot => ({ id: id(`sweet-${i}`), at: [x, y, -6.2], facing: S, doing: 'buy', group: 'cart-1', ...(i === 1 ? { who: 'child' as const } : {}) })),
  // on the stone benches either side of the court, watching the lion
  ...SEATS.z.flatMap((z, g) => [-1.1, 0, 1.1].slice(g).map((d, i): LifeSpot => ({ id: id(`court-${g}${'abc'[i]}`), at: [SEATS.x, y, z + d], facing: E, doing: 'sit', on: 'bench', group: `court-${g}` }))),
  // the bounty wall
  ...[18, 19.4, 21.2].map((z, i): LifeSpot => ({ id: id(`bounty-${i}`), at: [101.4, y, z], facing: E, doing: 'stand', group: 'bounty' })),
  // talk: under the trees, by the clock, at the station's door
  { id: id('clock-1'), at: [23.4, y, -26.6], facing: E, doing: 'talk', group: 'clock', who: 'old man' }, { id: id('clock-2'), at: [24.5, y, -26.6], facing: W, doing: 'talk', group: 'clock', who: 'old man' },
  { id: id('bench-1'), at: [10.2, y, 31.4], facing: E, doing: 'sit', on: 'bench', group: 'bench' }, { id: id('bench-2'), at: [10.2, y, 32.4], facing: E, doing: 'sit', on: 'bench', group: 'bench' },
  { id: id('talk-1'), at: [70, y, -38], facing: E, doing: 'talk', group: 'talk-a' }, { id: id('talk-2'), at: [71.1, y, -38], facing: W, doing: 'talk', group: 'talk-a' }, { id: id('talk-3'), at: [70.5, y, -37], facing: N, doing: 'talk', group: 'talk-a' },
  { id: id('wait-1'), at: [17, y, -36], facing: W, doing: 'stand', group: 'station' }, { id: id('wait-2'), at: [18.2, y, -35.4], facing: W, doing: 'stand', group: 'station', who: 'girl' },
  // on the balcony, and at the rails of the homes round the floor
  { id: id('rim-1'), at: [59.6, RIM.y, -50.6], facing: N, doing: 'lean', group: 'rim' }, { id: id('rim-2'), at: [60.7, RIM.y, -50.6], facing: N, doing: 'lean', group: 'rim' },
  ...(RAILS).map(([x, z, f], i): LifeSpot => ({ id: id(`rail-${i}`), at: [x, 265.6, z], facing: f, doing: 'lean', group: `rail-${i >> 1}` })),
  // out on the floor: pairs on the round seats, and who sells and buys at the booths and the carts
  ...GROVES.flatMap(([x, z], g): LifeSpot[] => [-0.5, 0.5].slice(0, g % 3 === 2 ? 1 : 2).map((v, i) => { const t = (g % 4) * (Math.PI / 2), sx = Math.sin(t), cz = Math.cos(t); return { id: id(`grove-${g}${'ab'[i]}`), at: [x + sx * 1.55 + cz * v, y, z + cz * 1.55 - sx * v], facing: t, doing: 'sit', on: 'bench', group: `grove-${g}` }; })),
  ...BOOTHS.flatMap(([x, z, s], i): LifeSpot[] => [{ id: id(`booth-sell-${i}`), at: [x, y, z - s * 0.8], facing: s > 0 ? S : N, doing: 'sell', group: `booth-${i}`, always: true, dry: true }, { id: id(`booth-buy-${i}`), at: [x + 0.4, y, z + s * 1.2], facing: s > 0 ? N : S, doing: 'buy', group: `booth-${i}` }]),
  ...CARTS.map(([x, z, t], i): LifeSpot => ({ id: id(`cart-${i}`), at: [x + Math.sin(t) * 1.3, y, z + Math.cos(t) * 1.3], facing: t + Math.PI, doing: 'sell', group: `cart-${i}`, always: true, ...(i % 2 ? { who: 'granny' as const } : {}) })),
  // the Covered Road: sellers behind their counters, buyers before them, never on the middle of the street
  ...[232, 214, 196, 178, 160, 142, 124].flatMap((x, i): LifeSpot[] => { const s = i % 2 ? 1 : -1, f = s > 0 ? N : S; return [{ id: id(`road-sell-${i}`), at: [x, roadY(x), s * 9.5], facing: f, doing: 'sell', group: `road-${i}`, always: true, dry: true }, { id: id(`road-buy-${i}`), at: [x + 0.5, roadY(x + 0.5), s * 7.3], facing: f + Math.PI, doing: 'buy', group: `road-${i}` }]; }),
];
/** the same line with a point at least every 7 m */
const dense = (p: readonly (readonly [number, number, number])[], loop: boolean): P3[] => p.flatMap((a, i): P3[] => { const c = p[(i + 1) % p.length], n = i === p.length - 1 && !loop ? 1 : Math.ceil(Math.hypot(c[0] - a[0], c[2] - a[2]) / 7); return Array.from({ length: n }, (_, k) => [0, 1, 2].map((j) => a[j] + ((c[j] - a[j]) * k) / n) as unknown as P3); });
const ways: LifeWay[] = [
  { id: id('children'), loop: true, who: 'children', people: 3, points: [[62, y, 4.8], [67, y, 11], [66, y, 22], [61, y, 29], [53, y, 29], [46, y, 23], [45, y, 13], [48, y, 4.8]] },
  { id: id('chase'), loop: true, who: 'thief and guard', people: 2, points: [[60, y, -12], [66, y, -15], [78, y, -13], [80, y, -6], [84, y, 5], [84, y, 15], [74, y, 16], [60, y, 24], [43, y, 28], [45, y, 13], [47, y, 6.6], [54.6, y, 2.4], [55, y, -8]].map((p) => p as unknown as P3) },
  { id: id('stroll'), loop: true, who: 'strollers', people: 6, points: [[95, y, 6], [80, y, 6.5], [62, y, 8], [44, y, 20], [34.4, y, 21], [33.4, y, 33], [44, y, 33], [64, y, 34.4], [72, y, 37.6], [92, y, 39.4], [95, y, 26]].map((p) => p as unknown as P3) },
  { id: id('cross'), loop: true, who: 'strollers', people: 5, points: [[69.6, y, 3.6], [69.6, y, -8], [64, y, -10], [60.2, y, -9], [60.2, y, 3.6]].map((p) => p as unknown as P3) },
  { id: id('porters'), loop: false, who: 'porters', people: 3, points: [[244, roadY(244), -5], [200, roadY(200), -5], [150, roadY(150), -5], [104, y, -5], [80, y, -18], [60, y, -30], [36, y, -35], [28.2, y, -47], [28.2, y, -88]].map((p) => p as unknown as P3) },
];
export const LIFE: PlaceLife = { place: 'dragon-gate-square', spots: life, ways: ways.map((w) => ({ ...w, points: dense(w.points, w.loop) })) };

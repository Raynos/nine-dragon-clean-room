// Taiping Ward by hand, the second one (quest 5): the numbers its grey (layout.ts) and its checks are made from.
// Metres; x east, z south, y up, in the city's own place (docs/v2/city-plan.json).
//
// One idea: everyone lives round Mr. Ho's pot. One court, at one height, with the pot in the middle of it. You come in
// high, by the Water Gate, and see it all: one wide stair goes down straight ahead, or you glide off the plank. West
// across the court is the wall of a hundred dentist signs; there the chalk turns you north, down one straight street to
// the red pipes and the Dial. That is the whole walk. The Light Shaft beside the street is to look down, not to go down.
import type { LifeSpot, LifeWay, PlaceLife } from '../../town/spots';
import type { P3, Span } from '../build';

/** the court; the Water Gate's terrace; the chalk street's lower end; the roofs round the court; the top of it all */
export const F = 194, GATE = 211, LOW = 187, ROOF = 201, SOUTH_TOP = 222, TOP = 240;
export const BOX = { x: [-120, -34], z: [17, 112] } as const satisfies Record<string, Span>;
export const COURT = { x: [-118, -46], z: [58, 94] } as const satisfies Record<string, Span>;
/** the court's north-east corner, at the foot of the stair: the laundry */
export const LAUNDRY = { x: [-62, -36], z: [48, 58] } as const satisfies Record<string, Span>;
export const TERRACE = { x: [-60, -34], z: [94, 112] } as const satisfies Record<string, Span>;
/** The join with Eighteen Steps: the middle of the threshold, its width. All north of z 112 is ours, all south of it theirs;
 *  both floors are level there at 211. Each shuts its own side with parts in a mark 'closed' named after the other. */
export const STEPS_JOIN = { at: [-40, GATE, 112] as P3, wide: 10 } as const;
/** the one stair, north from the terrace: two flights and a landing */
export const STAIR = { x: [-46, -36], z: [94, 77, 73, 56], mid: 202.5 } as const;
/** the plank over the court, to glide from */
export const PLANK = { x: -54, z: [94, 91.4], wide: 2 } as const;
/** the street under the houses on the south side, open to the court all along */
export const ARCADE = { x: [-118, -60], z: [94, 104] } as const satisfies Record<string, Span>;
/** the low house on the north side, with the lift's door in its front */
export const LOFT = { x: [-86, -62], z: [50, 58] } as const satisfies Record<string, Span>;
/** the chalk street: ten metres wide, down one flight, then level to the pipes */
export const CHALK = { x: [-118, -108], stair: [56, 42], end: 18 } as const;
export const SHAFT = { x: [-107, -86], z: [42, 56], foot: 168 } as const;
/** the tea stall's corner, by the rail over the canyon */
export const TEA = { x: [-108, -94], z: [18, 30] } as const satisfies Record<string, Span>;
/** The join with Dragon Vein: a bridge 6 m wide beside three red pipes, shut until the Vein is built */
export const VEIN_JOIN = { at: [-113, LOW, 17] as P3, wide: 5, dial: [-120.6, 206.4, -29.2] as P3 } as const;
/** Mr. Ho's stall: the counter, and the awning you see from everywhere */
export const HO = { x: -74, z: 66, counter: [-79, -69], awning: { x: [-83, -65], z: [60, 70.5], y: 198.6 } } as const;
/** The heart of the court: a giant tooth on a bracket, before two storeys of lit surgeries, a hundred signs over them. The glass: from where to where along the wall, and the foot of each storey of it over the floor */
export const TOOTH = [-115, 205.6, 76] as P3, SURGERY = { z: [65.6, 88.4], up: [3.9, 7.7], tall: 2.9, n: 7 } as const;

/** tables round the stall: four stools each. The middle of the court stays clear, for the fight */
export const TABLES: readonly (readonly [x: number, z: number])[] = [[-87.6, 64], [-87.6, 69.4], [-84, 73], [-60.6, 64], [-60.6, 69.4], [-64.4, 73], [-55.4, 66.6]];
export const GROVES: readonly (readonly [x: number, z: number])[] = [[-97, 68], [-97, 85], [-54, 79.4], [-69, 88.4], [-84, 88.4], [-105.6, 87]];
export const CARTS: readonly (readonly [x: number, z: number, turn: number])[] = [[-104, 61.4, 0], [-92.4, 60.6, 0.1], [-52.4, 60.4, 0.9], [-110, 90, 2.2], [-60, 84.8, 2.6]];
/** what is sold under the arcade: the middle of each counter */
export const SHOPS: readonly number[] = [-114, -104.6, -90.4, -68.4];
/** the doors along the chalk street with a number in chalk on them: how far down the street */
export const CHALKED: readonly number[] = [53, 46.4, 39.4, 34, 29.4];
export const COT = [-117, LOW, 24] as P3;

/** where each part of the story stands (quests/places.ts) */
export const spots: Record<string, P3> = {
  'taiping-ward:heart': [-74, F, 69.6], 'taiping-ward:plank': [PLANK.x, GATE + 0.2, 92.6], 'taiping-ward:chalk-first': [-115.6, F, 62], 'taiping-ward:chalk-last': [-114.6, LOW, 24],
  'taiping-ward:cut-through': [-98, F, 99], 'taiping-ward:laundry': [-55, F, 52.4], 'taiping-ward:drips': [-52.4, F, 89], 'taiping-ward:kitchen': [-79, F, 99],
  'taiping-ward:dentist': [-112.4, F, 83], 'taiping-ward:hall-lift': [-84, F, 60.4],
};
export const perches: Record<string, readonly P3[]> = { 'taiping-ward:laundry': [[-64, ROOF, 55]], 'taiping-ward:heart': [[-80, ROOF, 56], [-88, ROOF, 96]] };

/** where there is something to do, for the player and for who lives there: nobody walks 50 m without one */
export const DOES: readonly (readonly [what: string, at: P3])[] = [
  ['noodles', [-74, F, 69.6]], ['dentists', [-112.4, F, 83]], ['the first chalk', [-115.6, F, 62]], ['the last chalk', [-114.6, LOW, 24]], ['tea over the canyon', [-101, LOW, 23]], ['the wash-house', [-55, F, 52.4]],
  ['the shared kitchen', [-79, F, 97]], ['a herbalist', [-104.6, F, 97]], ['paper and gold', [-68.4, F, 97]], ['birds and cards at the Gate', [-56, GATE, 108]], ['the plank', [-54, GATE, 96]], ['soup on the landing', [-44, STAIR.mid, 75]],
  ['beans on the arcade roof', [-96, ROOF, 99]], ['pigeons on the loft', [-76, ROOF, 54]], ['beans by the far end', [-66, ROOF, 99]], ['the fortune teller, under the stair', [-49.4, F, 82]],
];

// ---------------------------------------------------------------- the life
const E = Math.PI / 2, W = -Math.PI / 2, S = 0, N = Math.PI, id = (s: string): string => `taiping-ward/${s}`;
const ring = (n: number, cx: number, cz: number, r: number, from = 0): { x: number; z: number; in: number }[] => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * Math.PI * 2; return { x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r, in: a + Math.PI }; });
const life: LifeSpot[] = [
  ...TABLES.flatMap(([x, z], t) => ring(4, x, z, 0.85).slice(0, [4, 3, 2, 4, 3, 2, 3][t]).map((p, i): LifeSpot => ({ id: id(`table-${t}${'abcd'[i]}`), at: [p.x, F, p.z], facing: p.in, doing: 'sit', on: 'bench', seat: 0.5, group: `table-${t}` }))),
  { id: id('ho-cook'), at: [-76.6, F, 65.2], facing: S, doing: 'cook', group: 'ho', always: true, dry: true }, { id: id('ho-buy'), at: [-77.6, F, 67.8], facing: N, doing: 'buy', group: 'ho' },
  ...GROVES.flatMap(([x, z], g): LifeSpot[] => [-0.5, 0.5].slice(0, 1 + (g % 2)).map((v, i) => { const t = [E, S, W, N, N, S][g], sx = Math.sin(t), cz = Math.cos(t); return { id: id(`grove-${g}${'ab'[i]}`), at: [x + sx * 1.55 + cz * v, F, z + cz * 1.55 - sx * v], facing: t, doing: 'sit', on: 'bench', group: `grove-${g}` }; })),
  ...CARTS.map(([x, z, t], i): LifeSpot => ({ id: id(`cart-${i}`), at: [x + Math.sin(t) * 1.3, F, z + Math.cos(t) * 1.3], facing: t + Math.PI, doing: 'sell', group: `cart-${i}`, always: true, ...(i % 2 ? { who: 'granny' as const } : {}) })),
  ...SHOPS.flatMap((x, i): LifeSpot[] => [{ id: id(`shop-sell-${i}`), at: [x, F, 101.8], facing: N, doing: 'sell', group: `shop-${i}`, always: true, dry: true }, { id: id(`shop-buy-${i}`), at: [x + 0.6, F, 99.7], facing: S, doing: 'buy', group: `shop-${i}`, dry: true }]),
  // waiting for a tooth to be pulled, on the bench under the signs
  ...[78.6, 79.5, 87].map((z, i): LifeSpot => ({ id: id(`tooth-${i}`), at: [-115.75, F, z], facing: E, doing: 'sit', on: 'bench', group: 'teeth' })),
  ...ring(3, -103, 72, 0.62, 0.4).map((p, i): LifeSpot => ({ id: id(`talk-${i}`), at: [p.x, F, p.z], facing: p.in, doing: 'talk', group: 'talk' })),
  { id: id('shaft-1'), at: [-96, F, 57.4], facing: N, doing: 'lean', group: 'shaft' }, { id: id('shaft-2'), at: [-95, F, 57.4], facing: N, doing: 'lean', group: 'shaft', who: 'child' },
  { id: id('wash-1'), at: [-59.4, F, 50.2], facing: N, doing: 'stand', group: 'wash', who: 'auntie', always: true }, { id: id('wash-2'), at: [-50, F, 50], facing: N, doing: 'stand', group: 'wash-b', who: 'granny', always: true },
  { id: id('fortune'), at: [-46.9, F, 82], facing: W, doing: 'sit', on: 'bench', group: 'fortune', always: true, who: 'old man' }, { id: id('fortune-ask'), at: [-49.2, F, 82], facing: E, doing: 'stand', group: 'fortune' },
  // up at the Gate
  { id: id('gate-1'), at: [-57.6, GATE, 96.2], facing: N, doing: 'lean', group: 'gate', always: true }, { id: id('gate-2'), at: [-50.6, GATE, 95.6], facing: N, doing: 'lean', group: 'gate-b', who: 'child', always: true },
  ...ring(3, -56, 107, 0.85).map((p, i): LifeSpot => ({ id: id(`cards-${i}`), at: [p.x, GATE, p.z], facing: p.in, doing: 'sit', on: 'bench', seat: 0.5, group: 'cards', always: true })),
  // the chalk street and the tea over the canyon
  { id: id('door-1'), at: [-109.4, LOW, 37], facing: W, doing: 'talk', group: 'door', always: true }, { id: id('door-2'), at: [-110.5, LOW, 37], facing: E, doing: 'talk', group: 'door', always: true },
  { id: id('tea-sell'), at: [-98, LOW, 27.8], facing: N, doing: 'sell', group: 'tea', always: true, dry: true }, { id: id('tea-buy'), at: [-97, LOW, 25.6], facing: S, doing: 'buy', group: 'tea' }, { id: id('canyon'), at: [-103, LOW, 18.6], facing: N, doing: 'lean', group: 'canyon', who: 'old man' },
];
/** the same line with a point at least every 7 m */
const dense = (p: readonly P3[], loop: boolean): P3[] => p.flatMap((a, i): P3[] => { const c = p[(i + 1) % p.length], n = i === p.length - 1 && !loop ? 1 : Math.ceil(Math.hypot(c[0] - a[0], c[2] - a[2]) / 7); return Array.from({ length: n }, (_, k) => [0, 1, 2].map((j) => a[j] + ((c[j] - a[j]) * k) / n) as unknown as P3); });
const ways: LifeWay[] = [
  { id: id('court'), loop: true, who: 'strollers', people: 6, points: [[-57, F, 75.4], [-74, F, 79], [-101, F, 79], [-111.6, F, 73], [-111.6, F, 92], [-100, F, 92], [-76, F, 92], [-57.6, F, 91.6]] },
  { id: id('arcade'), loop: false, who: 'porters', people: 3, points: [[-116, F, 97], [-62, F, 97]] },
  { id: id('stair'), loop: true, who: 'strollers', people: 4, points: [[-41.4, GATE, 98], [-41.4, GATE, 94], [-41.4, STAIR.mid, 77], [-41.4, STAIR.mid, 73], [-41.4, F, 56], [-40.6, F, 54.8], [-43.8, F, 54.6], [-43.8, F, 56], [-43.8, STAIR.mid, 73], [-43.8, STAIR.mid, 77], [-43.8, GATE, 94], [-43.8, GATE, 98]] },
];
export const LIFE: PlaceLife = { place: 'taiping-ward', spots: life, ways: ways.map((w) => ({ ...w, points: dense(w.points as P3[], w.loop) })) };

// West Market and the far end of the Lantern Arcade as numbers, on docs/v2/city-plan.json. Metres; x east, z south, y up.
//
// One idea: a market wound round a car park's ramp, in the sun. The Arcade runs in at the east side under the turning sign
// and goes straight on as the market's street. Everything stands on one level, in a ring round the spiral, so no way ends.
// There is one other level, the terrace: the train stops there. Two ways go up to it: Goldfish Steps, beside the sign, and
// the long way round, the ramp itself. Everything else is wall.
import type { LifeSpot, LifeWay, PlaceLife } from '../../town/spots';
import type { P3, Span } from '../build';
import { EDGE, STOPS } from '../line';

/** the deck, the terrace */
export const F = 262, T = 274;
export const BOX = { x: [-238, -145], z: [-20, 84] } as const;
/** the Lantern Arcade on its one straight line, from the Square's gate to the sign; the Square builds its first 46 m */
export const ARCADE = { from: [5, F, 24] as P3, to: [-145, F, 60] as P3, wide: 8, built: 46 } as const;
const L = Math.hypot(150, 36);
export const ARCADE_LONG = L;
/** a point `d` metres along the Arcade from the Square, `side` metres to the south of its middle; past its end it is the market's street */
export const down = (d: number, side = 0, v = 0): P3 => [5 - (150 / L) * d + (36 / L) * side, F + v, 24 + (36 / L) * d + (150 / L) * side];
/** bays on the Arcade's south side, over Taiping's open roof: from, to, along it. Somebody sells lanterns in each */
export const BAYS: readonly Span[] = [[62, 72], [96, 108], [130, 140]];

export const HEART: P3 = [-170, F, 66.6];
/** The heart of it: the turning sign, its middle. It is on a mast in the middle of the market, higher than the terrace, so that the platform, the
 *  head of Goldfish Steps, the Arcade and the street all see it; round the mast's foot is the goldfish sellers' great tank */
export const SIGN = { at: [-177, 275.4, 59.8] as P3, r: 4.2, high: 7.2 } as const, TANK = { r: 2.5, high: 2.5 } as const;
/** The ramp: one and a half turns of a road 8 m wide. It starts at the south, going west, climbs 1 in 16, and leaves at the north, going east, straight to the terrace. */
export const RAMP = { x: -195, z: 39, r: 17, wide: 8, turns: 1.5, to: -162 } as const;
const ROUND = RAMP.turns * 2 * Math.PI, LONG = ROUND * RAMP.r + (RAMP.to - RAMP.x);
/** the ramp at an angle (radians from its start), `r` metres from its middle */
export const rampAt = (a: number, r: number = RAMP.r): P3 => [RAMP.x - Math.sin(a) * r, F + ((T - F) * a * RAMP.r) / LONG, RAMP.z + Math.cos(a) * r];
export const ROUNDS = ROUND;
/** the shut door to the last turns of the ramp, down to Dragon Vein: in the wall under it, on the open middle's side */
export const VEIN_GATE = { a: 2.356, at: [RAMP.x - Math.sin(2.356) * 13, F, RAMP.z + Math.cos(2.356) * 13] as P3 } as const;
/** Goldfish Steps: two flights and a landing, up to the north */
export const STEPS = { x: [-162, -152], foot: 56, landing: [44, 38], mid: 268, top: 26 } as const;
/** the terrace: the head of both ways up; the platform's strip; the quiet end of it, out over the street */
export const TERRACE = { z: [8, 26], strip: -152, edge: STOPS['west-market'].at[0] - EDGE, quiet: [50, 55.6], quietX: -154 } as const;
/** the Vein Well's mouth: steam, and far down the red trunks */
export const WELL = { x: [-190, -160], z: [-20, 10] } as const;
/** where Dragon Vein's stair comes up in the middle of the ramp: shut with the same floor until it is built (dragon-vein/plan.ts TUNNEL).
 *  Quarters of a metre, so that the floors cut round it meet without a hair between them for the way-finder to fall in */
export const VEIN_STAIR = { x: [-190, -185.25], z: [29.5, 39.75] } as const;
/** the workshops on the west side, a roof to stand on; the engine shed's yard; the tailors' houses; the car breakers' corner */
export const SHOPS = { x: [-238, -231], z: [22, 60], roof: 266.2, n: 5 } as const;
export const SHED = { x: [-238, -206], z: [-20, 4], gate: [-229, -215], roof: 270 } as const;
export const TAILORS = { x: [-206, -190], z: 8, roof: 269 } as const;
export const YARD = { x: [-238, -218], z: [63, 84] } as const;
/** the low row along the south */
export const SOUTH = { z: 84, roof: 269, rows: [[-218, -201], [-192, -170], [-170, -145]] as readonly Span[] } as const;

/** stalls at the ramp's foot, their fronts to the street; cooks along the south row, theirs to the tables between */
export const STALLS: readonly number[] = [-186.5, -192.5, -198.5, -204.5, -210.5];
export const COOKS: readonly number[] = [-176, -186.5, -202.4, -213];
export const TABLES: readonly (readonly [x: number, z: number])[] = [[-181, 74.6], [-186, 73.6], [-191, 75], [-196.5, 74], [-202, 75], [-207, 74], [-192.4, 32.6], [-199, 36], [-194, 45], [-224, 15.4], [-168, 75.6]];
/** trees in round seats; pedlars' carts and how they are turned; small booths, `s` the way their front looks along z */
export const GROVES: readonly (readonly [x: number, z: number])[] = [[-177.5, 77.5], [-216, 79], [-154.5, 70.8], [-188.2, 46.6], [-203, 42.4], [-168.4, 24], [-210.2, 6.6], [-222.4, 33], [-222.4, 53]];
export const CARTS: readonly (readonly [x: number, z: number, turn: number])[] = [[-149.6, 77.6, 1.5], [-168.4, 37.4, 1.3], [-228.6, 9.6, 0.2], [-223, 43.4, 1.5], [-218.4, 64.4, 0.5], [-182, 12.8, 0], [-206.6, 78.4, 0.2], [-222, 62.6, 0.3]];
export const BOOTHS: readonly (readonly [x: number, z: number, s: 1 | -1, cloth: 'red' | 'ochre' | 'mint'])[] = [[-162.6, 81.6, -1, 'ochre'], [-156.6, 81.6, -1, 'red'], [-150.6, 81.6, -1, 'mint'], [-160, 74.4, 1, 'mint']];
/** The quiet end's mark, and the name of the steps: one goldfish of orange paper on a pole, its middle 7 m over the terrace. It
 *  lies across both looks at it, from Yee's lanterns and from the head of the steps */
export const FISH = { at: [-147.8, T + 7, 52.8] as P3, long: 5, turn: 0.35 } as const;
/** red awnings over the fish-sellers, up the steps' west side: each one double jump over the last, and the last a step under the terrace */
export const AWNINGS: readonly (readonly [z: number, y: number, long: number])[] = [[48.6, 264.7, 3.6], [44, 267.3, 3.6], [39.4, 269.9, 3.6], [34.8, 272.1, 3.6], [28.9, 273.4, 5.4]];
/** a round bed of flowers on the terrace, by the homes */
export const POND = { x: -148.4, z: 19.4, r: 2 } as const;
/** Yee's bench under her lanterns */
export const YEE = { x: -170, z: 69.8 } as const;

/** what of the plain city (places/massing.ts) this place has built its own way */
export const TAKEN = { drop: ['lantern-arcade'], cover: [] as { min: [number, number, number]; size: [number, number, number] }[] };

export const perches: Record<string, readonly P3[]> = {
  'west-market:rent-street': [[-157, STEPS.mid, 40], [-150, T, 52]],
  'west-market:workshops': [[-233, SHOPS.roof, 30], [-233, SHOPS.roof, 50]],
  'west-market:scrapyard': [[-235, F + 3.2, 70]],
};
/** the places the story asks for, by the parts in quests/places.ts */
export const spots: Record<string, P3> = {
  'west-market:station': [-147.6, T, 33],
  'west-market:heart': HEART,
  'west-market:rent-street': [-165, F, 57],
  'west-market:quiet-height': [-150, T, 54],
  'west-market:smith': [-186.5, F, 66.4],
  'west-market:old-works': [-222, F, -6],
  'west-market:scrapyard': [-226, F, 74],
  'west-market:workshops': [-224, F, 41],
  'west-market:dumplings': [-176, F, 79.8],
  'west-market:old-well': [-156, T, 10],
};

// ---------------------------------------------------------------- the life: who is where, and at what
const E = Math.PI / 2, W = -Math.PI / 2, S = 0, N = Math.PI, id = (s: string): string => `west-market/${s}`;
const ring = (n: number, cx: number, cz: number, r: number, from = 0): { x: number; z: number; in: number }[] => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * Math.PI * 2; return { x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r, in: a + Math.PI }; });
/** along the Arcade: facing down it to the market, and back to the Square */
const WEST = Math.atan2(-150, 36), SQUARE = WEST + Math.PI, OVER = Math.atan2(36, 150);
const life: LifeSpot[] = [
  // the street: stalls at the foot of the ramp, the first of them the smith's own
  ...STALLS.slice(1).flatMap((x, i): LifeSpot[] => [{ id: id(`stall-sell-${i}`), at: [x, F, 62.8], facing: S, doing: 'sell', group: `stall-${i}`, always: true, dry: true }, { id: id(`stall-buy-${i}`), at: [x + 0.5, F, 64.9], facing: N, doing: 'buy', group: `stall-${i}` }]),
  // the cooks along the south row, and who eats at the tables between
  ...COOKS.slice(1).flatMap((x, i): LifeSpot[] => [{ id: id(`cook-${i}`), at: [x, F, 82.8], facing: N, doing: 'cook', group: `cook-${i}`, always: true, dry: true }, { id: id(`cook-buy-${i}a`), at: [x - 0.7, F, 80.8], facing: S, doing: 'buy', group: `cook-${i}` }, { id: id(`cook-buy-${i}b`), at: [x + 0.8, F, 80.7], facing: S, doing: 'buy', group: `cook-${i}` }]),
  ...TABLES.flatMap(([x, z], t) => ring(4, x, z, 0.85).slice(0, [4, 3, 4, 2][t % 4]).map((p, i): LifeSpot => ({ id: id(`table-${t}${'abcd'[i]}`), at: [p.x, F, p.z], facing: p.in, doing: 'sit', on: 'bench', seat: 0.5, group: `table-${t}` }))),
  ...BOOTHS.flatMap(([x, z, s], i): LifeSpot[] => [{ id: id(`booth-sell-${i}`), at: [x, F, z - s * 0.8], facing: s > 0 ? S : N, doing: 'sell', group: `booth-${i}`, always: true, dry: true }, { id: id(`booth-buy-${i}`), at: [x - 0.5, F, z + s * 1.25], facing: s > 0 ? N : S, doing: 'buy', group: `booth-${i}` }]),
  ...GROVES.flatMap(([x, z], g): LifeSpot[] => [-0.5, 0.5].slice(0, g % 3 === 1 ? 1 : 2).map((v, i) => { const t = [N, E, W, E, E, W, S, E, E][g], sx = Math.sin(t), cz = Math.cos(t); return { id: id(`grove-${g}${'ab'[i]}`), at: [x + sx * 1.55 + cz * v, F, z + cz * 1.55 - sx * v], facing: t, doing: 'sit', on: 'bench', group: `grove-${g}` }; })),
  ...CARTS.map(([x, z, t], i): LifeSpot => ({ id: id(`cart-${i}`), at: [x + Math.sin(t) * 1.3, F, z + Math.cos(t) * 1.3], facing: t + Math.PI, doing: 'sell', group: `cart-${i}`, always: true, ...(i % 2 ? { who: 'granny' as const } : {}) })),
  // round Yee's lanterns, off the street's middle
  { id: id('lantern-1'), at: [-172.4, F, 68.4], facing: S, doing: 'buy', group: 'yee' }, { id: id('lantern-2'), at: [-175, F, 63], facing: E, doing: 'talk', group: 'loft' }, { id: id('lantern-3'), at: [-173.9, F, 63], facing: W, doing: 'talk', group: 'loft', who: 'child' },
  // under the sign, where people say they will meet
  ...ring(3, -158.6, 68.2, 0.62, 0.4).map((p, i): LifeSpot => ({ id: id(`sign-${i}`), at: [p.x, F, p.z], facing: p.in, doing: 'talk', group: 'sign' })),
  // goldfish: at the tanks beside the steps; and round the flower bed
  ...[48.6, 39.4, 30.2].map((z, i): LifeSpot => ({ id: id(`fish-${i}`), at: [-163.7, F, z], facing: E, doing: 'buy', group: `fish-${i}`, ...(i === 1 ? { who: 'child' as const } : {}) })),
  { id: id('pond-1'), at: [POND.x - 2.7, T, POND.z], facing: E, doing: 'stand', group: 'pond', who: 'child', always: true }, { id: id('pond-2'), at: [POND.x - 1.9, T, POND.z - 1.9], facing: 0.78, doing: 'stand', group: 'pond', who: 'granny', always: true },
  // the platform; nobody at the quiet end
  { id: id('wait-1'), at: [-145.6, T, 24.4], facing: E, doing: 'stand', group: 'platform', always: true }, { id: id('wait-2'), at: [-146.2, T, 40], facing: E, doing: 'talk', group: 'platform-b', always: true }, { id: id('wait-3'), at: [-145.1, T, 40], facing: W, doing: 'talk', group: 'platform-b', always: true }, { id: id('wait-4'), at: [-151.42, T, 33], facing: E, doing: 'sit', on: 'bench', group: 'platform-c', always: true },
  // the workshops, each with somebody at the bench
  ...[0, 1, 2, 3, 4].map((i): LifeSpot => ({ id: id(`mender-${i}`), at: [-232.6, F, 25.8 + i * 7.6], facing: E, doing: 'sell', group: `shop-${i}`, always: true, dry: true })), { id: id('mend-1'), at: [-230.6, F, 33.8], facing: W, doing: 'buy', group: 'shop-1' }, { id: id('mend-2'), at: [-230.6, F, 49], facing: W, doing: 'buy', group: 'shop-3' },
  // Cloth Way
  ...[-203, -197.5, -192.5].flatMap((x, i): LifeSpot[] => [{ id: id(`tailor-${i}`), at: [x, F, 8.8], facing: S, doing: 'sell', group: `tailor-${i}`, always: true, dry: true }, ...(i === 1 ? [] : [{ id: id(`tailor-buy-${i}`), at: [x + 0.4, F, 10.9], facing: N, doing: 'buy', group: `tailor-${i}` } as LifeSpot])]),
  { id: id('well-1'), at: [-176, F, 10.6], facing: N, doing: 'lean', group: 'well' }, { id: id('well-2'), at: [-174.9, F, 10.6], facing: N, doing: 'lean', group: 'well' },
  // the Arcade: a lantern seller in each bay, somebody looking down
  ...BAYS.flatMap(([p, q], i): LifeSpot[] => { const m = (p + q) / 2, s = i % 2 ? 2 : -2; return [{ id: id(`bay-sell-${i}`), at: down(m + s, 8), facing: N, doing: 'sell', group: `bay-${i}`, always: true }, { id: id(`bay-buy-${i}`), at: down(m + s, 5.9), facing: S, doing: 'buy', group: `bay-${i}` }, { id: id(`bay-sit-${i}`), at: down(m - s * 1.3, 7), facing: OVER, doing: 'sit', on: 'bench', group: `bay-sit-${i}` }]; }),
  { id: id('arcade-1'), at: down(84, -2.6), facing: WEST, doing: 'talk', group: 'arcade' }, { id: id('arcade-2'), at: down(85.1, -2.6), facing: SQUARE, doing: 'talk', group: 'arcade' }, { id: id('arcade-3'), at: down(118, 2.7), facing: WEST, doing: 'talk', group: 'arcade-b' }, { id: id('arcade-4'), at: down(119.1, 2.7), facing: SQUARE, doing: 'talk', group: 'arcade-b' },
  // round the great tank, under the turning sign
  ...[0.5, 1.5, 2.2, -0.9].map((a, i): LifeSpot => ({ id: id(`tank-${i}`), at: [SIGN.at[0] + Math.sin(a) * (TANK.r + 0.55), F, SIGN.at[2] + Math.cos(a) * (TANK.r + 0.55)], facing: a + Math.PI, doing: 'stand', group: 'tank', ...(i % 2 ? { who: 'child' as const } : {}) })),
];
/** the same line with a point at least every 7 m */
const dense = (p: readonly P3[], loop: boolean): P3[] => p.flatMap((a, i): P3[] => { const c = p[(i + 1) % p.length], n = i === p.length - 1 && !loop ? 1 : Math.ceil(Math.hypot(c[0] - a[0], c[2] - a[2]) / 7); return Array.from({ length: n }, (_, k) => [0, 1, 2].map((j) => a[j] + ((c[j] - a[j]) * k) / n) as unknown as P3); });
const ways: LifeWay[] = [
  // all the way round the ramp
  { id: id('ring'), loop: true, who: 'strollers', people: 6, points: [[-165, F, 64], [-180, F, 69.4], [-212, F, 69.4], [-219.4, F, 60], [-219.4, F, 22], [-208, F, 18.2], [-190, F, 15.4], [-171.4, F, 15.4], [-171, F, 30], [-171, F, 52]] },
  // between the Square's Arcade and the market, on both sides of it
  { id: id('arcade'), loop: true, who: 'strollers', people: 6, points: [down(52, -2), down(100, -1.2), down(146, -2), down(146, 2), down(100, 1.6), down(52, 2)] },
  { id: id('porters'), loop: false, who: 'porters', people: 3, points: [[-230.4, F, 47], [-227.4, F, 47], [-227, F, 66], [-212, F, 71.2], [-174.8, F, 71.2], [-172, F, 72.6], [-165, F, 72.6], [-164.6, F, 78.8], [-152, F, 79]] },
  { id: id('children'), loop: true, who: 'children', people: 3, points: [[-171.6, F, 20.6], [-165.4, F, 20.6], [-165.4, F, 41], [-171.6, F, 41]] },
];
export const LIFE: PlaceLife = { place: 'west-market', spots: life, ways: ways.map((w) => ({ ...w, points: dense(w.points as P3[], w.loop) })) };

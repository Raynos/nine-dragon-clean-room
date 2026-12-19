// West Market and the far end of the Lantern Arcade as numbers, on docs/v2/city-plan.json. Metres; x east, z south, y up.
//
// One idea: a market wound round a car park's ramp, in the sun. The Arcade runs in at the east side under the turning sign
// and goes straight on as the market's street. Everything stands on one level, in a ring round the spiral, so no way ends.
// There is one other level, the terrace: the train stops there. Two ways go up to it: Goldfish Steps, beside the sign, and
// the long way round, the ramp itself. Everything else is wall.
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
export const down = (d: number, side = 0, v = 0): P3 => [5 - (150 / L) * d - (36 / L) * side, F + v, 24 + (36 / L) * d - (150 / L) * side];
/** bays on the Arcade's south side, over Taiping's open roof: from, to, along it. Somebody sells lanterns in each */
export const BAYS: readonly Span[] = [[62, 72], [96, 108], [130, 140]];

export const HEART: P3 = [-170, F, 66.6];
/** the turning sign: its middle, over the street */
export const SIGN = { at: [-152.9, 268.9, 61.9] as P3, r: 4, high: 5.6 } as const;
/** The ramp: one and a half turns of a road 8 m wide. It starts at the south, going west, climbs 1 in 16, and leaves at the north, going east, straight to the terrace. */
export const RAMP = { x: -195, z: 39, r: 17, wide: 8, turns: 1.5, to: -162 } as const;
const ROUND = RAMP.turns * 2 * Math.PI, LONG = ROUND * RAMP.r + (RAMP.to - RAMP.x);
/** the ramp at an angle (radians from its start), `r` metres from its middle */
export const rampAt = (a: number, r: number = RAMP.r): P3 => [RAMP.x - Math.sin(a) * r, F + ((T - F) * a * RAMP.r) / LONG, RAMP.z + Math.cos(a) * r];
export const ROUNDS = ROUND;
/** Goldfish Steps: two flights and a landing, up to the north */
export const STEPS = { x: [-162, -152], foot: 56, landing: [44, 38], mid: 268, top: 26 } as const;
/** the terrace: the head of both ways up; the platform's strip; the quiet end of it, out over the street */
export const TERRACE = { z: [8, 26], strip: -152, edge: STOPS['west-market'].at[0] - EDGE, quiet: [50, 55.6], quietX: -154 } as const;
/** the Vein Well's mouth: steam, and far down the red trunks */
export const WELL = { x: [-190, -160], z: [-20, 10] } as const;
/** the workshops on the west side, a roof to stand on; the engine shed's yard; the tailors' houses; the car breakers' corner */
export const SHOPS = { x: [-238, -231], z: [22, 60], roof: 266.2, n: 5 } as const;
export const SHED = { x: [-238, -206], z: [-20, 4], gate: [-229, -215], roof: 270 } as const;
export const TAILORS = { x: [-206, -190], z: 8, roof: 269 } as const;
export const YARD = { x: [-238, -218], z: [63, 84] } as const;
/** the low row along the south */
export const SOUTH = { z: 84, roof: 269, rows: [[-218, -201], [-192, -170], [-170, -145]] as readonly Span[] } as const;

/** stalls at the ramp's foot, their fronts to the street; cooks along the south row, theirs to the tables between */
export const STALLS: readonly number[] = [-186.5, -192.5, -198.5, -204.5, -210.5];
export const COOKS: readonly number[] = [-176, -186.5, -206, -213];
export const TABLES: readonly (readonly [x: number, z: number])[] = [[-181, 74.6], [-186, 73.6], [-191, 75], [-196.5, 74], [-202, 75], [-207, 74], [-190.5, 33], [-199, 36], [-194, 45]];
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

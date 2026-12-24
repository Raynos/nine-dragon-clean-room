// The Hanging Galleries (part of D21): four storeys of planks hung before the New Tower's north-east face, over the letter walk, 80 m long each. Those who make the tower ready work there: they wash
// the windows, sew the curtains, carry the furniture. Measures. As on the letter walk one counts by slices of the tower: in a slice x runs along its face, and z is how far one is out from the wall.
//
//   up from the letter walk   a scaffold stair in slice 26, two flights
//   from storey to storey     stairs in slices 29, 23 and 29 again: whoever goes up walks the whole length of each
//   by the hook               from the top storey up to the crane's platform, and from that to the lookout
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import { SILL, STOREY, Y } from '../new-tower/plan';
import { UP, frame, half } from '../tower-walk/plan';
import { block, on, slope, type Deck } from '../mill-roofs/plan';

export { UP, block, half, on, slope, type Deck };
export const FIRST = 22, LAST = 30, SLICES = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
/** z of the planks from, to, and where the railing stands; how thick a storey's floor is */
export const IN = 0.12, OUT = 5.15, EDGE = 5.05, THICK = 0.24;
/** the storeys' floors, in the city's metres: each at the sill of a row of windows */
export const FLOORS = [0, 1, 2, 3].map((k) => Y + (SILL[1] - Y) + k * STOREY) as unknown as readonly [number, number, number, number];
/** storey k in slice n, as a deck of its own whose middle is at the foot of the wall */
export const deck = (k: number, n: number): Deck => { const { at, turn } = frame(n); return { x: at[0], z: at[2], turn, hx: half(OUT), hz: OUT, y: FLOORS[k]! }; };
/** the letter walk's floor in slice n, the same way */
export const walk = (n: number): Deck => ({ ...deck(0, n), y: UP });

/** a stair: slice, from which storey (-1: the letter walk), x from, to, y from, to; its middle and half its width in z */
export interface Flight { n: number; x: readonly [number, number]; y: readonly [number, number]; z: number }
export const WIDE = 0.6, LAND = { n: 26, x: [-4.5, -3.2], z: [2.7, 5.3], y: (UP + FLOORS[0]) / 2 } as const;
export const FLIGHTS: readonly Flight[] = [
  { n: 26, x: [3.9, -3.25], y: [UP, LAND.y], z: 4.65 }, { n: 26, x: [-3.25, 3.9], y: [LAND.y, FLOORS[0]], z: 3.35 },
  { n: 29, x: [2.9, -2.9], y: [FLOORS[0], FLOORS[1]], z: 4.35 }, { n: 23, x: [-2.9, 2.9], y: [FLOORS[1], FLOORS[2]], z: 4.35 }, { n: 29, x: [2.9, -2.9], y: [FLOORS[2], FLOORS[3]], z: 4.35 },
];
/** the openings over them: storey, slice, x from, to, z from, to; and at which end one comes up (1: at the greater x) */
export interface Hole { k: number; n: number; x: readonly [number, number]; z: readonly [number, number]; up: 1 | -1 }
export const HOLES: readonly Hole[] = [{ k: 0, n: 26, x: [0, 3.9], z: [2.7, 4], up: 1 }, { k: 1, n: 29, x: [-2.9, 1], z: [3.7, OUT], up: -1 }, { k: 2, n: 23, x: [-1, 2.9], z: [3.7, OUT], up: 1 }, { k: 3, n: 29, x: [-2.9, 1], z: [3.7, OUT], up: -1 }];

/** By the hook over the top storey: the crane's platform, and the lookout above it. Both stand out before the wall on struts */
const high = (n: number, x: number, up: number, hx: number, hz: number, z = 2.6): Deck => { const d = deck(3, n), p = on(d, x, z); return { x: p[0], z: p[2], turn: d.turn, hx, hz, y: FLOORS[3] + up }; };
export const CRANE = high(25, 0, 6.2, 2.4, 1.7), /** (narrow and close to the wall: farther out its own floor hid the ring from half of the platform below) */ NEST = high(25, -4.4, 11.8, 1.9, 1.3, 1.75);

/** each railing: a to b, in the city's metres. Round the outer edge, at both ends, and round the openings but for the side where one comes up */
export function rails(): (readonly [V3, V3])[] {
  const out: (readonly [V3, V3])[] = [], h = half(EDGE);
  for (const k of [0, 1, 2, 3]) {
    for (const n of SLICES) { const d = deck(k, n); out.push([on(d, h, EDGE), on(d, -h, EDGE)]); }
    const a = deck(k, FIRST), b = deck(k, LAST); out.push([on(a, h - .06, .2), on(a, h - .06, EDGE)], [on(b, -h + .06, EDGE), on(b, -h + .06, .2)]);
  }
  for (const { k, n, x: [x0, x1], z: [z0, z1], up } of HOLES) {
    const d = deck(k, n), e = z1 >= OUT ? EDGE : z1; out.push([on(d, x0, z0), on(d, x1, z0)]); if (z1 < OUT) out.push([on(d, x1, z1), on(d, x0, z1)]); const far = up > 0 ? x0 : x1; out.push([on(d, far, z0), on(d, far, e)]);
  }
  { const d = walk(LAND.n), up = LAND.y - UP, [x0, x1] = LAND.x, [z0, z1] = LAND.z; out.push([on(d, x0, z0, up), on(d, x0, z1, up)], [on(d, x0, z1, up), on(d, x1, z1, up)], [on(d, x1, z0, up), on(d, x0, z0, up)]); }
  for (const f of FLIGHTS) { const d = walk(f.n); for (const e of [-1, 1]) out.push([on(d, f.x[0], f.z + e * WIDE, f.y[0] - UP), on(d, f.x[1], f.z + e * WIDE, f.y[1] - UP)]); }
  for (const d of [CRANE, NEST]) { const { hx, hz } = d, w = hx - .06, q = hz - .06; out.push([on(d, w, q), on(d, w, -q)], [on(d, -w, -q), on(d, -w, q)], [on(d, w, -q), on(d, -w, -q)]); }
  return out;
}
/** the planks of storey k in slice n: x from, to, z from, to (the ends are cut to the slice's own slant where they are drawn) */
export function planks(k: number, n: number): (readonly [x0: number, x1: number, z0: number, z1: number])[] {
  const h = half(OUT), o = HOLES.find((q) => q.k === k && q.n === n); if (!o) return [[-h, h, IN, OUT]]; const all: (readonly [number, number, number, number])[] = [[-h, o.x[0], IN, OUT], [o.x[1], h, IN, OUT], [o.x[0], o.x[1], IN, o.z[0]]]; if (o.z[1] < OUT - .1) all.push([o.x[0], o.x[1], o.z[1], OUT]); return all;
}

/** Open fronts with a room behind them, at the storeys' ends: storey, slice, x and z of the front's middle, which way it looks, how wide, what is sold, the word on its board, its number */
type Room = { deck: Deck; x: number; z: number; turn: number; wide: number; trade: 'noodles' | 'hardware' | 'tea' | 'tailor' | 'electric' | 'herbs'; sign: string; seed: number };
const end = (k: number, first: boolean, trade: Room['trade'], sign: string, seed: number): Room => ({ deck: deck(k, first ? FIRST : LAST), x: first ? 1.75 : -1.75, z: 2.15, turn: first ? -90 : 90, wide: 3.8, trade, sign, seed });
export const ROOMS: readonly Room[] = [end(0, true, 'noodles', 'noodle', 21), end(0, false, 'tea', 'tea', 32), end(1, true, 'hardware', 'hardware', 43), end(1, false, 'tailor', 'tailor', 54), end(2, true, 'electric', 'electric', 65), end(2, false, 'tailor', 'tailor', 76)];

/** out of the kit (src/look/kit/block.ts): part, storey, slice, x, z, turn, seed */
export const GOODS: readonly (readonly [part: 'stall' | 'crates' | 'basket' | 'carton' | 'gas' | 'pot' | 'crate' | 'cistern', k: number, n: number, x: number, z: number, turn: number, seed: number])[] = [
  // the washers' storey: tubs and jars along the wall, two stalls with their backs to the drop
  ['stall', 0, 24, 1.2, 4.9, 180, 5], ['stall', 0, 24, -2.2, 4.9, 180, 12], ['stall', 0, 28, .4, 4.9, 180, 23], ['pot', 0, 23, 3.4, .7, 0, 7], ['pot', 0, 23, 2.7, .7, 0, 15], ['pot', 0, 27, -2.4, .7, 0, 22], ['basket', 0, 25, 2.8, .75, 0, 6], ['crates', 0, 27, 2.2, .75, 0, 9], ['gas', 0, 22, .8, .55, 0, 3], ['basket', 0, 28, -3.4, .8, 0, 16],
  // the sewers': bales and baskets
  ['stall', 1, 26, 1.8, 4.9, 180, 41], ['stall', 1, 27, .6, 4.9, 180, 47], ['basket', 1, 25, -1.6, .8, 0, 26], ['basket', 1, 25, -2.4, .8, 0, 31], ['crates', 1, 28, 1.4, .75, 0, 12], ['carton', 1, 24, -3.4, .8, 20, 4], ['basket', 1, 24, 2.2, 4.5, 0, 36],
  // what is carried up
  ['crates', 2, 24, 1.2, .75, 0, 21], ['crates', 2, 24, -1.4, .75, 0, 27], ['carton', 2, 25, 3, 4.5, 15, 8], ['crate', 2, 28, -2.2, .9, 10, 17], ['crate', 2, 28, -3.1, 1.1, 30, 19], ['carton', 2, 28, 1.6, 4.5, 0, 14], ['crates', 2, 29, 3.4, .75, 0, 33],
  ['crates', 3, 23, .2, .75, 0, 51], ['carton', 3, 24, -2, .8, 25, 24], ['crate', 3, 23, 1.7, .9, 0, 29], ['pot', 3, 22, -2.6, 4.6, 0, 61], ['pot', 3, 22, 3.4, 4.6, 0, 66], ['basket', 3, 26, -.6, .8, 0, 46],
];
/** wrapped for the move, out of the catalogue: storey, slice, x, z, turn, and what is solid of it: half its width, height, half its depth */
export const FURNITURE = [
  /* (none where the toll men fight: he hung on a wardrobe with the last of them behind it) */ ['sheeted-wardrobe', 2, 28, .4, .95, 0, .95, 2.1, .52], ['wrapped-bed', 2, 24, -3.3, .95, 0, 1.01, .8, .54], ['mattresses', 2, 28, 3.3, .95, 0, .98, .7, .52], ['sheeted-wardrobe', 2, 24, 3.6, .95, 0, .95, 2.1, .52], ['wrapped-bed', 3, 30, 1, .95, 0, 1.01, .8, .54], ['mattresses', 1, 24, .4, .95, 0, .98, .7, .52],
] as const;
/** out of the plain roofs' own kinds (src/zone/city/roofs.ts): kind, storey, slice, x, z, turn, number */
export const THINGS: readonly (readonly [kind: string, k: number, n: number, x: number, z: number, turn: number, no: number])[] = [
  ['tank', 0, 25, -1.6, 1.25, 0, 4], ['washing', 1, 28, -1.9, 1.1, 0, 17], ['washing', 1, 26, -2.6, 1.1, 0, 24], ['tank', 3, 23, -3, 1.3, 0, 9], ['awning', 3, 24, 1.6, 2.1, 0, 3], ['awning', 3, 26, 2.2, 2.1, 0, 8], ['aerial', 3, 30, -3.6, 1, 0, 6], ['garden', 3, 22, .4, 1.8, 90, 41],
];
/** Lamps under the floor above (on poles in the top storey): storey, slice, x */
export const LAMPS: readonly (readonly [k: number, n: number, x: number])[] = [0, 1, 2].flatMap((k) => SLICES.filter((n) => n > FIRST && n < LAST).map((n) => [k, n, (n + k) % 2 ? 1.4 : -1.4] as const));
export const POLES: readonly (readonly [n: number, x: number])[] = [[22, 4], [23, -3.6], [25, 3.8], [27, .4], [28, -3.8], [30, 1]];
/** curtains that hang to be looked over, on a line before the wall's side of the railing: storey, slice, x, how wide, how long, its colour's number */
export const CURTAINS: readonly (readonly [k: number, n: number, x: number, wide: number, long: number, colour: number])[] = [
  [0, 23, .4, 2.6, 1.5, 0], [0, 25, -.6, 3.4, 1.3, 1], [0, 27, 1.4, 2.8, 1.6, 2], [0, 29, -1.8, 3, 1.4, 3], [1, 22, -1.6, 3, 1.6, 2], [1, 24, -.6, 3.6, 1.5, 4], [1, 25, 1, 3, 1.7, 0], [1, 28, 2, 3.2, 1.5, 1], [1, 30, 1.6, 3, 1.6, 3], [2, 22, -1.8, 3, 1.4, 1], [2, 25, 0, 3.4, 1.5, 3], [2, 27, -.6, 3.2, 1.3, 0], [2, 30, 1.8, 3, 1.5, 4],
];
/** what stands on the planks and is solid */
export const stoodFurniture = (): Solid[] => FURNITURE.map(([, k, n, x, z, turn, w, h, d]) => { const q = deck(k, n); return block(on(q, x, z), q.turn + turn, w, h, d); });

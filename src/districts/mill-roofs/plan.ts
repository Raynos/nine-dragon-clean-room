// The Mill Roofs (part of D19): the roofs of the Four Towers, 125 m over their road, where those live who carry the water, mend the red wind mills and look after the pigeons. Measures, in the
// city's metres, taken from the city's own pieces (878defec). If a new city moves the towers, only this file changes.
//
//   from south to north   the market on the garden tower (B), the plank stair up, the street of huts on the third tower's higher slab with the way through its mill (HUTS), the hanging
//                         bridge, the cinema on the fourth tower (FILM); and 17 m under the huts, down the iron stair between the two slabs, the lofts and the tanks (LOFTS)
//   up from the road      the water carriers' hoist, from the servants' lane to the market's south-west corner
import type { V3 } from '../../look/parts/shape';
import type { Solid } from '../../core/place';

/** a roof: its middle, how it is turned (degrees, as Shape.at turns), half its width and depth, and its floor */
export interface Deck { x: number; z: number; turn: number; hx: number; hz: number; y: number }
export const MARKET: Deck = { x: 153.2, z: -153.5, turn: 0, hx: 10.2, hz: 8.7, y: 453.68 }, HUTS: Deck = { x: 157.05, z: -184.25, turn: -1.5, hx: 5.45, hz: 13.3, y: 457.68 }, FILM: Deck = { x: 150.6, z: -222.2, turn: -8.277, hx: 9.3, hz: 9.3, y: 453.68 }, LOFTS: Deck = { x: 141.3, z: -184.7, turn: -1.5, hx: 5.5, hz: 13.3, y: 440.7 };
export const DECKS = [MARKET, HUTS, FILM, LOFTS] as const;
/** a point of a deck, from its own middle, its own way round */
export const on = (d: Deck, x: number, z: number, up = 0): V3 => { const t = d.turn * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [d.x + c * x + s * z, d.y + up, d.z - s * x + c * z]; };
/** The mills: each stands on a plinth 9 m square, a good metre over its roof (the cinema's is drawn here, for the city's goes with the glass box that stood over it). The middle, how it is turned, the plinth's top */
export const MILLS = { market: { x: 153.2, z: -153.5, turn: -20, top: 454.76 }, huts: { x: 157.1, z: -184.3, turn: -16, top: 458.76 }, film: { x: 150.65, z: -222.19, turn: -18.3, top: 454.76 } } as const;
/** the cinema's seats and its screen lie the way its mill does: they stand on the plinth, between the legs */
export const SEATS: Deck = { x: MILLS.film.x, z: MILLS.film.z, turn: MILLS.film.turn, hx: 4.5, hz: 4.5, y: MILLS.film.top };
/** half the plinth; the four feet of the legs, from its middle; half a foot */
export const PLINTH = 4.5, FEET = 3.3, FOOT = 1.1;
/** up onto a plinth: which of its sides (degrees more than the mill's turn), how wide */
export const STEPS: readonly (readonly [mill: keyof typeof MILLS, side: number, wide: number])[] = [['market', -90, 3], ['market', 90, 3], ['huts', 0, 3.4], ['huts', 180, 3.4], ['film', 0, 3], ['film', -90, 3]];

/** Up the first mill by the hook: a ledge of planks on the side to the sun, and over it the lookout round its four legs, from which one sees the whole city */
export const LEDGE: Deck = { x: MILLS.market.x + Math.sin(-20 * Math.PI / 180) * 3.75, z: MILLS.market.z + Math.cos(-20 * Math.PI / 180) * 3.75, turn: -20, hx: 2.3, hz: 1.3, y: 460 }, NEST: Deck = { x: MILLS.market.x, z: MILLS.market.z, turn: -20, hx: 3.3, hz: 3.3, y: 466.2 };
/** a way between two roofs: from, to, how wide, and how deep it hangs */
export interface Link { from: V3; to: V3; wide: number; sag: number }
export const PLANKS: Link = { from: [157, MARKET.y, -162.1], to: [157, HUTS.y, -170.95], wide: 2.6, sag: 0 }, HANGS: Link = { from: on(HUTS, .2, -13.2), to: on(FILM, 5.2, 9.2), wide: 2.4, sag: .55 };
/** The iron stair between the slabs: from the huts' west side down to a landing by the core, and back down to the lofts. x of its two flights, half their width, z where they begin and turn */
export const IRON = { x: [150.3, 148.45], half: .8, from: -172.6, turn: -185.4, mid: (HUTS.y + LOFTS.y) / 2, far: -187.2 } as const;
/** the hoist's cage at the market's corner, and its door in the lane's north wall far below */
export const HOIST = { x: 145, z: -145.6, lane: 140.7 } as const;
export const SCREEN = { z: -7.5, wide: 7.6, high: 4.2, up: 1.1 } as const;

const yaw = (deg: number, tilt = 0): NonNullable<Solid['rot']> => { const a = deg * Math.PI / 360, b = tilt / 2; return { x: Math.cos(a) * Math.sin(b), y: Math.sin(a) * Math.cos(b), z: -Math.sin(a) * Math.sin(b), w: Math.cos(a) * Math.cos(b) }; };
/** a box that stands at that place, turned: half sizes; `y` its foot */
export const block = ([x, y, z]: V3, turn: number, hx: number, high: number, hz: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x, y: y + high / 2, z, hx, hy: high / 2, hz, rot: yaw(turn) });
/** the floor of a way that rises or falls, from a to b */
export const slope = (a: V3, b: V3, wide: number): Solid => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], flat = Math.hypot(dx, dz), long = Math.hypot(flat, dy), tilt = -Math.atan2(dy, flat), t = Math.atan2(dx, dz) * 180 / Math.PI, up = .1 * flat / long, back = .1 * dy / long;
  return { tone: 'floor', x: (a[0] + b[0]) / 2 + back * dx / flat, y: (a[1] + b[1]) / 2 - up, z: (a[2] + b[2]) / 2 + back * dz / flat, hx: wide / 2, hy: .1, hz: long / 2 + .03, rot: yaw(t, tilt) };
};
/** a link in so many straight pieces */
export const pieces = ({ from, to, sag }: Link, n: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const k = i / n; return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - Math.sin(k * Math.PI) * sag, from[2] + (to[2] - from[2]) * k]; });

/** Railings, each from its left to its right end as one sees it from the roof, on its deck: along the edges but for the ways */
/** (the ledge and the lookout are open where one comes up) */
export const RAILS: readonly (readonly [deck: Deck, ax: number, az: number, bx: number, bz: number])[] = [
  [MARKET, 10.1, -8.6, 10.1, 8.6], [MARKET, 10.1, 8.6, -6.6, 8.6], [MARKET, -10.1, 8.6, -10.1, -8.6], [MARKET, -10.1, -8.6, 2.4, -8.6], [MARKET, 5.2, -8.6, 10.1, -8.6],
  [LEDGE, 2.25, -1.25, 2.25, 1.25], [LEDGE, -2.25, 1.25, -2.25, -1.25], [NEST, 3.2, -3.2, 3.2, 3.2], [NEST, -3.2, 3.2, -3.2, -3.2], [NEST, -3.2, -3.2, 3.2, -3.2], [NEST, 3.2, 3.2, 1.3, 3.2], [NEST, -1.3, 3.2, -3.2, 3.2],
  [HUTS, 5.35, -13.2, 5.35, 13.2], [HUTS, 5.35, 13.2, 1.6, 13.2], [HUTS, -1.7, 13.2, -5.35, 13.2], [HUTS, -5.35, 10.6, -5.35, -13.2], [HUTS, -5.35, -13.2, -1.1, -13.2], [HUTS, 1.5, -13.2, 5.35, -13.2],
  [FILM, 9.2, -9.2, 9.2, 9.2], [FILM, 9.2, 9.2, 6.5, 9.2], [FILM, 3.9, 9.2, -9.2, 9.2], [FILM, -9.2, 9.2, -9.2, -9.2], [FILM, -9.2, -9.2, 9.2, -9.2],
  [LOFTS, 5.4, -13.2, 5.4, 9.4], [LOFTS, 5.4, 13.2, -5.4, 13.2], [LOFTS, -5.4, 13.2, -5.4, -13.2], [LOFTS, -5.4, -13.2, 5.4, -13.2],
];

/** What stands about, out of the plain roofs' own kinds (src/zone/city/roofs.ts): kind, deck, x, z, turn, its number */
export const THINGS: readonly (readonly [kind: string, deck: Deck, x: number, z: number, turn: number, no: number])[] = [
  ['awning', MARKET, -8.3, -1.2, 90, 3], ['awning', MARKET, 8.35, -.4, 90, 8], ['aerial', MARKET, 9.4, -7.6, 0, 6],
  ['coolers', HUTS, -4.5, -1.6, 90, 14],
  ['loft', LOFTS, -4, 10.6, 90, 8], ['loft', LOFTS, -4, 7.4, 90, 19], ['loft', LOFTS, -4, 4.2, 90, 33], ['tank', LOFTS, -3.9, -5.6, 0, 4], ['tank', LOFTS, -3.9, -8.4, 0, 9], ['tank', LOFTS, -1.2, -11.6, 0, 2], ['washing', LOFTS, 2.4, -11.2, 0, 17], ['garden', LOFTS, 3.3, 5.4, 90, 41], ['pipes', LOFTS, 4.7, -3.2, 90, 12],
  ['aerial', FILM, -8.3, -8.2, 0, 21], ['washing', FILM, -6.4, 8.3, 0, 45],
];
/** open fronts with a room behind them: deck, x and z of the front's middle, which way it looks, how wide, what is sold, the word on its board, and its number. `closed`: somebody's home */
export const ROOMS: readonly { deck: Deck; x: number; z: number; turn: number; wide: number; trade: 'noodles' | 'hardware' | 'tea' | 'tailor' | 'electric' | 'herbs'; sign: string; seed: number }[] = [
  { deck: HUTS, x: -2.45, z: 7.35, turn: 90, wide: 3.7, trade: 'hardware', sign: 'hardware', seed: 11 }, { deck: HUTS, x: 2.45, z: 8.6, turn: -90, wide: 3.9, trade: 'noodles', sign: 'noodle', seed: 22 },
  { deck: HUTS, x: -2.45, z: -9.7, turn: 90, wide: 3.9, trade: 'electric', sign: 'electric', seed: 33 }, { deck: HUTS, x: 2.45, z: -9.4, turn: -90, wide: 3.9, trade: 'tea', sign: 'tea', seed: 44 },
  { deck: FILM, x: 6.35, z: 4.6, turn: -90, wide: 3.4, trade: 'electric', sign: 'electric', seed: 55 },
];
/** a room's depth behind its front, and its height */ export const ROOM = { deep: 2.75, high: 2.75 } as const;
/** out of the kit (src/look/kit/block.ts): part, deck, x, z, turn, seed */
export const GOODS: readonly (readonly [part: 'stall' | 'crates' | 'basket' | 'carton' | 'gas' | 'pot' | 'crate' | 'cistern', deck: Deck, x: number, z: number, turn: number, seed: number])[] = [
  ['stall', MARKET, -9.75, -4.6, 90, 5], ['stall', MARKET, -9.75, -1.2, 90, 12], ['stall', MARKET, -9.75, 2.2, 90, 23], ['stall', MARKET, 9.75, -3.8, -90, 41], ['stall', MARKET, 9.75, -.4, -90, 47], ['stall', MARKET, 9.75, 3.2, -90, 52], ['stall', MARKET, 6.2, 8.25, 180, 63], ['stall', MARKET, -2.6, 8.25, 180, 57],
  ['basket', MARKET, -9.2, 4.4, 0, 6], ['basket', MARKET, -9.3, 5.1, 0, 11], ['crates', MARKET, 9.5, 5.4, -90, 9], ['carton', MARKET, 9.4, -5.9, 20, 4], ['crates', MARKET, -9.6, -6.9, 90, 3], ['pot', MARKET, 1.9, -8.1, 0, 14], ['pot', MARKET, 5.8, -8.1, 0, 18], ['crate', MARKET, -7.9, -7.9, 10, 7], ['basket', MARKET, 8.6, 7.9, 0, 16],
  ['pot', HUTS, -1.9, 12.7, 0, 31], ['pot', HUTS, 2, 12.7, 0, 37], ['gas', HUTS, 2.75, 11, 0, 3], ['pot', HUTS, -2.1, 5.1, 0, 42], ['crates', HUTS, -4.7, -7, 90, 12], ['pot', HUTS, -1.6, -12.7, 0, 46], ['pot', HUTS, 2, -12.7, 0, 51],
  ['crates', LOFTS, 4.5, -7.4, -90, 21], ['basket', LOFTS, -2.6, 12.4, 0, 26], ['carton', LOFTS, 4.6, 1.8, 15, 8], ['basket', LOFTS, -2.5, 8.9, 0, 36], ['gas', LOFTS, 4.7, -8.6, 0, 7],
  ['pot', FILM, 3.4, 8.7, 0, 54], ['pot', FILM, 7, 8.7, 0, 58], ['crate', FILM, 3.6, 5.9, 30, 17], ['carton', FILM, -8.5, 5, 0, 12], ['basket', FILM, 8.6, .4, 0, 41],
];
/** benches before the screen: he who sits looks to it (the seats' -z). Those further out than the plinth stand on the roof */
export const BENCHES: readonly (readonly [x: number, z: number])[] = [[-1.35, -2.6], [1.35, -2.6], [-1.35, -.9], [1.35, -.9], [-1.35, .8], [1.35, .8], [-1.35, 2.5], [1.35, 2.5], [-7.4, -2.6], [-7.4, -.8], [7.3, -2.6], [7.3, -.8]];
/** the posts of the gold cage round the cinema's mill, which the Four Towers draw (../four-towers/north.ts) */
export const CAGE: readonly (readonly [number, number])[] = [-6, -2, 2, 6].flatMap((p) => [[p, 6.15], [p, -6.15], [6.15, p], [-6.15, p]] as const);
export const benchAt = ([x, z]: readonly [number, number], up = 0): V3 => on(SEATS, x, z, up - (Math.abs(x) > 4.5 ? SEATS.y - FILM.y : 0));
/** lamps on posts: deck, x, z, and where the arm points */
export const LAMPS: readonly (readonly [Deck, number, number, number])[] = [[MARKET, -9.6, 7.4, 90], [MARKET, 6.6, -8.1, 0], [MARKET, 9.6, 6.9, -90], [HUTS, -4.9, 12.2, 90], [HUTS, 4.9, 4.8, -90], [HUTS, -4.9, -5.3, 90], [LOFTS, 4.9, 8.6, -90], [LOFTS, -4.9, 1.2, 90], [LOFTS, 4.9, -5.4, -90], [FILM, 8.8, 7.8, -90], [FILM, -8.8, 1.6, 90]];
/** paper lanterns: from deck, x, z, up to deck, x, z, up */
export const LINES: readonly (readonly [Deck, number, number, number, Deck, number, number, number])[] = [
  [MARKET, -9.9, -7.8, 3.6, MARKET, -2.6, -2.2, 4.6], [MARKET, -9.9, 7.9, 3.8, MARKET, -2.4, 2.6, 4.6], [MARKET, 9.9, -7.9, 3.8, MARKET, 2.5, -2.4, 4.6], [MARKET, 9.9, 7.9, 3.8, MARKET, 2.6, 2.4, 4.6],
  [NEST, -3.1, -3.1, 1.05, MARKET, 2.4, -8.6, 3.2], [NEST, 3.1, 3.1, 1.05, MARKET, 9.9, 7.9, 3.8],
  [HUTS, -2.4, 9.4, 2.85, HUTS, 2.4, 6.7, 2.85], [HUTS, -2.4, -7.9, 2.85, HUTS, 2.4, -11.4, 2.85], [FILM, -9, 9, 3.4, FILM, 6.4, 6.4, 3], [FILM, -9, 9, 3.4, FILM, -9, -7.8, 4],
];

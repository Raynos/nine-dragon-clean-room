// What stands on the way to the freight yard and is firm: the end of the Foundry's street, the gallery over the abyss, the fences round the lane and the square between the low houses, and the iron stair.
// Workshops, houses and ground are the city's own (878defec).
import type { Solid } from '../../core/place';
import { RAIL, railing, slab, slope, type Flat } from '../../zone/city/railing';
import { DEEP, FLOOR, spot } from '../foundry/where';
import type { V3 } from '../../look/parts/shape';
import { BRIDGE, EAST, FLIGHTS, GALLERY, GROUND, HALF, HEAD, LANDINGS, NORTH, PIECE, RISE, SHOPS, SOUTH, TURN, WEST, beyond } from './where';

const flat = ([x, , z]: V3): Flat => [x, z], out = (u: number, v: number): Flat => flat(beyond(u, v, 0));
/** a railing: from, to, its floor at both ends, a place on his side, and how far over it he is held (m) */
export type Rim = readonly [a: Flat, b: Flat, y0: number, y1: number, inside: Flat, holds?: number];
const { from, to, wide, steps, run } = GALLERY, FOOT_U = to + steps * run, ON: Flat = out(6, .9);
/** at the street's end, round the gallery and down its steps */
export const EDGE: readonly Rim[] = [[out(-8.3, 0), out(from, 0), FLOOR, FLOOR, out(0, -4)], [out(from, 0), out(from, wide), FLOOR, FLOOR, ON], [out(from, wide), out(to, wide), FLOOR, FLOOR, ON], [out(to, wide), out(FOOT_U, wide), FLOOR, GROUND, out(to + 1, 0)]];
const W = WEST - HALF - .05, E = EAST + HALF + .05, MID = (WEST + EAST) / 2, CORE: Flat = [MID, 230];
/** m over a railing of the stair that he is held: up to the flight or landing two storeys on, or whoever sprints down a flight and leaps at its end gets over it; and at the top as high as he can leap */
const holds = (i: number): number => (i + 2 < FLIGHTS.length ? RISE * 2 - RAIL - .1 : 8);
/** The stair's own: both outer sides of every flight, the open sides of every landing, and between the two files one railing that he may leap over. A landing's side at the flights is open */
export const STAIR: readonly Rim[] = [
  ...FLIGHTS.flatMap(({ x, from: a, to: b, y0, y1 }, i): Rim[] => [[[x === WEST ? W : E, a], [x === WEST ? W : E, b], y0, y1, CORE, holds(i)], [[MID, a], [MID, b], y0, y1, CORE, 0]]),
  ...LANDINGS.flatMap(({ x0, x1, z0, z1, y }, i): Rim[] => { const north = i % 2 === 0, last = i === LANDINGS.length - 1, end = north ? z0 : z1; return [[[last ? HEAD.x - .4 : x0, end], [x1, end], y, y, CORE, holds(i)], [[x1, z0], [x1, z1], y, y, CORE, holds(i)], ...(last ? [] : [[[x0, z0], [x0, z1], y, y, CORE, holds(i)] as Rim])]; }),
  // where the last flight's neighbour doesn't go on up; and the bridge to the yard
  [[W - .02, SOUTH], [MID - .05, SOUTH], BRIDGE.y, BRIDGE.y, [MID, SOUTH + 1], 8], [[BRIDGE.x1, BRIDGE.z0], [BRIDGE.x1, SOUTH], BRIDGE.y, BRIDGE.y, [BRIDGE.x0 + 1, 231], 8], [[BRIDGE.x0, BRIDGE.z0], [BRIDGE.x1, BRIDGE.z0], BRIDGE.y, BRIDGE.y, [BRIDGE.x0 + 1, 231], 8],
];
/** Fences between the houses: nobody has a way there. From, to, the ground, and a place on his side */
export const FENCE_HIGH = 2.4, FENCES: readonly (readonly [Flat, Flat, number, Flat])[] = [
  [[-145.3, 230.9], [-131.7, 231.2], GROUND, [-140, 234]], [[-131.7, 231.2], [-128.5, 231.3], 65, [-131, 234]], [[-141.7, 241.4], [-134.3, 241.4], GROUND, [-138, 236]], [[-134.3, 241.4], [-134.5, 238.9], GROUND, [-138, 238]],
  [[-155.1, 236.5], [-150.4, 236.3], GROUND, [-153, 233]], [[-168.3, 236.5], [-164, 236.4], GROUND, [-166, 233]], [[-168.5, 219.4], [-164.5, 219.4], GROUND, [-166, 224]], /* (the gate to the porters' stair, ../foundry-stair) */ [[-168.5, 224.9], [-168.5, 223.4], GROUND, [-166, 224]], [[-154.8, 219.4], [-153.5, 222.7], GROUND, [-158, 224]],
];
/** iron columns of the stair, from the ground to under the yard */
export const COLUMNS: readonly Flat[] = [W - .08, E + .08].flatMap((x) => [NORTH - 1.6, NORTH - .02, SOUTH + .02, SOUTH + 1.6].map((z): Flat => [x, z]));
/** what one bumps into on the ground: crates and drums, as middle, half sizes and height */
export const LUMPS: readonly (readonly [x: number, z: number, hx: number, hz: number, high: number])[] = [[-161.6, 221.6, .8, .6, 1.2], [-160.1, 221.4, .55, .55, .9], [-147.6, 235.1, .55, .45, .8], [-156.6, 223, .32, .32, .95], [-155.8, 223.4, .32, .32, .95]];
const turned = ([x, y, z]: V3, hx: number, hy: number, hz: number, degrees: number, tone: Solid['tone']): Solid => { const t = degrees * Math.PI / 360; return { tone, x, y, z, hx, hy, hz, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
const gallery = (): Solid[] => [turned(beyond((from + to) / 2, wide / 2 - .02, FLOOR - .1), (to - from) / 2, .1, wide / 2 + .02, TURN, 'floor'), ...Array.from({ length: steps }, (_, i) => { const y = FLOOR - (FLOOR - GROUND) * (i + 1) / (steps + 1); return turned(beyond(to + run * (i + .5), wide / 2, (y + GROUND - .1) / 2), run / 2, (y - GROUND + .1) / 2, wide / 2, TURN, 'floor'); })];
/** the paving of the street, on the city's floor */
const street = (): Solid[] => Array.from({ length: 10 }, (_, i) => { const s = PIECE.from + (PIECE.to - PIECE.from) * (i + .5) / 10; return turned(spot(s, 0, -.1), 8.4, .1, (PIECE.to - PIECE.from) / 20 + .1, TURN, 'floor'); });
/** walls of tin between two workshops */
export const GAPS = [0, 1, 2, 4, 5, 6].map((i) => { const front = (k: number): Flat => { const { x, z, turn } = SHOPS[k]!, a = turn * Math.PI / 180; return [x + Math.sin(a) * (DEEP / 2 - .5), z + Math.cos(a) * (DEEP / 2 - .5)]; }, a = front(i), b = front(i + 1); return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, turn: SHOPS[i]!.turn, half: .75, high: Math.min(SHOPS[i]!.high, SHOPS[i + 1]!.high) - .3 }; });
export const solids = (): Solid[] => [
  ...street(), ...gallery(), ...[...EDGE, ...STAIR].flatMap(([a, b, y0, y1, inside, holds]) => railing(a, b, y0, y1, inside, holds)),
  ...FENCES.flatMap(([a, b, y, inside]) => { const [wall, edge] = railing(a, b, y, y, inside); return [{ ...wall!, y: y + FENCE_HIGH / 2, hy: FENCE_HIGH / 2 }, { ...edge!, y: y + FENCE_HIGH + 1.8, hy: 1.8 }]; }),
  ...FLIGHTS.map((f) => slope(f, HALF)), ...LANDINGS.map((l) => slab(l)), slab(BRIDGE), ...COLUMNS.map(([x, z]): Solid => ({ tone: 'wall', x, y: (GROUND + BRIDGE.y) / 2, z, hx: .09, hy: (BRIDGE.y - GROUND) / 2, hz: .09 })),
  ...LUMPS.map(([x, z, hx, hz, high]): Solid => ({ tone: 'wall', x, y: GROUND + high / 2, z, hx, hy: high / 2, hz })), ...GAPS.map((g) => turned([g.x, FLOOR + g.high / 2, g.z], g.half, g.high / 2, .1, g.turn, 'wall')),
];

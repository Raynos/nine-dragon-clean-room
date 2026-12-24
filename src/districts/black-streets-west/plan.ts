// The west bank's street: 67 m from wall to wall, a lane before shops in the piers and wooden decks beside it, 7 m in all. In its middle the stairwell stands on the decks: north of it the market,
// south of it the hall where they play, on posts over the river. A bridge comes over from the black streets. Everything here is a list; what only this street has is drawn in decks.ts.
import type { Front, StreetPlan } from '../../look/street/plan';
import type { Trade } from '../../look/doors/fronts';
import type { V3 } from '../../look/parts/shape';
import type { Solid } from '../../core/place';
import { at, lineOf, type End, type Piece, type Quarter, type Side } from '../quarter';
import { also, draws } from './decks';
import { BRIDGE, DECK, FRONT, HALL, LANE, Y, Z0, Z1, lineAt, turnAt, west } from './where';

type XZ = readonly [x: number, z: number];
/** the stairwell between the two rows of decks, as the city built it: the side of it that the lane goes by, and where the decks end before and after it */
const WELL: readonly XZ[] = [[-74.45, 138.6], [-71.15, 131.9], [-71.1, 130.25]], NORTH = 130.2, SOUTH = 139.95;
const front = lineOf(lineAt(FRONT - .25)), lane = lineOf(lineAt(LANE)), well = lineOf(WELL);
/** the decks' edge: north of the stairwell, and south of it, where the hall goes farther out */
const EDGE_N = lineAt(DECK, 11), EDGE_S: readonly XZ[] = [west(14, 6, HALL), west(13, 0, HALL), [-70.75, SOUTH]];
export const edgeN = lineOf(EDGE_N), edgeS = lineOf(EDGE_S);
/** the lane's outer side: to the decks, and past the stairwell to its wall */
const inner: Side = (z) => (z > NORTH && z < 138.6 ? well(z) : lane(z));
const cut = (line: readonly XZ[], z0: number, z1: number): number[] => [z0, ...line.map(([, z]) => z).filter((z) => z > z0 + .05 && z < z1 - .05).sort((a, b) => a - b), z1];
const strip = (a: Side, b: Side, z0: number, z1: number, by: readonly XZ[]): Piece[] => { const c = cut(by, z0, z1); return c.slice(1).map((z, i) => [a, b, c[i]!, z]); };
/** where the houses' line or the lane's bends */ const SEAMS = [...lineAt(LANE), ...lineAt(FRONT - .25)];
/** what is paved, and what lies on beams: the decks and the bridge */
export const PAVED: readonly Piece[] = [...strip(front, lane, Z0, NORTH, SEAMS), ...strip(front, inner, NORTH, 138.6, [...WELL, ...SEAMS]), ...strip(front, lane, 138.6, Z1, SEAMS)];
/** (floors are slices of 1.5 m: these reach under the paving, or there would be slits along the slant) */ const under: Side = (z) => lane(z) - .7;
export const DECKS: readonly Piece[] = [...strip(under, edgeN, Z0, NORTH, [...EDGE_N, ...lineAt(LANE)]), ...strip(under, edgeS, SOUTH, Z1, [...EDGE_S, ...lineAt(LANE)]), [under, (z) => lane(z) + (z - 138.6) / (SOUTH - 138.6) * (edgeS(SOUTH) - lane(SOUTH)), 138.7, SOUTH]];
export const SPAN: Piece = [edgeN, at(BRIDGE.east), BRIDGE.z0, BRIDGE.z1];

const SELLS: Readonly<Record<number, readonly Trade[]>> = { 6: ['hardware', 'electric'], 7: ['fish', 'herbs'], 8: ['tea', 'fish'], 9: ['electric', 'coats'], 10: ['noodles', 'herbs'], 13: ['roast', 'tea'], 14: ['noodles', 'cakes'] };
const FRONTS: readonly Front[] = Array.from({ length: 10 }, (_, i): Front => {
  const n = i + 5, left = west(n + 1, 0, FRONT), right = west(n, 0, FRONT), sells = SELLS[n], door = sells ? 1.1 : 3.4;
  return { id: `far bank ${n}`, left, right, foot: [Y, Y], top: 25.36, deep: 3, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), walked: true, sides: false, ...(n === 11 || n === 12 ? { tidy: true } : {}), doors: [{ id: `far bank door ${n}`, at: door, y: Y + .02, wide: 1.2, high: 2.5, open: false }] };
});
const mid = (n: number, out: number, along = 0): V3 => { const [x, z] = west(n, along, out); return [x, Y, z]; };
const PLAN: StreetPlan = { id: 'black-streets-west', seed: 7213, bare: true, yard: 3, fronts: FRONTS, way: [mid(5, 2.6, 2), mid(7, 2.6), mid(9, 2.6), mid(10, 2.6), mid(11, .9), mid(12, .9), mid(13, 2.4), mid(14, 2.4), mid(14, 2.4, 5)].map((p, i) => ({ at: p, free: i === 4 || i === 5 ? 1.8 : 2.6 })) };
const ENDS: readonly End[] = [
  { left: [front(Z0), Z0], right: [edgeN(Z0), Z0], top: 25.36, sign: 'store' }, { left: [edgeS(Z1), Z1], right: [front(Z1), Z1], top: 25.36, sign: 'pawn' },
];
/** what stands on the decks with its back to the water: arch, metres downstream of it, out. A stall's place is the middle of its back */
const by = (n: number, along: number, out: number, turn = 0): [number, number, number] => { const [x, z] = west(n, along, out); return [x, z, turnAt(n) + turn]; };
const GOODS: Quarter['goods'] = [
  ['stall', ...by(7, 3.4, 5.1), 5], ['stall', ...by(8, .4, 5.1), 19], ['stall', ...by(8, 4.6, 5.1), 33], ['stall', ...by(9, 6.4, 5.1), 41], ['stall', ...by(10, 3.2, 5.1), 54],
  ['crates', ...by(7, 5.6, 5.7), 3], ['crates', ...by(8, 2.6, 5.7), 8], ['crate', ...by(8, 6.5, 5.6), 4], ['basket', ...by(10, .9, 5.6), 6], ['basket', ...by(10, 5.4, 5.6), 11], ['carton', ...by(9, 4.4, 5.6), 7], ['gas', ...by(7, 1.5, 5.8), 2],
  ['crates', ...by(5, 1.2, 5.6), 12], ['crates', ...by(5, 2.1, 5.7), 17], ['crates', ...by(6, 5.6, 5.6), 23], ['carton', ...by(12, 5.4, 4.6), 9], ['crates', ...by(14, 6.1, 7.7), 27],
];
const THINGS: Quarter['things'] = [
  ['hoist', ...by(9, .7, 5.6, 180)], ['sling-stand', ...by(6, 3.4, 5.4)], ['jute-sack', ...by(6, 2, 5.6)], ['jute-sack', ...by(6, 1.4, 5.2, 40)], ['rope-coils', ...by(7, -1, 5.6)], ['platform-scale', ...by(10, 5.1, 4.6)],
  ['tea-counter', ...by(12, 6.7, 4.9)], ['rice-jar', ...by(13, 1.2, 7.9)], ['rice-jar', ...by(13, .5, 7.8, 50)], ['citrus-crate', ...by(8, 6.7, 5.2)],
];
const [bx, bz] = [edgeN((BRIDGE.z0 + BRIDGE.z1) / 2), BRIDGE] as const, rim = (line: readonly XZ[], z0: number, z1: number, x: Side): [number, number, number, number][] => { const c = cut(line, z0, z1); return c.slice(1).map((z, i) => [x(c[i]! + .001), c[i]!, x(z - .001), z]); };
/** the walls at its two ends, from the houses to the rail */
const walls = (): Solid[] => [[front(Z0), edgeN(Z0), Z0 - .1], [front(Z1), edgeS(Z1), Z1 + .1]].map(([a, b, z]): Solid => ({ tone: 'wall', x: (a! + b!) / 2, y: Y + 4, z: z!, hx: (b! - a!) / 2 + .1, hy: 4, hz: .12 }));
export const QUARTER: Quarter = {
  plan: PLAN, y: Y, ground: PAVED, bare: [...DECKS, SPAN], ends: ENDS, goods: GOODS, things: THINGS, benches: [by(9, 5.2, 5.6, 180), by(13, 3.4, 8, 180), by(13, 9.2, 8, 180)], lamps: [], lines: [], more: draws, also: () => [...also(), ...walls()],
  rails: [...rim(EDGE_N, Z0, bz.z0, edgeN), [bx, bz.z0, bz.east, bz.z0], [bz.east, bz.z1, bx, bz.z1], ...rim(EDGE_N, bz.z1, NORTH, edgeN), [edgeN(NORTH), NORTH, -71, NORTH], [-71.8, SOUTH, edgeS(SOUTH), SOUTH], ...rim(EDGE_S, SOUTH, Z1, edgeS)],
};
export { bx as BRIDGE_WEST };

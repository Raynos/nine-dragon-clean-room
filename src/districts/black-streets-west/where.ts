// The west bank of the buried river, in the city's metres: its first street, 6 m over the water, across from the first black street. Every arch of the lid has a frame of its own there (../black-streets
// /gorge.json): `along` runs downstream from the arch, `out` over the river. The city's piers end at out -1 and its slab at out 1; the wooden decks beyond it are ours.
import gorge from '../black-streets/gorge.json';

const RAD = Math.PI / 180, W = gorge.west as unknown as readonly (readonly [x: number, z: number, turn: number])[], FIRST = gorge.first.west;
/** the paving, a hand over the city's slab; the river; the next street over it */
export const Y = 18.03, WATER = 11.75, ABOVE = 26;
/** out: the houses' fronts, the lane's edge, the decks' edge, and the edge of the hall over the river */
export const FRONT = -.8, LANE = 1.05, DECK = 6.4, HALL = 8.6;
/** where it begins and ends (z): walls stand there from the houses to the rail */
export const Z0 = 89.2, Z1 = 156.6;
/** the way over the river from the black streets' deck: a bridge, z from and to, and the x where that deck ends */
export const BRIDGE = { z0: 118.3, z1: 120.7, east: -56.75 } as const;
const frame = (n: number): readonly [number, number, number] => { const f = W[n - FIRST]; if (!f) throw new Error(`no arch ${n} on the west bank`); return f; };
export const west = (n: number, along: number, out: number): [x: number, z: number] => { const [x, z, t] = frame(n), c = Math.cos(t * RAD), s = Math.sin(t * RAD); return [x + along * c - out * s, z - along * s - out * c]; };
/** degrees, 0 looks along +z: from there to the houses; add 90 for downstream, 180 for over the river */
export const turnAt = (n: number): number => frame(n)[2];
/** a line along the bank so far out, from its lower end up: for lineOf (../quarter.ts) */
export const lineAt = (out: number, from = 15, to = 5): [number, number][] => Array.from({ length: from - to + 1 }, (_, i) => west(from - i, 0, out));

// The street that goes on from Station Road to the south: 75 m of a terrace between two drops, with two houses on it (z 58 to 130). Way and house fronts
// are the city's own; it is measured as Station Road is, from its south end, + to the houses' side.
import { measure } from '../station-road/along';
import { Y } from '../station-road/plan';
import type { Front, StreetPlan } from '../../look/street/plan';

const WAY = [[213.68, 126.17], [212.53, 120.61], [210.53, 111.7], [208.24, 102.36], [205.76, 92.77], [203.13, 83.1], [200.2, 73.19], [196.98, 63.08], [195.33, 58.04]] as const;
export const EAVES = Y + 9.4;
export const { on, LONG } = measure(WAY.map(([x, z]) => [x, Y, z]));
/** the paving's edges, and how far the terrace goes behind it (metres across) */
export const EDGE = -3.98, KERB = 3.7, BACK = 16.8;
type XZ = readonly [number, number];
/** three corners of each of the two houses: its side at the street, from the north to the south, and its south side. (From the street nobody sees the north sides.)
 *  These are the city's own two towers there (pieces 22429 and 22431), which run along the road; the fronts stand 40 cm before their walls, for doors and windows lie that deep in them. Until 24 December 2026 their z was mirrored, and the towers' corners stood out of the painted fronts */
const HOUSES: readonly { id: string; at: readonly [XZ, XZ, XZ]; deep: number }[] = [
  { id: 'north', at: [[206.36, 71.21], [211.69, 79.79], [222.14, 73.3]], deep: 11.5 }, { id: 'south', at: [[213.68, 98.32], [218.29, 111.12], [229.86, 106.95]], deep: 11.5 },
];
const front = (id: string, left: XZ, right: XZ, deep: number, ground: 'shops' | 'homes', door?: number): Front => ({ id, left, right, deep, ground, foot: [Y, Y], top: EAVES, corner: true, open: 'through', doors: door === undefined ? [] : [{ id: `${id} door`, at: door, y: Y, wide: 1.2, high: 2.5, open: false }] });
export const FRONTS: readonly Front[] = HOUSES.flatMap(({ id, at: [a, b, c], deep }) => [front(`${id} house`, a, b, deep, 'shops'), { ...front(`${id} house, south`, b, c, 9, 'homes', 5.2), end: true as const }]);
export const PLAN: StreetPlan = { id: 'station-road-south', seed: 24075, bare: true, way: [...WAY].map(([x, z]) => ({ at: [x, Y, z], free: 7.4 })), fronts: FRONTS };
/** what lies between two places measured along the street, at the same distance from its middle: one straight piece for each bend */
const line = (from: number, to: number, across: number): (readonly [number, number, number, number])[] => { const n = Math.max(1, Math.round(Math.abs(to - from) / 9)); return Array.from({ length: n }, (_, i) => { const [p, , q] = on(from + (to - from) * i / n, across).at, [r, , s] = on(from + (to - from) * (i + 1) / n, across).at; return [p, q, r, s] as const; }); };
/** where the paving ends over the drop in the west, and the terrace over the one in the east: there from north to south, as one sees it from the street, and none where a house stands */
export const WEST = line(0, LONG, EDGE), EAST = [...line(LONG, 57.3, BACK), ...line(47.3, 27.9, BACK), ...line(14.8, 0, BACK)];

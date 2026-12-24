// The way up to Engine Row (D23). The narrow stair is the city's own iron one, twelve flights of 3.1 m up the outside of the cliff, 1.15 m wide, with rails that are only drawn; the public stair above it has a storey 5.56 m
// high, with homes. Both and the rock at 400 are the city's (878defec). Ours: the bridge of planks, the railings of the narrow stair's landings, the fence over the rock, the board wall and the unseen edges.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import { edge } from '../../zone/city/edges';
import type { Flights } from '../station-road/stair';
import told from './stair.json';
import { card as tower } from '../last-roof/card';
import { GAP as DOORWAY } from '../last-roof/where';
import { BRIDGE, SHELF } from './where';

const all = told as unknown as Flights;
/** the stairs as they are drawn: the city's pieces */ export const FLIGHTS: Flights = all;
/** An edge with a drop or a flight beside it: from and to (x, z), the floor's height at both ends, and the way to the drop (degrees: 0 is +z, 90 is +x) */
export type Rim = readonly [ax: number, az: number, bx: number, bz: number, y0: number, y1: number, out: number];
type Run = readonly [number, number, number, number, number, number];
/** the narrow stair's flights and landings, lowest first */
export const RUNS = (all.beams as unknown as readonly (readonly number[])[]).filter((q) => q[0]! > -184 && q[7]! > .5).sort((a, b) => a[1]! - b[1]!) as unknown as readonly Run[];
const FLOORS = all.boxes.filter(([x, , , , h, w]) => x! > -184 && h! < .4 && w! > 4).sort((a, b) => a[1]! - b[1]!).map(([x, y, z, , h, w]) => ({ x0: x! - w! / 2, x1: x! + w! / 2, y: y! + h! / 2, z: z! }));
const HALF = .605, DEEP = .75, LAST = FLOORS.length - 1, /** where the last landing reaches the street */ STREET = -182.1;
/** what is free of a landing's side, from x0 to x1, between the flights that begin or end there */
const free = (x0: number, x1: number, gaps: readonly (readonly [number, number])[]): [number, number][] => { let from = x0; const out: [number, number][] = []; for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) { if (a - from > .12) out.push([from, a]); from = Math.max(from, b); } if (x1 - from > .12) out.push([from, x1]); return out; };
const near = (y: number, z: number): [number, number][] => RUNS.flatMap(([ax, ay, az, bx, by, bz]) => ([[ax, ay, az], [bx, by, bz]] as const).filter(([, h, d]) => Math.abs(h - y) < .9 && Math.abs(d - z) < 1.4).map(([x]): [number, number] => [x - HALF, x + HALF]));
export const NARROW: readonly Rim[] = [
  ...RUNS.flatMap(([ax, ay, az, , by, bz]): Rim[] => [-1, 1].map((e): Rim => [ax + e * HALF, az, ax + e * HALF, bz, ay + .1, by + .1, e < 0 ? 270 : 90])),
  ...FLOORS.flatMap(({ x0, x1, y, z }, i): Rim[] => {
    // (even ones lie at the south end: their flights leave to the north)
    const south = i % 2 === 0, inner = south ? z - DEEP : z + DEEP, outer = south ? z + DEEP : z - DEEP, west = i === LAST ? Math.max(x0, STREET) : x0, sides = near(y, z), bridge: [number, number][] = i === 0 ? [[BRIDGE.to[0] - BRIDGE.wide / 2 - .05, BRIDGE.to[0] + BRIDGE.wide / 2 + .05]] : [];
    return [...free(west, x1, sides).map(([a, b]): Rim => [a, inner, b, inner, y, y, south ? 180 : 0]), ...free(west, x1, bridge).map(([a, b]): Rim => [a, outer, b, outer, y, y, south ? 0 : 180]), [x1, inner, x1, outer, y, y, 90], ...(i === LAST ? [] : [[x0, inner, x0, outer, y, y, 270] as Rim])];
  }),
];
const [[AX, AZ], [BX, BZ]] = [BRIDGE.from, BRIDGE.to], LONG = Math.hypot(BX - AX, BZ - AZ), /** one step to the right of whoever goes over it */ SIDE = [-(BZ - AZ) / LONG, (BX - AX) / LONG] as const, TURN = Math.atan2(BX - AX, BZ - AZ);
/** both sides of the bridge */
export const RAILS: readonly Rim[] = [-1, 1].map((e): Rim => { const k = e * (BRIDGE.wide / 2 + .02); return [AX + SIDE[0] * k, AZ + SIDE[1] * k, BX + SIDE[0] * k, BZ + SIDE[1] * k, BRIDGE.y, BRIDGE.y, Math.atan2(SIDE[0] * e, SIDE[1] * e) * 180 / Math.PI]; });
/** The fence over the rock at 400: on its north side from the last house to the public stair's street and round that, on its south side from the end of the street's own rail (../engine-row-last) to the stair's foot; in it a gap for the boards to the tower's door, once that is open (../last-roof) */
const NORTH: readonly (readonly [number, number])[] = [[-196.5, -166.1], [-203.8, -170.6], [-207.9, -176.4], [-207.9, -184.1], [-213.7, -184.1]], SOUTH: readonly (readonly [number, number])[] = [[-188.4, -159], [-196, -157.6]], WEST: readonly (readonly [number, number])[] = [[-203.3, -161.6], [-207.6, -166.4], [-212.8, -172.8], [-213.4, -177.3]];
const fence = (line: readonly (readonly [number, number])[], side: 1 | -1): Rim[] => line.slice(1).map(([bx, bz], i): Rim => { const [ax, az] = line[i]!, dx = bx - ax, dz = bz - az; return [ax, az, bx, bz, SHELF, SHELF, Math.atan2(dz * -side, dx * side) * 180 / Math.PI]; });
export const FENCE: readonly Rim[] = [...fence(NORTH, 1), ...(tower.open ? [...fence([...SOUTH, DOORWAY.from], -1), ...fence([DOORWAY.to, ...WEST], -1)] : fence([...SOUTH, ...WEST], -1))];
/** the board wall across the end of the street that is shut: from the ledge's rail to the corner of its last house, higher than the lens */
export const BOARDS = { x0: -189.75, x1: -181.6, z: -166.05, high: 3.8 } as const;
/** where it has a gap, one person wide, for whoever has finished the mission before the one that begins at that street's doors (states.json) */ export const GAP = { x0: -187.35, x1: -185.67 } as const;

/** the public stair's storey */ const STOREY = 50 / 9;
/** railings at both open ends of its three upper streets, and round the uppermost one's northern end */
export const ENDS: readonly Rim[] = [...[3, 6, 9].map((i): Rim => [-213.4, -176.75, -208.2, -176.6, SHELF + i * STOREY, SHELF + i * STOREY, 0]), ...[3, 6, 9].map((i): Rim => [-213.6, -188.5, -208.95, -188.75, SHELF + i * STOREY, SHELF + i * STOREY, 180]), [-224.1, -187.3, -213.6, -187.05, SHELF + 50, SHELF + 50, 180]];
/** where its own rail is too low for a leap: along the landings over the gorge between the streets, at two streets' northern end, beside the last flight, over which no other one lies, and at the street's end, whose rail is ../engine-row-last's */
const OVER: readonly Solid[] = [edge([-182.2, SHELF + .1, -161.45, 2.6, 6, 90]), edge([-185.3, SHELF + .1, -158.95, 3.2, 6, 0]), edge([-180.7, SHELF + .1, -158, 2.4, 6, 90]), /* (beside the last flight up to the row, over its railing: no storey stands over him there) */ edge([-177.35, SHELF - 4.5, -167.6, 4.6, 16, 90]), /* (and on the ledge outside the row's rail, north of the stair) */ edge([-221.4, SHELF + 50.2, -166, 7, 6, 90]), ...[1, 2, 4, 5, 7, 8].map((i) => edge([-211.42, SHELF + i * STOREY + 1.1, -180.2, 3.7, 3.6, 90])), ...[3, 6].map((i) => edge([-214.3, SHELF + i * STOREY + 1.1, -187.35, 1.4, 4, 180])), ...[0, 1, 2].map((i) => edge([-217.9 + i * 1.75, 448 + i * .9, -177.4, .95, 4, 0])),
  // (over the topmost street no storey stands, and he runs up its walls and leaps from there: along the wall in the south, at the corner in the north, and beside the row's rail)
  edge([-217.4, SHELF + 48.5, -176.85, 4.2, 14, 0]), edge([-218.9, SHELF + 51, -187.3, 5.4, 11, 180]), edge([-213.65, SHELF + 50.2, -187.85, .8, 12, 270]), edge([-211.2, SHELF + 51, -188.7, 2.7, 11, 180]), edge([-224.4, SHELF + 50.2, -193.1, 6, 12, 90]),
  // (and at the northern end of the landings between the streets)
  ...[1, 2, 4, 5, 7, 8].map((i) => edge([-212.5, SHELF + i * STOREY + 1.1, -183.85, 1.2, 3.6, 180]))];

const HIGH = 1.05, HOLDS = 4.4;
/** a rail as it stops him, and over it the unseen edge that holds him on foot, and him alone (src/core/physics.ts, `edge`). A sloping one goes in six pieces */
const rail = ([ax, az, bx, bz, y0, y1, out]: Rim): Solid[] => {
  const many = Math.abs(y1 - y0) < .1 ? 1 : 6, half = Math.hypot(bx - ax, bz - az) / many / 2, a = Math.atan2(-(bz - az), bx - ax) / 2; return Array.from({ length: many }, (_, i): Solid[] => {
    const t = (i + .5) / many, p = y0 + (y1 - y0) * i / many, q = y0 + (y1 - y0) * (i + 1) / many, lo = Math.min(p, q), hi = Math.max(p, q), x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    return [{ tone: 'wall', x, y: (lo + hi + HIGH) / 2 - .05, z, hx: half, hy: (hi - lo + HIGH) / 2 + .05, hz: .04, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }, edge([x, hi + HIGH - .1, z, half + .03, HOLDS, out])];
  }).flat();
};
export const PLANKS: Solid = { tone: 'floor', x: (AX + BX) / 2, y: BRIDGE.y - .09, z: (AZ + BZ) / 2, hx: BRIDGE.wide / 2, hy: .1, hz: LONG / 2 + .1, rot: { x: 0, y: Math.sin(TURN / 2), z: 0, w: Math.cos(TURN / 2) } };
/** `open`: with the gap */
export const solids = (open = false): Solid[] => [PLANKS, ...[...NARROW, ...RAILS, ...FENCE, ...ENDS].flatMap(rail), ...OVER, ...(open ? [[BOARDS.x0, GAP.x0], [GAP.x1, BOARDS.x1]] as const : [[BOARDS.x0, BOARDS.x1]] as const).map(([a, b]): Solid => ({ tone: 'wall', x: (a + b) / 2, y: SHELF + BOARDS.high / 2, z: BOARDS.z, hx: (b - a) / 2, hy: BOARDS.high / 2, hz: .06 }))];
/** the public stair's landings, and the underside over each (x, y, z, top) */
export const LANDINGS: readonly (readonly [number, number, number, number])[] = Array.from({ length: 9 }, (_, i) => SHELF + i * STOREY).flatMap((y, i) => [...(i % 3 ? [[-212.8, y, -180.4, y + STOREY - .7] as const] : []), [-219.4, y + STOREY / 2, -179.6, y + STOREY * 1.5 - .5] as const]);
/** iron lamps under every second landing of the narrow stair */
export const UNDER: readonly V3[] = FLOORS.slice(2).filter((_, i) => i % 2 === 0).map(({ x1, y, z }): V3 => [x1 - 1.1, y - .35, z]);
/** tall lamps on the rock and on the stair's streets: at, height, and the turn of their arm */
export const POSTS: readonly (readonly [number, number, number, number])[] = [[-184.5, SHELF, -158.3, 180], [-197.5, SHELF, -159, 180], [-206.6, SHELF, -174, 270], ...[SHELF + 50 / 3, SHELF + 100 / 3, SHELF + 50].map((y) => [-209, y, -183.6, 270] as const)];

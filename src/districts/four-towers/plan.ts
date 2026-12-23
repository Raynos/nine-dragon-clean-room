// The Four Towers (D19), its first street: measures, in the city's metres, taken from the city's own pieces (54ab8281). If a new city moves the towers or
// their road, only this file changes.
//
//   Tower Road runs from south to north along the gorge at y 330.1: the drop in the west, the towers' steps in the east. The rock under all of it lies at 330.
//   Each tower stands on a raft 0.6 m higher, three steps up. Between the first two is a gap of 3.7 m: the servants' lane, behind a garden wall with a small door.
import type { V3 } from '../../look/parts/shape';

export const Y = 330.1, ROCK = 330, RAFT = 330.6;
/** the ballroom tower: its middle, half its width, where its lobby ends and its glass begins; its ballroom's floor, its ceiling and how far the round floor reaches */
export const A = { x: 149.2, z: -123.8, half: 13, sill: 340, open: [368, 373.2], upper: 12, neck: 400, ball: 412, lid: 421.5, top: 422.9, r: 17.6 } as const;
/** the way out of the ballroom to the red bridge: a hole in the glass on its east side, as Cloud Gardens (D20) asked for it. z from north to south, and how high */
export const OUT = { x: 166.45, z0: -125.67, z1: -121.87, high: 3.2 } as const;
/** all of the ballroom, wall to wall: its guests live in it, and no sky lights them */
export const HALL = { min: { x: A.x - A.r, y: A.ball - 1, z: A.z - A.r }, max: { x: A.x + A.r, y: A.lid, z: A.z + A.r } } as const;
/** the garden tower, north of it: set back twice towards the cliff, with a garden on each step. Each body: middle x, half its depth, half its width, from y to y */
export const B = { x: 149.2, z: -153.5, bodies: [[149.2, 13, 12, 340, 382], [151.8, 10.4, 12, 382, 416], [153.2, 10, 8.5, 421.6, 453]], top: 454.7 } as const;
/** The third and the fourth tower stand on a foot like the first one's, moved there and turned by so many degrees (as Shape.at turns). The third is two thin slabs with a
 *  core between them and three rooms like bridges; the fourth goes up in four steps, each with a cross of gold on every side */
export const C = { x: 149.174, z: -184.519, turn: -1.459, podium: 354, /** each slab: its middle from the tower's, and its top */ slabs: [[-7.9, 440], [7.9, 457]], deep: 5.1, rooms: [372, 396, 421] } as const;
export const D = { x: 150.645, z: -222.188, turn: -8.277, bodies: [[13, 340, 374], [11.7, 374, 405], [10.3, 405, 433], [8.8, 433, 453]] } as const;
/** a point of the first tower's own ground, where it lies at another tower */
export function moved(t: { x: number; z: number; turn: number }, x: number, z: number): { x: number; z: number } { const a = t.turn * Math.PI / 180, dx = x - A.x, dz = z - A.z; return { x: t.x + Math.cos(a) * dx + Math.sin(a) * dz, z: t.z - Math.sin(a) * dx + Math.cos(a) * dz }; }
/** Between the towers, where nobody rich looks: the houses of those who work here. x from the road to the back, z from north to south, the top, and whether it stands at the road */
export const HOUSES = [{ x0: 135.88, x1: 148.9, z0: -176.9, z1: -167.1, top: 359.5, front: true }, { x0: 149, x1: 160.1, z0: -176.8, z1: -167, top: 374, front: false }, { x0: 135.88, x1: 148.8, z0: -209.6, z1: -200, top: 376.8, front: true }, { x0: 149, x1: 160, z0: -209.2, z1: -199.2, top: 385.6, front: false }] as const;
/** the lobby's front stands here, and its back wall behind it */
export const LOBBY = { x: 138.3, back: 140.12 } as const;
/** the middles of the columns before it (z), and how wide each is with its stone */
export const COLUMNS = [-135.4, -127.6, -119.8, -112] as const, COLUMNS_B = [-164.2, -157.1, -150, -142.8] as const, COLUMN = { x: 137.5, half: 1.05 } as const;
/** the steps before a tower: where each begins (x), and its top */
export const STEPS = [[134.5, 330.12], [134.9, 330.3], [135.3, 330.45], [135.7, 330.6]] as const;
export const STAIR = { from: -137.3, to: -110.3 } as const, STAIR_B = { from: -166, to: -141 } as const;

/** the railing over the drop: x at z, from north to south */
export const EDGE: readonly (readonly [x: number, z: number])[] = [[131, -230.6], [130.2, -226], [129.3, -219], [128.15, -212], [128.15, -161.4], [130.55, -161], [130.55, -153.2], [128.15, -152.8], [128.15, -117.6], [128.6, -113.4], [129.45, -107.8], [130.8, -101.6], [132.4, -96]];
/** the railing's x at that z */
export function edge(z: number): number { for (let i = 1; i < EDGE.length; i++) { const [a, b] = EDGE[i - 1]!, [c, d] = EDGE[i]!; if (z <= d) return a + (c - a) * Math.min(1, Math.max(0, (z - b) / (d - b))); } return EDGE.at(-1)![0]; }
/** the same line as if no hedge stood in the way: the dark band runs straight on */
export const kerb = (z: number): number => (z > -161.5 && z < -152.7 ? 128.15 : edge(z));
/** what is dressed of the road so far: z from north to south */
export const ROAD = { from: -230.6, to: -96, east: 134.5 } as const;
/** its other side, where the steps begin: before the fourth tower it turns with the tower, and past the first one it opens to the forecourt */
export const east = (z: number): number => Math.max(ROAD.east, 134.1 + (-210.96 - z) * .146, ROAD.east + (z - COURT.z0) * .32);
/** the forecourt, south of the first tower: empty on purpose. In its middle one pine in a ring of stone; `gap`: the way through its eastern hedge to the lifts everybody uses */
export const COURT = { x1: 154.8, z0: -109.6, z1: -96, pine: [147.2, -102.6], ring: 2.3, gap: [-106.4, -103.6] } as const;

/** Where the stair from Station Road comes up beside the road: a terrace on the last houses' roofs. Its own directions: `a` along it from the stair to the road, `b` across it to
 *  the north. Its middle, how it is turned, the railings on both sides (b), where they begin in the north and at the small house's corner in the south (a, b), where they turn
 *  in (a), half the way through, how far that goes (a), and the slab over the gap before the road. `hole`: the road's railing is open there (z) */
export const TERRACE = { x: 121.63, z: -103.31, turn: 8.28, side: 3.1, from: -.3, south: [2.95, -2.34], end: 6.3, gate: 1.2, over: 8.4, gap: [7.2, 8.6], hole: [-105.85, -103.2] } as const;
/** a place on it: x and z */
export const onTerrace = (a: number, b: number): readonly [x: number, z: number] => { const t = TERRACE.turn * Math.PI / 180; return [TERRACE.x + Math.cos(t) * a - Math.sin(t) * b, TERRACE.z - Math.sin(t) * a - Math.cos(t) * b]; };
/** the servants' lane: from the garden wall to the cliff, and its two side walls */
export const LANE = { x0: 136, x1: 163.2, z0: -140.98, z1: -137.32, high: 3.4 } as const;
/** The house's own lift in the garden tower, in the southern bay of its lobby: its mouth in the glass, its back wall, its middle, half its width. It goes to the long gallery (gallery.ts) */
export const LIFT_B = { x: LOBBY.x, back: 140.02, z: -146.4, half: 1, high: 2.5 } as const;
/** the goods lift at the lane's end: its front, half its width, its height; the car reaches back to the cliff. And the middle of the lane */
export const LIFT = { x: 161.4, half: 1.05, high: 2.5, z: (LANE.z0 + LANE.z1) / 2 } as const;
/** Before the lift three of them play dice on a crate by the north wall, their backs to the lane. Along it stand the laundry's carts, and between those and the south
 *  wall one gets by unseen: carts from x to x, their two sides (z), the middle of that gap, and how near one must come before they notice (m) */
export const DICE = { x: 155.6, z: -140.5, carts: [152, 153.9, 155.8, 157.7], long: 1.3, z0: -138.9, z1: -138.44, gap: -137.88, notices: 1.6 } as const;
/** the kitchen's hatch in the lane's north wall: its middle, half its width */
export const HATCH = { x: 143.4, half: 1.3, from: .98, to: 2.05 } as const;
/** Who sells in the lane what the towers throw away: the middle of the counter, its front and its back (z), half its length, its height, and how far beside it things lean on the wall */
export const SHOP = { x: 147, z0: LANE.z1 - 1.05, z1: LANE.z1 - .65, half: 1, high: .94, mirror: 1.55 } as const;
/** the small door in the garden wall: the middle of its hole (z), how wide and how high; the wall's face */
export const DOOR = { x: 135.75, z: -139.2, wide: 1.06, high: 2.12 } as const;
/** the basin on the railing's side, right across from the house's door: the one still water of the street */
export const BASIN = { x0: 128.62, x1: 130.02, z0: -126.5, z1: -121.1, high: .52 } as const;
/** trees cut square, in boxes of stone: z along the railing */
export const TREES = [-224.2, -207.6, -197.6, -171.4, -164.4, -149.4, -143.2, -136, -130.4, -117.2, -112.2] as const, TREE = { out: .98, half: .56 } as const;
/** where the roof of the bridge below comes up beside the road the railing is a wall with a hedge on it */
export const HEDGED = { x: 130.55, from: -161, to: -153.2 } as const;
/** In it the way in over the high bridge from the White Wards (src/districts/east-bridge, whose steps end at x 129.5): the gap in the hedge (z), and the place both ends share */
export const BRIDGE = { z0: -158.5, z1: -155.7, at: [129.38, -157.03], turn: -82.5 } as const;
/** benches between them: z of the middle */
export const BENCHES = [-214.6, -190.2, -178.4, -133.2, -114.7, -146.3] as const;
/** a place on the road */
export const spot = (x: number, z: number, degrees: number, y = Y): { at: { x: number; y: number; z: number }; facing: number } => ({ at: { x, y: y + .05, z }, facing: degrees * Math.PI / 180 });
export const at = (x: number, z: number, y = Y): V3 => [x, y, z];

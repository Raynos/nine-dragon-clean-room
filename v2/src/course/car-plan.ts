// The train's car, as plain numbers, for everybody who needs it: what is solid of it (cars.ts), what is drawn (render/
// train.ts), and who sits and stands in it. The middle of the floor's top is nought, +z the way it goes, +x its left.
import type { Vec } from '../core/hook';

/** half its width and half its length; the walls are this thick */
export const HALF = { x: 1.5, z: 4.5 } as const, WALL = 0.1;
/** waist, the windows' heads, the ceiling */
export const WAIST = 1.1, HEAD = 2.6, CEILING = 2.75;
/** from the middle of a car to its coupling, and to the middle of the next; the cars of the train, first to last, and which end of each the driver's cab is at */
export const COUPLING = 4.8, PITCH = 2 * COUPLING;
export const CARS: readonly { cab: 1 | -1 | 0 }[] = [{ cab: 1 }, { cab: 0 }, { cab: -1 }];
/** one in the middle of each side (0 at +x, 1 at -x): half its width, its height; its two leaves slide apart along the outside in so long (s) */
export const DOOR = { half: 1, high: 2.1, slide: 0.8 } as const;
/** where two cars meet: a round plate about the coupling, half of a canvas drum on each car, and the way through the end wall */
export const PLATE = 0.75, DRUM = 0.78, PORTAL = { clear: 0.55, wall: 0.7, high: 2.1 } as const;
/** the driver's end of an end car: the partition, the seat; and how far the nose goes on outside */
export const CAB = { from: 3.4, to: 4.5, seat: [0, 3.85], nose: 4.95 } as const;
/** the window posts, along the side */
export const POSTS_AT = [1.05, 2.75, 4.45] as const;
/** a bench along the side: from its inner edge to its back, the seat's height, the back's, and the draught board at its door end with the post on it */
export const BENCH = { in: 1, out: 1.4, from: 1.45, to: 4.2, beforeCab: CAB.from - 0.2, seat: 0.45, back: 0.95, board: [1.3, 1.36], boardOut: 1.45, pitch: 0.55, first: 1.75 } as const;
/** Centres of the two handles on the driver's desk. */
export const LEVERS = { x: .19, y: 1.12, z: 4.18 } as const;
export const POST = { x: 1, z: 1.33, thick: 0.06 } as const;
/** straps hang from a rail over each row of knees: the rail, where along it, and the middle of a hanging ring */
export const STRAPS = { x: 0.62, y: 2, from: 1.3, to: 4.3, beforeCab: 3.3, at: [1.7, 2.4, 3.1, 3.8], ring: 1.66, r: 0.07 } as const;
/** over each way through, and over a cab's window: the next stop */
export const BOARD = { half: 0.7, y: [2.2, 2.5] } as const;

/** what each stop is called on the boards */
export const STOP_ZH: Record<string, string> = { 'Through-Tower Station': '穿樓站', 'Dragon Gate Square': '龍門廣場', 'West Market': '西市', 'Eighteen Steps': '十八梯' };

export interface Bench { side: 1 | -1; end: 1 | -1; z: readonly [number, number] }
/** the four of a car; before a cab they are shorter */
export const benches = (cab: 1 | -1 | 0): Bench[] => ([1, -1] as const).flatMap((side) => ([1, -1] as const).map((end): Bench => ({ side, end, z: [BENCH.from, end === cab ? BENCH.beforeCab : BENCH.to] })));
/** a place on a bench: the middle of the seat's edge, and which way who sits there looks (atan2(dx, dz), in the car) */
export interface Seat { at: Vec; yaw: number; bench: number }
export const seats = (cab: 1 | -1 | 0): Seat[] => benches(cab).flatMap((b, bench) => {
  const n = Math.floor((b.z[1] - 0.2 - BENCH.first) / BENCH.pitch + 1e-6) + 1;
  return Array.from({ length: n }, (_, i): Seat => ({ at: { x: b.side * 1.17, y: BENCH.seat, z: b.end * (BENCH.first + i * BENCH.pitch) }, yaw: (-b.side * Math.PI) / 2, bench }));
});
/** the places under the straps */
export const straps = (cab: 1 | -1 | 0): { x: number; z: number }[] => ([1, -1] as const).flatMap((s) => ([1, -1] as const).flatMap((e) => STRAPS.at.filter((z) => e !== cab || z < STRAPS.beforeCab).map((z) => ({ x: s * STRAPS.x, z: e * z }))));

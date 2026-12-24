// Under the Last Roof: the tower behind the last street, whose roof is the highest of the city, 90 m of it over the rock at 400. Inside it are the engines' machines, nine floors of them. Its outer
// walls stay the city's, 3 m thick; the rooms are cut out of its storeys (Card.carved). Inside one counts `a` from the west wall and `c` from the north wall, in metres; both walls lined.
import type { Box } from '../../zone/city/district';

export const X0 = -213.05, Z0 = -153.45, WIDE = 27.1, DEEP = 18.5;
export const x = (a: number): number => X0 + a, z = (c: number): number => Z0 + c;
/** the nine floors, and the roof */ export const FLOORS = [400.2, 411, 419, 431, 440, 453, 461.5, 472, 480, 490] as const, ROOF = 9, SLAB = .4, /** m from the cut to the lining */ LINED = .25;
/** the two galleries of the fifth floor, on which the hanging boards go from side to side */ export const GALLERY = { y: 446.5, west: 5, east: 22.1 } as const;
/** the way in: through the north wall, over the brink from the Last Stair's rock */ export const DOOR = { a0: 11.55, a1: 14.55, high: 3.4, face: -156.5 } as const;
export const GAP = { from: [-198.6, -159.02], to: [-201.4, -160.56] } as const;

/** a straight stair along the north or the south wall: from floor to floor, from which `a`, and which way it climbs */
export interface Flight { id: string; y0: number; y1: number; side: 'n' | 's'; a: number; way: 1 | -1 }
export const STEP = { up: .18, on: .28, wide: 2.2 } as const;
const [F1, F2, F3, F4, F5, F6, F7, F8, F9, TOP] = FLOORS;
export const FLIGHTS: readonly Flight[] = [
  { id: 'one', y0: F1, y1: F2, side: 's', a: 6, way: 1 }, { id: 'two', y0: F2, y1: F3, side: 'n', a: 1.8, way: 1 }, { id: 'four', y0: F4, y1: F5, side: 's', a: 25.2, way: -1 }, { id: 'ledge', y0: F5, y1: GALLERY.y, side: 'n', a: 15.2, way: -1 },
  { id: 'five', y0: GALLERY.y, y1: F6, side: 's', a: 22.2, way: -1 }, { id: 'six', y0: F6, y1: F7, side: 'n', a: 25.2, way: -1 }, { id: 'eight', y0: F8, y1: F9, side: 's', a: 17, way: -1 }, { id: 'roof', y0: F9, y1: TOP, side: 'n', a: 24, way: -1 },
];
export const stepsOf = (f: Flight): number => Math.round((f.y1 - f.y0) / STEP.up), endOf = (f: Flight): number => f.a + f.way * stepsOf(f) * STEP.on;
/** from c to c, between the lining and its own rail */ export const lane = (f: Flight): readonly [number, number] => (f.side === 'n' ? [LINED, LINED + STEP.wide] : [DEEP - LINED - STEP.wide, DEEP - LINED]);
/** the two boards that carry him up through a floor: the middle of the shaft, and half its width */
export interface Lift { id: string; a: number; c: number; low: number; high: number; /** where one steps off above */ off: 1 | -1 }
export const LIFTS: readonly Lift[] = [{ id: 'three', a: 2.2, c: 9.25, low: F3, high: F4, off: 1 }, { id: 'seven', a: 24.9, c: 9.25, low: F7, high: F8, off: -1 }], BOARD = 1.25, SHAFT = 1.35;

/** an opening in the slab under floor `i` */
export interface Hole { i: number; a0: number; a1: number; c0: number; c1: number }
const HEAD = 4.8;
export const HOLES: readonly Hole[] = [
  ...FLIGHTS.filter((f) => f.id !== 'ledge').map((f): Hole => { const end = endOf(f), [c0, c1] = lane(f); return { i: FLOORS.indexOf(f.y1 as typeof TOP), a0: Math.min(end, end - f.way * HEAD), a1: Math.max(end, end - f.way * HEAD), c0, c1 }; }),
  ...LIFTS.map((l): Hole => ({ i: FLOORS.indexOf(l.high as typeof TOP), a0: l.a - SHAFT, a1: l.a + SHAFT, c0: l.c - SHAFT, c1: l.c + SHAFT })),
];
const box = (a0: number, a1: number, y0: number, y1: number, c0: number, c1: number): Box => ({ min: { x: x(a0), y: y0, z: z(c0) }, max: { x: x(a1), y: y1, z: z(c1) } });
/** what is cut out of the city's blocks: the nine rooms, the openings between them, and the way in */
export const CARVED: readonly Box[] = [...FLOORS.slice(0, ROOF).map((y, i) => box(0, WIDE, y, FLOORS[i + 1]! - SLAB, 0, DEEP)), ...HOLES.map((h) => box(h.a0, h.a1, FLOORS[h.i]! - SLAB, FLOORS[h.i]!, h.c0, h.c1)), box(DOOR.a0, DOOR.a1, F1, F1 + DOOR.high, DOOR.face - Z0, 0)];

/** walls across the second, fourth and sixth floor, each with one doorway; beside the stairs they leave room */
export const ACROSS = [{ i: 1, a: 15.4 }, { i: 3, a: 10.4 }, { i: 5, a: 17.4 }].map((w) => ({ ...w, c0: LINED + STEP.wide + .1, c1: DEEP - LINED - STEP.wide - .1, door: [8.2, 10.6] as const }));
/** what stands about: floor, from a to a, from c to c, how high, and what it is */
export type What = 'pump' | 'tank' | 'crates' | 'bench' | 'stove' | 'pillar';
export const STANDS: readonly (readonly [i: number, a0: number, a1: number, c0: number, c1: number, high: number, what: What])[] = [
  [0, 18.5, 23, 5, 9, 2.4, 'pump'], [0, 3, 6, 4.6, 7.6, 2.2, 'pump'], [0, 6.6, 8, 12.4, 13.8, 1.1, 'crates'],
  [1, 3, 5.4, 6, 8.4, 3.6, 'tank'], [1, 3, 5.4, 11.4, 13.8, 3.6, 'tank'], [1, 20.5, 22.6, 5.2, 7, 1.5, 'crates'], [1, 23.6, 25.4, 4, 5.4, 1.1, 'crates'],
  [2, 18.5, 24, 6, 12.4, 3.2, 'pump'], [3, 6.4, 8.4, 13.4, 14.6, .5, 'bench'], [3, 4.2, 5.6, 3.4, 4.6, 1.1, 'crates'], [3, 16.4, 18, 4, 5.4, 1.1, 'crates'], [3, 23.4, 25.2, 3.4, 5, 1.6, 'crates'],
  [4, 11, 16.4, 7.6, 11, 2, 'pump'], [5, 3, 6.4, 7, 11, 2.6, 'pump'], [5, 21, 22.6, 11.6, 13, 1.2, 'crates'], [6, 3.4, 7.4, 6.4, 12.2, 3.4, 'pump'],
  [7, 5, 6.2, 4, 5.2, .9, 'stove'], [7, 8, 9.6, 3.6, 4.1, .46, 'bench'], [7, 13, 15, 3.4, 5, 1.3, 'crates'], [8, 8.6, 9.7, 8.7, 9.8, FLOORS[ROOF] - SLAB - F9, 'pillar'], [8, 17.4, 18.5, 8.7, 9.8, FLOORS[ROOF] - SLAB - F9, 'pillar'],
];
/** the belts of the third floor: three side by side, all of them against whoever wants to the lift */
export const BELTS = { a0: 5, a1: 12.6, lanes: [5, 9.25, 13.5], half: 2, pace: 3.4 } as const;
/** the hanging boards between the galleries, and the rams of the seventh floor, which go from wall to wall */
export const PLATES = { a: [7.64, 11.58, 15.52, 19.46], c: [4.4, 14.1], half: 1.4, pace: 2.4 } as const, RAMS = { a: [15.4, 19.4], c: [4, 14.6], hx: .9, high: 1.7, hz: 1, pace: 5.5 } as const;

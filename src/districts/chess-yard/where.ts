// Where things lie in the chess yard: the open field north of the painters' yard, the square with the stone tables west of it, and the lane up to the carousel's fence. City metres.
/** One word opens it. Walked by keys and by thumb (tools/walks/chess-yard.mjs, chess-yard-touch.mjs) */ export const STANDS: boolean = true;
/** The arrow may lead over the gap in the fence between the carousel and this yard. Not before the enemies' floors are baked with it: until then they still have the fence there, and it stands still before it (tests/zone/trips.test.ts) */ export const LOOP: boolean = false;
/** the city's own ground */ export const Y = 64;
/** The board in the paving: file 0 and rank 0 (the south-western corner, of whoever has the warm lanterns), and m from point to point. Files run east, ranks north */ export const BOARD = { x: 75.4, z: -2.2, step: 1.65 } as const;
/** m over the paving: the middle of a lantern in the game, and the wires they run on */ export const HANG = 3.55, WIRES = 7;
export const point = (file: number, rank: number): readonly [x: number, z: number] => [BOARD.x + file * BOARD.step, BOARD.z - rank * BOARD.step];
/** the four masts that carry the wires */ export const MASTS = [[74.25, -1.35], [89.75, -1.35], [74.25, -17.75], [89.75, -17.75]] as const;
/** the players' high seats behind their generals: x, z, the way they look, and how high the seat is */ export const SEATS = [[82, -.95, 180], [82, -18.25, 0]] as const, UP = 2.25;
/** three steps to sit on, at the board's north-eastern corner, facing it: their front, from z to z, how high and how deep each is */ export const STEPS = { x: 91.1, z0: -18, z1: -14, high: .45, deep: .85, many: 3 } as const;
/** round tables of stone, where others play for noodles: x, z, turned by */ export const TABLES = [[55.2, -15.4, 20], [58.4, -19, -35], [55.4, -21.4, 80], /* (in the court on the lane) */ [70.4, -31, 15]] as const;
/** the mender's rack, where lanterns that have burnt out hang: from x to x at z */ export const RACK = { x0: 67.6, x1: 71.6, z: -11.9 } as const;
/** the way a horse goes over the board, from its own point: file, rank */ export const RIDE = [[1, 0], [2, 2], [4, 3], [3, 5], [5, 6], [6, 8]] as const;

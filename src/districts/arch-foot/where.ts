// The yard under the great arch: where the arch comes down west of Coffin Row, two blocks of stone carry it, and between them lies a third, three metres lower. On that one
// the company keeps its medicine. All in the city's metres; what the blocks measure is read off the city itself.
export type V2 = readonly [x: number, z: number];

export const YARD = 173, /** both neighbours' tops */ TOP = 176, /** the public stair's landing */ LANDING = 180;
export const RIM = { west: -137.7, east: -116.5, north: -69.2, south: -52.8 } as const, /** the outer rims of the two neighbours */ FAR = { north: -81.2, south: -40.8 } as const;
/** the arch's own shoes on the neighbours: four metres high */
export const SHOE = { west: -126.4, east: -116, south: [-49.7, -43.9], north: [-78.1, -72.3] } as const;
/** down from the public stair's landing, along the shoe, to the back stair: the planks of its landing, then so many steps to the west. (No longer than this: from x -124.5 on, a beam of the next stair hangs 1.9 m over where they would be) */
export const BACK = { landing: { west: -118, east: -116, north: -43.88, south: -41 }, north: -43.88, south: -42.08, steps: 24, run: .268 } as const;
/** and from there down into the yard, along its south wall to the east; at its foot the gate */
export const DOWN = { landing: { west: -137.4, east: -136 }, north: -54.4, south: -52.8, steps: 18, run: .3 } as const, GATE = { x: DOWN.landing.east + DOWN.steps * DOWN.run + .15, north: -54.55, south: -52.85 } as const;
/** the medicine store: a storey of concrete, a room over it, and before that the balcony that looks out over everything */
export const STORE = { west: -121.6, east: -116.55, north: -66.6, south: -57.4, floor: YARD + 3.1, top: YARD + 6.1, door: -60.4 } as const, BALCONY = { west: -123.1, north: -64.6, south: -59.4 } as const;

/** the zero of the guard's round (src/side/games/guard.ts): its x runs to the east, its z to the south */
export const ZERO: V2 = [-130, -61.5];
/** What stands about, in the round's own metres: x, z, half its width, half its depth, how high. The two at the wall are a stair, for whoever knows it.
 *  The big stack stands west of the middle: between the gate and the wall nothing may stand higher than his hip, or it hides him from the lens while he does up the lace */
export const BLOCKS = [[-2.35, .3, 1.7, 1.1, 1.9], [2.6, -7, .75, .7, 1], [4.1, -7, .75, .7, 2], [6, 1.7, .5, .9, 1.15], [2.5, 7.7, 1, .7, 1.25], [-6.85, .6, .55, 1.15, 1.3]] as const;
/** the round, left to right, beginning before the gate */
export const ROUND = [[.2, 5.2], [4.6, 4.6], [4.6, -4.4], [-.4, -4.9], [-4.8, -4.4], [-4.9, 4.2], [.2, 5.2]] as const;
/** the gap in the spikes of the north wall, over the lower crate */ export const SPIKELESS = [-129.7, -125.1] as const;

// The western cliff's piece of the north road: its line and its edges, for the card, the plan and the people. (The card is loaded by every player at the start: nothing heavy here.)
import { OPEN } from '../lunch-line/where';
import { HALF, road } from './road';

export const WAY = [[-135.4, -61.2], [-130.5, -65.6], [-124.3, -70.9], [-118.1, -76.9], [-111.5, -83.3], [-105.3, -90.3], [-101.7, -97.8], [-100.6, -105.7], [-100.4, -113.6], [-102.1, -121.6], [-106.3, -129.5], [-109.8, -137.6], [-110.9, -145.6], [-110.9, -153.6], [-110, -161.7], [-106.7, -169.6], [-102.5, -177.4], [-100.5, -185.3], [-100.5, -193.2], [-100.6, -206]] as const;
export const M = road(WAY);
/** where a line of the road crosses a z in the north (m along) */
const alongAt = (z: number, across: number): number => { let a = 90; while (M.on(a, across).at[2] > z) a += .05; return a; };
/** m along: the counter with the hot soup, and the two stalls */ export const SOUP = 34, STALLS = [66, 112] as const;
/** the crossing with the stairs in the gorge (W17): z, how wide its openings are, and where they lie in either edge */
export const CROSS = { z: -182.5, wide: 4 } as const;
export const GAPS = { gorge: [alongAt(CROSS.z + 2, HALF), alongAt(CROSS.z - 2, HALF)], rock: [alongAt(CROSS.z + 2, -HALF), alongAt(CROSS.z - 2, -HALF)] } as const;
/** the two openings to the lunch line's yard (m along) */
const rockAt = (z: number): number => { let a = 40; while (M.on(a, -HALF).at[2] > z) a += .05; return a; };
export const YARD: readonly (readonly [from: number, to: number])[] = OPEN.map(([a, b]) => [rockAt(a), rockAt(b)] as const);

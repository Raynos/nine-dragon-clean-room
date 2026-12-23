// Where everything is on Lady Sung's street, in the city's metres. It is a terrace 46 m over the quay, 14 by 9 m, and lies aslant: so it is measured along (`l`, to the
// river) and across (`w`, away from the stair) from its middle. At its river end it turns north, along the head of the long stair.
import { BANK, by } from '../riverside/where';

export type V2 = readonly [x: number, z: number];
export const ROAD = 110;
const MID: V2 = [-93.1, -17.6], TURN = 20.5 * Math.PI / 180, C = Math.cos(TURN), S = Math.sin(TURN);
export const on = (l: number, w: number): V2 => [MID[0] + C * l - S * w, MID[1] + S * l + C * w];
/** the turns, in degrees, of what faces the stair's side, the south, the river, and the way he comes from */
export const NORTHWARD = 159.5, SOUTHWARD = -20.5, RIVERWARD = 69.5, BACK = -110.5;
/** the gaming houses' fronts, and hers across from them, which hides the green house on the stair's roof */
export const ROW = 3.2, HERS = -5.75, LONG = 7;
export const HOUSES = [[6.9, 2.4], [2.4, -2.3], [-2.3, -6.9]] as const, HER: readonly [number, number] = [-4.7, 2.5];
/** the red door in the middle of hers, m along */
export const RED = -1.1;
/** the gate across the head of the stair: its middle, its turn, half its opening */
export const GATE = { at: [-86.55, -32.05] as V2, turn: 75.5, open: 1.25, high: 2.4 } as const;
/** out of the gate's own frame: along its wall, and out to where he stands */
export const gate = (x: number, z: number): V2 => { const a = GATE.turn * Math.PI / 180; return [GATE.at[0] + x * Math.cos(a) + z * Math.sin(a), GATE.at[1] - x * Math.sin(a) + z * Math.cos(a)]; };
/** he comes in the west, goes past the houses and turns to the stair before the rail */
export const WAY: readonly V2[] = [on(-6.8, -1.2), on(-2, -1.3), on(3, -1.5), on(5, -3.6), [-86.2, -24.4], [-84.6, -30.6]];
/** the edge over the river */
export const RAIL: readonly [V2, V2] = [on(LONG - 0.08, 3.2), on(LONG - 0.08, -4.6)];
/** The decks at the head of the stair and on two storeys under it end in the north over the yard, 15 to 46 m up, and the city has no rail there: from its eastern rail's end round to the wall by the stair */
export const DECKS = [ROAD, 94.66, 79.33] as const, OPEN_END: readonly V2[] = [[-80.55, -35.65], [-85.2, -36.88], [-86.1, -36.1]];
/** The public stair from the gate down to the quay, flight over flight: the middle of each landing, from the highest down (measured in city 878defec), and the lane from its foot */
export const LANDINGS: readonly (readonly [number, number, number])[] = Array.from({ length: 17 }, (_, i) => (i % 2 ? [-85.9, 107.4 - 2.55 * i, -33.6] : [-91.6, 107.4 - 2.55 * i, -34.8]));
export const QUAY = 64;
/** The lane from its foot: from Riverside's yard to behind the stair, and its western and eastern edge at `z` (the stair's wall and the houses; the bank, 8 m from the river's middle) */
export const LANE = { z0: -45, z1: -30.4 } as const;
export const lies = (z: number): V2 => { let at = z; for (let i = 0; i < 6; i++) at += z - by(at, BANK + 0.12).z; return [z < -40 ? -86.2 : -88.4, by(at, BANK + 0.12).x]; };
/** the lamps on masts: where, and the turn of the arm */
export const MASTS: readonly (readonly [x: number, y: number, z: number, turn: number])[] = [[-79.4, QUAY, -40.6, -70], [-84.6, QUAY, -43.6, 40], [-82.7, ROAD, -26.6, -100]];
/** the tables' middles: along, across, and what is played on them */
export const TABLES: readonly (readonly [l: number, w: number, plays: 'dice' | 'tiles' | 'chess'])[] = [[4.3, 0.9, 'dice'], [0.6, 1.2, 'tiles'], [-4.1, 1.1, 'chess']];

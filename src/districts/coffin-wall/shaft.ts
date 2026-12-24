// The stair in the rock under and over Coffin Row, for his feet: the city's own steps, with a smooth slope through the edges of the treads on every flight. Two flights a turn: up to the south along
// the outer wall, and back to the north along the inner one. And the ceilings of two passages, which stood 40 cm out into the shaft, over a steep flight each: whoever went up close to the outer wall
// hit his head on them at the third step and got no farther. They are taken off the city (`unpainted`, card.ts) and end at the wall now.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import { STONE } from '../quarter';

/** x of the two flights' middles, half as wide, and where the landings end: z of the northern ones and of the southern ones */
const UP = -99.552, BACK = -100.852, HALF = .58, NORTH = -122.22, SOUTH = -117.54, RUN = SOUTH - NORTH, THICK = .1;
/** how many treads the city gave a flight that rises so much */
const treads = (rise: number): number => (rise > 2.9 ? 18 : rise > 2.45 ? 15 : rise > 2.25 ? 14 : rise > 2.1 ? 13 : 12);
/** `dir`: 1 to the south, -1 to the north. It begins one tread before the first step, on the landing */
function flight(x: number, low: number, high: number, dir: 1 | -1): Solid {
  const from = (dir > 0 ? NORTH : SOUTH) - dir * RUN / treads(high - low), to = dir > 0 ? SOUTH : NORTH, flat = Math.abs(to - from), pitch = -dir * Math.atan2(high - low, flat);
  return { tone: 'floor', x, y: (low + high) / 2 - THICK / Math.cos(pitch), z: (from + to) / 2, hx: HALF, hy: THICK, hz: Math.hypot(flat, high - low) / 2, rot: { x: Math.sin(pitch / 2), y: 0, z: 0, w: Math.cos(pitch / 2) } };
}
/** the northern landings from the lowest up, and the southern ones between them */
export const flights = (north: readonly number[], south: readonly number[]): Solid[] => south.flatMap((y, i) => [flight(UP, north[i]!, y, 1), ...(i + 1 < north.length ? [flight(BACK, y, north[i + 1]!, -1)] : [])]);
/** from the row's upper road to the coffin makers' street, and from the stone cutters' to the row's lower road */
export const TO_MAKERS = (): Solid[] => flights([158.54, 164.55, 170.55, 175.18, 179.82, 184.45, 188.72, 193, 199.28, 205.56], [161.54, 167.55, 172.87, 177.5, 182.13, 186.59, 190.86, 196.14, 202.42]);
export const TO_CUTTERS = (): Solid[] => flights([113.46, 118.51, 123.55, 127.78, 132, 136, 140, 145, 150], [115.98, 121.03, 125.66, 129.89, 134, 138, 142.5, 147.5]);

/** the passages' ceilings: x from the shaft's wall to the outer end, and the middle's height */
const LIDS = [[-98.93, -87.01, 161.04], [-98.93, -90.88, 195.5]] as const, LID = { z: -122.8, half: 1.05, thick: .2 } as const;
export const lids = (b: Block): void => { for (const [x0, x1, y] of LIDS) b.walls.box([x0, y - LID.thick, LID.z - LID.half], [x1, y + LID.thick, LID.z + LID.half], STONE, {}); };
export const lidSolids = (): Solid[] => LIDS.map(([x0, x1, y]) => ({ tone: 'wall', x: (x0 + x1) / 2, y, z: LID.z, hx: (x1 - x0) / 2, hy: LID.thick, hz: LID.half }));

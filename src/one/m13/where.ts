// Where mission 13 is in the city (measured against its own pieces and its rock on 23 December): before the front door of the First Station and up the rock beside the fall, in
// the pump pit on top of it, on boards behind the giant screen of Station Road, in two closed places in the free air (Uncle Shing's studio, the valve hall), and right across the
// gorge from the crown's deck to Kang's door frame. Each place in metres of its own (where.ts of mission 3).
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Doorway } from '../m3/where';

const PI = Math.PI, mark = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y: y + 0.05, z }, facing });
/** the head of the steps inside the front door: here it begins */
export const STEPS: Vec = { x: -75, y: 12.95, z: 10.9 };
/** Outside that door: z out over the river, y 0 its sill */
export const FALL = new Doorway({ x: -75, y: 12.9, z: 11.35 });
/** `through`: he is out on the other side of the water */
export const FALL_MARKS: Readonly<Record<string, Mark>> = { start: mark(0, 0, 1.6, 0), through: mark(0, 0, 8, 0) };
/** The rock beside it, which is the city's own: x along it away from the door, z out from it, y 0 the river's bed, y 54 its top */
export const CLIMB = new Doorway({ x: -66, y: 10, z: 15.9 }, -PI / 2);
/** how high the ledge before the door lies over the bed, in the rock's metres, and how high the rock is */
export const FOOT = 2.9, TOP = 54;
export const CLIMB_MARKS: Readonly<Record<string, Mark>> = { foot: mark(8, FOOT, 6.5, PI), lip: mark(18.9, TOP, -1.6, PI) };
/** The pump pit at the head of the shaft, with its own pumps in it: only the rope is ours */
export const YARD = new Doorway({ x: -30, y: 64.1, z: -101 });
export const YARD_MARKS: Readonly<Record<string, Mark>> = { yard: mark(-1, 0, 6.8, PI) };
/** Boards on the scaffold behind the giant screen: z from the lens to the cloth. The light goes out between two of its pillars, x 35.7 and 57 */
export const SHOW_AT = new Doorway({ x: 45, y: 328, z: -77.5 });
/** Uncle Shing's studio, a closed place over the crown's deck, and the valve hall in the air that mission 19 has for it too (src/one/m19/room.ts): only one of the two is ever there */
export const STUDIO_AT = new Doorway({ x: 0, y: 367.2, z: -38 }), VALVE_AT = new Doorway({ x: 45, y: 215, z: -85 });

export interface Landing extends Vec { /** he has come down there within so many metres of it, level */ r: number }
/** His window, and where each go ends, in the city's metres: a ledge of the great arch, the street at Station Road's foot, a bridge full of people, the terrace before Red Door */
export const LANDS: readonly Landing[] = [{ x: 1, y: 357.3, z: -52.2, r: 5 }, { x: 62, y: 288, z: -46, r: 5 }, { x: 127, y: 250, z: -56, r: 7 }, { x: 115.5, y: 211, z: -12, r: 8 }, { x: 165, y: 192, z: 54, r: 15 }];
export const LAST = LANDS.length - 1;
/** where he jumps from each of them: over its edge towards the next */
export const EDGES: readonly Vec[] = [{ x: 1, y: 357.3, z: -50.6 }, { x: 66.6, y: 288, z: -45.6 }, { x: 121.6, y: 250, z: -55.4 }, { x: 121.5, y: 211, z: -8.6 }];
/** half the boards of the first landing: there is nothing of the city's to stand on */
export const BOARDS = { hx: 4, hz: 3.4 } as const;
/** beside Kang's door frame, in its own metres (src/one/m7/set.ts, FRAME) */
export const FRAME_MARKS: Readonly<Record<string, Mark>> = { /* (on the free paving: further in the heap's foot lies, and he was pushed into the rubble) */ door: mark(2.1, 0, 25.6, PI) };

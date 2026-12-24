// D13, the round hall under the main tower: where it lies. The hall, its sixteen pillars and the round hole in its roof are the city's own; the passage to it from the wheels' nave is cut by us.
// City metres; angles in degrees about the hall's middle: 0 looks along +z (south), 90 along +x (east).
import type { Vec } from '../../core/hook';
import type { Room } from '../../page/rock';
import type { Box } from '../../zone/city/district';

export const RAD = Math.PI / 180;
/** One word opens it: its card, and the opening in the wall of the wheels' nave (../first-station/hall.ts). It stays shut until it is walked by keys (tools/walks/round-hall.mjs) */ export const STANDS: boolean = false;
/** the hall's middle, and its paving: a hand over the city's own ground */
export const MID = { x: 2, z: 4 } as const, Y = 4.14;
/** the houses' fronts, the pillars (their middle and half their size, one every 22.5 degrees from 11.25 on), the hole in the roof, the roof */
export const R = { front: 29.4, pillar: 19, half: 1.62, hole: 14, roof: 52 } as const;
export const on = (deg: number, r: number): readonly [x: number, z: number] => [MID.x + Math.sin(deg * RAD) * r, MID.z + Math.cos(deg * RAD) * r];
export const at = (deg: number, r: number, up = 0): Vec => { const [x, z] = on(deg, r); return { x, y: Y + up, z }; };
/** The passage: its angle; half its width; from the hall's wall to the foot of its steps, to their head, to the room behind the nave's wall. Metres from the hall's middle */
export const PASSAGE = { deg: -140.6, half: 3.3, hall: 29.2, foot: 49, head: 56.2, end: 60.5, high: 4.6, steps: 16, top: 7.2 } as const;
/** the room before it, and the opening in the nave's south wall */
export const ROOM = { x0: -43, x1: -31.4, z0: -45, z1: -37.8, high: 4.6 } as const, OPENING = { x0: -41.8, x1: -37.2, z0: -46.2, z1: -45, high: 4 } as const;
/** a place in the passage: metres from the hall's middle, and to its left as one comes in from the hall */
export const along = (t: number, left = 0): readonly [x: number, z: number] => { const a = PASSAGE.deg * RAD; return [MID.x + Math.sin(a) * t + Math.cos(a) * left, MID.z + Math.cos(a) * t - Math.sin(a) * left]; };
const { deg, half, hall, end } = PASSAGE, [cx, cz] = along((hall - 1 + end) / 2);
export const ROOMS: readonly Room[] = [
  { c: [cx, 8.1, cz], half: [half + .4, 4.1, (end - hall + 1) / 2], yaw: deg },
  { c: [(ROOM.x0 + ROOM.x1) / 2, 9.4, (ROOM.z0 + ROOM.z1) / 2], half: [(ROOM.x1 - ROOM.x0) / 2 + .4, 2.8, (ROOM.z1 - ROOM.z0) / 2 + .2], yaw: 0 },
];
/** the two blocks of concrete that stand in the passage's way: whole, for they lie in the rock and nobody sees them */
export const GONE: readonly Box[] = [{ min: { x: -23.8, y: 3.9, z: -29.6 }, max: { x: -9.8, y: 47.6, z: -18.6 } }, { min: { x: -35.3, y: 3.9, z: -39.8 }, max: { x: -18.3, y: 58.1, z: -22.4 } }];
/** three boards of an old tunnel that ends in the corner of the room before the passage */
export const UNPAINTED: readonly Box[] = [{ min: { x: -32.3, y: 7, z: -47.8 }, max: { x: -31.7, y: 9, z: -44.8 } }];
/** the opening in the nave's wall, which is the city's: cut out of that one block */
export const CARVED: Box = { min: { x: OPENING.x0, y: PASSAGE.top, z: OPENING.z0 }, max: { x: OPENING.x1, y: PASSAGE.top + OPENING.high, z: OPENING.z1 } };

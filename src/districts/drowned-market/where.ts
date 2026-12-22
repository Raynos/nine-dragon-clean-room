// D5: where the flooded hall lies in the city. Everything in it is written in the hall's own metres, as mission 4 has them (src/one/m4):
// its floor is 0, he comes in from the stair at +z, the noodle bar stands at -z. In the city the same hall is turned by a quarter.
import type { Vec } from '../../core/hook';

const RAD = Math.PI / 180;
/** the middle of the hall's floor, city metres */
export const AT: Vec = { x: 120, y: 64.2, z: 140 };
/** how far (degrees about the upright) the hall is turned there */
export const TURN = 90;
export const toCity = (x: number, y: number, z: number): Vec => ({ x: AT.x + z, y: AT.y + y, z: AT.z - x });
/** a way to look, hall degrees (0 = +z), as the city's facing (rad) */
export const facing = (deg: number): number => (deg + TURN) * RAD;
/** all that the city has at the foot of the Drum; its plain pieces wholly inside are not drawn. The same box stands in tools/zone/drum.py */
export const FOOT = { min: { x: 72, y: 60, z: 92 }, max: { x: 168, y: 126.1, z: 188 } } as const;
/** the bridge in the east, outside the Drum's wall: the way in on foot (bridge.ts). In tools/zone/drum.py too */
export const EAST = { min: { x: 163.5, y: 98, z: 141 }, max: { x: 185, y: 107.5, z: 150.5 } } as const;
/** The two duckboards that mission 4 does without: where the noodle bar stands, and in the way from the stair. They are taken out of the city */
export const BOARDS = [-14, 14].map((z) => ({ min: { x: AT.x + z - 3.6, y: 63.5, z: AT.z - 3.6 }, max: { x: AT.x + z + 3.6, y: 66, z: AT.z + 3.6 } }));
/** the hall within its walls, up to under ring 1: the plain stalls that were painted here go, ours stand in their place */
export const HALL_AIR = { min: { x: AT.x - 31, y: 62, z: AT.z - 31 }, max: { x: AT.x + 31, y: 98, z: AT.z + 31 } } as const;
/** a point of the hall by angle (degrees from +z towards +x) and distance from the middle */
export const round = (deg: number, r: number): readonly [x: number, z: number] => [Math.sin(deg * RAD) * r, Math.cos(deg * RAD) * r];

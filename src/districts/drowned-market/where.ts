// D5: where the flooded hall lies in the city. Everything in it is written in the hall's own metres, as mission 4 has them (src/one/m4):
// its floor is 0, he comes in from the stair at +z, the noodle bar stands at -z. In the city the same hall is turned by a quarter.
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';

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
/** Posts and thin walls of the city outside the Drum's round wall, solid and never drawn: they stand on level ground and hold nobody from a drop (tests/zone/ghosts.test.ts). Their middles */
export const GHOSTS = ([[75.9, 75.5, 93.7], [76.1, 75.5, 102.9], [80.3, 75.5, 93.6], [80.5, 75.5, 102.8], [75.9, 65.7, 93.8], [76.1, 65.7, 102.9], [94.6, 90.5, 187.6], [107.5, 70, 44.4], [112.2, 70, 44.4], [194.5, 104.5, 189.6], [192.7, 105.6, 173.8], [73.93, 67.35, 93.37]] as const).map(([x, y, z]) => ({ min: { x: x - 0.2, y: y - 0.2, z: z - 0.2 }, max: { x: x + 0.2, y: y + 0.2, z: z + 0.2 } }));
/** from the bridge's end over the wall stair's head to Sparrow Town's stairs, whose shutter stands at z 175.9 */
export const HEAD = { min: { x: 182, y: 101.5, z: 142 }, max: { x: 204, y: 108, z: 176.4 } } as const;
/** the wall stair from the gorge's floor up to the street at the bridge (climb.ts). In tools/zone/drum.py too */
export const CLIMB = { min: { x: 184.6, y: 62, z: 144 }, max: { x: 206, y: 112, z: 190 } } as const;
/** what of the lane is drawn here: all but the stair up to Red Door at its northern end (../stair-below-red-door), as in tools/zone/drum.py */
export const DRAWN = [{ min: { x: 104, y: 61, z: 47.5 }, max: { x: 178, y: 126.1, z: 94 } }, { min: { x: 133.5, y: 61, z: 42 }, max: { x: 178, y: 126.1, z: 94 } }, { min: { x: 139, y: 61, z: 38 }, max: { x: 178, y: 126.1, z: 94 } }, { min: { x: 104, y: 61, z: 38 }, max: { x: 114.5, y: 126.1, z: 94 } }, { min: { x: 166, y: 60.5, z: 150 }, max: { x: 184.6, y: 126.1, z: 194 } }] as const;
/** the way on the gorge's floor to the Drum, and the strip from the Drum to the wall stair (lane.ts). */
export const LANE = [{ min: { x: 104, y: 61, z: 38 }, max: { x: 178, y: 126.1, z: 94 } }, { min: { x: 166, y: 60.5, z: 150 }, max: { x: 184.6, y: 126.1, z: 194 } }] as const;
/** where he may be on that floor, from the foot of the stairs in the north to the bank's gate: its two ends and the strip between them along the Drum's wall */
export const OUTSIDE = [{ min: { x: 104, y: 62.5, z: 42 }, max: { x: 178, y: 72, z: 96 } }, { min: { x: 144, y: 62.5, z: 92 }, max: { x: 178, y: 72, z: 152 } }, { min: { x: 164, y: 62.5, z: 150 }, max: { x: 188.4, y: 72, z: 188.4 } }] as const;
/** The two duckboards that mission 4 does without: where the noodle bar stands, and in the way from the stair. They are taken out of the city */
export const BOARDS = [-14, 14].map((z) => ({ min: { x: AT.x + z - 3.6, y: 63.5, z: AT.z - 3.6 }, max: { x: AT.x + z + 3.6, y: 66, z: AT.z + 3.6 } }));
/** the hall within its walls, up to under ring 1: the plain stalls that were painted here go, ours stand in their place */
export const HALL_AIR = { min: { x: AT.x - 31, y: 62, z: AT.z - 31 }, max: { x: AT.x + 31, y: 98, z: AT.z + 31 } } as const;
/** where the stalls along the hall's wall stand, in degrees: each a little beside the middle of its bay, so that 1.2 m stay free into the recess behind it */
export const stallAt = (k: number): number => k * 11.25 + 5.6 + 2.5;
/** a point of the hall by angle (degrees from +z towards +x) and distance from the middle */
export const round = (deg: number, r: number): readonly [x: number, z: number] => [Math.sin(deg * RAD) * r, Math.cos(deg * RAD) * r];
/** the bridge in the east: */
/** its middle: hall degrees and metres from the hall's middle; half its length and half its width; the floor */
export const BRIDGE = { deg: -5.625, r: 55.3, long: 9.25, wide: 2.5, y: 38.8 } as const;
/** ring 1: its floor, the front of its homes and the inner edge, m */
export const RING = { y: 38.8, front: 30.45, edge: 24.4, bay: 11.25 } as const;
/** the bays that are homes: the middle's angle, and how high the block is. The other four lead out through the wall */
export const HOMES: readonly (readonly [deg: number, high: number])[] = [[-174.4, 7.2], [-163.1, 18.1], [-151.9, 18.1], [-140.6, 18.1], [-129.4, 10.2], [-118.1, 10.2], [-106.9, 7.2], [-84.4, 18.1], [-73.1, 18.1], [-61.9, 18.1], [-50.6, 18.1], [-39.4, 18.1], [-28.1, 7.2], [-16.9, 13.2],
  [28.1, 4.2], [39.4, 4.2], [50.6, 7.2], [61.9, 7.2], [73.1, 7.2], [84.4, 7.2], [95.6, 18.1], [106.9, 18.1], [118.1, 18.1], [129.4, 18.1], [140.6, 18.1], [151.9, 18.1], [163.1, 13.2], [174.4, 13.2]];
/** is the shop of that home open, or its shutter down? (by its number in HOMES) */
export const isOpen = (i: number): boolean => hash2(i + 300, 2) < 0.5 || [-16.9, 28.1].includes(HOMES[i]![0]);
/** the homes that one can go into (indoors.ts), by their number in HOMES: a wall with that door in it, and no shop and no shutter */
export const ENTERED: readonly number[] = [0, 2, 20, 21, 24];

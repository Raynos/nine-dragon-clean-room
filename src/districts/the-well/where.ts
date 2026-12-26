// D7: where The Well lies in the city. Everything in it is written in metres from the middle of the main tower, on the floor of its topmost
// ring street; the axes are the city's. By angle: 0 is +z (the bridge in the south), 90 is +x. The first street runs from 0 round to -100.
import type { Vec } from '../../core/hook';
import type { V3 } from '../../look/parts/shape';

export const RAD = Math.PI / 180;
/** the middle of the tower on that floor, city metres */
export const AT: Vec = { x: 2, y: 211, z: 4 };
export const toCity = (x: number, y: number, z: number): Vec => ({ x: AT.x + x, y: AT.y + y, z: AT.z + z });
export const round = (deg: number, r: number): readonly [x: number, z: number] => [Math.sin(deg * RAD) * r, Math.cos(deg * RAD) * r];
/** a point by angle, metres from the middle, height, and metres aside (to the right of whoever looks in from the wall, so on to larger angles) */
export const on = (deg: number, r: number, y = 0, by = 0): V3 => { const [x, z] = round(deg, r), a = deg * RAD; return [x + Math.cos(a) * by, y, z - Math.sin(a) * by]; };
/** All that the city has at the top of the tower, and its bridge in the south. Its plain pieces wholly inside are not drawn: well.json has them,
 *  clothed. The same boxes stand in tools/zone/well.py */
export const TOP = { min: { x: -50, y: 176.5, z: -48 }, max: { x: 54, y: 223, z: 56 } } as const;
export const SOUTH = { min: { x: 2.4, y: 205, z: 53 }, max: { x: 11.6, y: 218, z: 84 } } as const;
/** the hall at the deck's far end and the stairwell beside it, up to the Night Market's floor at y 226: that one is the market's */
export const THROAT = { min: { x: 0.9, y: 209, z: 82.5 }, max: { x: 22.4, y: 225.95, z: 95.4 } } as const;
/** One house of the ring is half a metre higher than TOP: the city drew it as well, its shut front in the middle of the open barber's. `bay`: which of the ring's it is (middle.ts); `high`: m */
export const TALL = { bay: -14, high: 12.5, min: { x: -21.2, y: 210.9, z: -35.3 }, max: { x: -13, y: 223.6, z: -28.2 } } as const;
/** and its topmost flight, which ends in that floor */
export const CLIMB = { min: { x: 11.8, y: 220.4, z: 89 }, max: { x: 20.2, y: 227.4, z: 92.2 } } as const;
/** Two thin braces under the terrace that cross the street at a man's height; whoever came along got stuck. The city takes a piece out only if it lies
 *  wholly in a box, and it measures a slanting bar as long as it is, but level: so each box is wide and flat. The six legs stay, and carry it */
export const BRACES = [[-11.857, 35.691], [-19.565, 31.028]].map(([x, z]) => ({ min: { x: x! - 4.25, y: 213.42, z: z! - 4.25 }, max: { x: x! + 4.25, y: 213.77, z: z! + 4.25 } }));
/** is it one of them, by the city's own rule (undress.ts)? `bar`: its two ends from the middle of the tower, and how thick it is */
export const braced = ([ax, ay, az, bx, by, bz, high, across]: readonly number[]): boolean => {
  const r = Math.hypot(bx! - ax!, by! - ay!, bz! - az!, across!) / 2, x = (ax! + bx!) / 2 + AT.x, y = (ay! + by!) / 2 + AT.y, z = (az! + bz!) / 2 + AT.z;
  return BRACES.some(({ min, max }) => x - r >= min.x && x + r <= max.x && y - high! / 2 >= min.y && y + high! / 2 <= max.y && z - r >= min.z && z + r <= max.z);
};
/** The ring street: its inner edge, the front of its houses, the wall at its rim. A bay is as wide as one house */
export const RING = { edge: 33.1, front: 38.6, rim: 46.6, bay: 11.25 } as const;
/** the city's own terrace over the street: its middle, half its length, from where to where, its floor */
export const TERRACE = { deg: -31, half: 6.5, in: 29.4, out: 37.8, y: 5.36 } as const;
/** the crooked bridge over the middle, on the street's own floor, from the west (-102) to the east (82) */
export const CROOKED: readonly (readonly [x: number, z: number])[] = [[-32.2, -6.8], [-20, -2], [-2, 16], [18, 17], [32.6, 4.6]];
/** where the first street ends: a wall of boards on each side, from the edge to the rim */
export const ENDS = [12, -107] as const;
/** Mrs Yiu's lift goes up and down here: 8 by 8 m about the middle. Nothing may ever hang or stand in it */
export const LIFT = { half: 4.7 } as const;

// The south side of the Last Roof. The tower, parapet, outside stair and its two landings are
// part of 878defec. The little tin hut stood at (−195.5, 490, −127.8), over the flight.
import type { Vec } from '../../core/hook';

export const ROOF = 490, LOWER = 480;
export const STAIR = { foot: -187.02, top: -212.02, north: -131.422, south: -128.222, steps: 59 };
export const SHOP = { east: -193.84, west: -197.82, north: -130.36, south: -125.75, height: 2.69 };
export const DOOR = { north: -128.15, south: -126.35, head: 2.3 };
export const LOUVRES = { x: SHOP.west + .07, z: -129.2, sill: ROOF + 1.07, pitch: .197, count: 5, half: .65 };
export const LINE = { east: -188.3, west: -214.3, z: -131.14, y: ROOF + 3.63, sag: .36 };
export const at = (x: number, z: number, y = ROOF): Vec => ({ x, y: y + .05, z });
export const stops = {
  join: at(-186.5, -131.93), sunrise: at(-186.5, -127), latch: at(-192.95, -127.2),
  bench: at(-195.05, -128.89), vent: at(-197.01, LOUVRES.z), mat: at(-196.48, -127.3),
  east: at(LINE.east, LINE.z + 1.02), west: at(LINE.west, LINE.z + 1.02),
  tea: at(-203.78, -126.18), sunset: at(-209.84, -126.42),
  top: at(-212.62, -129.82), foot: at(-186.18, -129.82, LOWER),
  clasp: at(-185.17, -126.37, LOWER),
};
/** A trolley sits on the upper strand, even when nobody is on the roof to watch it. */
export function cableHeight(x: number): number {
  const t = (x - LINE.east) / (LINE.west - LINE.east);
  return LINE.y - LINE.sag * 4 * t * (1 - t);
}

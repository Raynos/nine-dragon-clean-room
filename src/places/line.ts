// The monorail through the open city, as the places beside it are built for it: the top of its beam, which is the floor of
// the cars and of every platform. One line, run out and back; its bends are 10 m in radius. Plain numbers.
import type { P3 } from './build';

export const LINE: readonly P3[] = [
  [31, 268, -228], [31, 268, -40], // through the tower and down Train Street, and a quarter turn in the Square
  [-4, 268, -40], [-60, 271, -24], [-97, 272.6, -6], // out over the low west side
  [-141, 274, 3], [-141, 274, 78], // down the east side of West Market, along its platform, over the Arcade's mouth
  [-100, 270.6, 136], [-80, 266.1, 228], [-66, 265, 245], [-24.8, 265, 245], // down over Sun Bay, round in two easy turns, and along the platform at the top of Eighteen Steps
];
export const BEND = 10;
/** the middle of the train at each stop, and the way out of it on to the platform (along x or z); `both`: there is a platform on the other side too */
export const STOPS = {
  'through-tower-station': { at: [31, 268, -171], out: [1, 0], both: true },
  'dragon-gate-square': { at: [13, 268, -40], out: [0, -1] },
  'west-market': { at: [-141, 274, 33], out: [-1, 0] },
  'eighteen-steps': { at: [-40, 265, 245], out: [0, -1] },
} as const satisfies Record<string, { at: P3; out: readonly [number, number]; both?: true }>;
/** from the middle of the line to a platform's edge */
export const EDGE = 1.7;
/** three cars; the doors are in the middle of each, this far apart */
export const DOORS = [-9.6, 0, 9.6] as const;

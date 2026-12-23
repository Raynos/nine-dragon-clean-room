// The spots of his room over the theatre (metres, zero in its north-west corner on the floor; +x east along the window's wall, +z south to the door).
import type { Mark } from '../../pages/one/types';
import type { Board } from '../life/home-kept';

const at = (x: number, z: number, facing: number): Mark => ({ at: { x, y: 0.05, z }, facing }), N = Math.PI, E = Math.PI / 2;
/** the room inside: wide, deep, high */
export const ROOM = { wide: 9, deep: 6, high: 3 } as const;
/** the round table, and the shelf along the eastern wall */
export const TABLE = { x: 4.3, z: 2.9 } as const, SHELF = { x: 8.68, z0: 1.75, z1: 5.85, deep: 0.56 } as const;
/** the shelf's boards: the lowest has room for a chest */
export const BOARDS: readonly Board[] = [{ y: 0.12, room: 0.7 }, { y: 0.88, room: 0.56 }, { y: 1.5, room: 0.56 }, { y: 2.12, room: 0.6 }];
/** in his door's own wall: from here to here */
export const DOOR = { from: 1.2, to: 2.3 } as const, WINDOW = { from: 3, to: 6 } as const;
export const SPOTS: Readonly<Record<string, Mark>> = {
  /** where he comes in: two steps from the door, looking down the room to his shelf (here the lens may stay behind him: with less than 2.2 m of arm it goes round and looks at the door, src/move/fall-cam.ts, ROOM) */ in: at(3.2, 4.4, E * 7 / 6),
  /** before what he has found */ shelf: at(7.75, 3.8, E),
  /** at the window */ window: at(4.5, 0.75, N),
};

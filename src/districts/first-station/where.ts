// D13: where the First Station's hall lies in the city. City metres (the start square's floor is y 250), read from the city's own pieces.
import type { Vec } from '../../core/hook';

/** the hall's floor */
export const FLOOR = 7.2;
/** the supper hall within its walls, and the end of the wheels' nave in front of it, up to the wooden wall */
export const HALL = { x0: -78.8, x1: -56.2, z0: -43.8, z1: 6.8 } as const, FORE = { x0: -70, x1: -36, z0: -58.5, z1: -46.2 } as const, ROOF = 47;
/** the two rows of piers, 3.6 m square, and their places along the hall */
export const ROWS = [-73.4, -61.6] as const, PIERS = [-41, -33, -25, -17, -9.5, -2] as const, HALF = 1.8;
/** all that is drawn here; the city's plain pieces wholly inside it are not */
export const BOX = { min: { x: -80.1, y: 3.9, z: -59.6 }, max: { x: -35.5, y: 53.1, z: 12.1 } } as const;
/** the long tables: two rows down the middle, in lengths with a way across between them */
export const TABLE = { rows: [-69.5, -65.5], high: 0.76, half: 0.42, bench: 0.78, seat: 0.44, lengths: [[-41.5, -35], [-33.2, -26.7], [-24.9, -18.4], [-16.6, -10.1]] } as const;
/** along the west wall: the bunks, nine high; along the east one the old switchboard */
export const BUNKS = { z0: -21, z1: -5, wide: 2, high: 1.02, deep: 0.95, levels: 9 } as const, BOARD = { z0: -29.6, z1: -21 } as const;
/** beds a side story looks into (One Bed, Two Men), as [row from the floor, which from the far end]. `empty`: nobody in it, no curtain, no bag. `open`: no curtain. `kept`: somebody sleeps there, always */
export const BUNKS_FREE: Readonly<Record<'empty' | 'open' | 'kept', readonly (readonly [row: number, i: number])[]>> = { empty: [[1, 1], [1, 3], [1, 5]], open: [[0, 3], [0, 4], [0, 6]], kept: [[2, 3]] };
/** the one cable that goes up out of the hall */
export const CABLE = { x: -77.2, z: -42.1, r: 1.15 } as const;
/** shopfronts: the middle of each and its width, along the west wall and the east one */
export const SHOPS = { west: [[-30, 4.4], [-24.6, 4.4]], east: [[-39.5, 4.6], [-33.8, 4.4], [-16.6, 4.6], [-11, 4.4]] } as const;
/** and the doors one goes in at (indoors.ts): along the west wall, along the east one, and x in the nave's south wall, by the telephone */
export const INTO = { west: [-35.8], east: [-5.6, -1, 3.6], nave: [-53.9] } as const;
/** the telephone hangs on the far wall, straight ahead of whoever comes through the wooden doors */
export const PHONE: Vec = { x: -50.4, y: FLOOR, z: -46.2 };
/** the double doors in the wooden wall. The city has them at x -50.4, where one looks at a bare wall; ours open on the tables */
export const DOORS = { x: -64, half: 1.75 } as const;
/** the city's floor in the gap between two piers of the wheels' nave: it reaches into this hall and flickers through its paving */
export const SLAB = { min: { x: -51.95, y: 6.3, z: -62.8 }, max: { x: -48.65, y: 7.3, z: -54.4 } } as const;
/** the city's own wooden wall: it goes */
export const WOOD = { min: { x: -69.1, y: 3.9, z: -59.6 }, max: { x: -36.9, y: 24.1, z: -58.4 } } as const;
/** the two stores in the east wall, by the far end, that somebody has shut and sits on: which of SHOPS.east, and the floor before them */
export const STORES = { shut: [0, 1], z0: -43.2, z1: -31.4, x0: -59.4, x1: -56.6 } as const;
/** the iron trunk along the switchboard's foot, where the wires go in: its top is a row of rivets */
export const TRUNK = { x0: -56.82, x1: -56.36, top: 0.72, z0: -29.3, z1: -21.3 } as const;
/** The way to the Black Streets, open: through the warm wall, up the stair (stair.ts) and along their quay. The city's own leaf in the doorway is gone, and he may be on the stair (card.ts) */
export const WARM_WALL_OPEN: boolean = true;
export const LEAF = { min: { x: -59.3, y: 7, z: 8 }, max: { x: -56.7, y: 10, z: 8.5 } } as const, STAIR = { min: { x: -61.9, y: 6.9, z: 8 }, max: { x: -54.1, y: 16, z: 42.8 } } as const, CROSSWAY = { min: { x: -66.1, y: 12.3, z: 40.1 }, max: { x: -56.6, y: 16, z: 42.8 } } as const, /** the last of the quay before it, and the beam over its mouth */ QUAY_END = { min: { x: -70.7, y: 9.7, z: 39.9 }, max: { x: -56.4, y: 16.2, z: 44.8 } } as const;
/** its middle; and both its flights: where one begins, its height there, how many steps, 0.3 m long each */
export const STAIR_X = -58, FLIGHTS = [{ z: 14.4, y: FLOOR, n: 16, rise: 2.8 / 16 }, { z: 21.2, y: 10, n: 15, rise: 2.7 / 15 }] as const;
/** the drum the copper thieves wind the wire on, in the nave between two pillars: x, z */
export const REEL = [-42, -52.4] as const;
/** the big things on the floor, which stop him: middle x and z, half as wide, how high, half as deep. Stools, sacks, lockers, and the generator under its cover */
export const STANDING = [[-73.4, -7.4, 0.47, 0.78, 0.24], [-61.6, -7.36, 0.79, 0.74, 0.29], [-69.72, -52.6, 0.26, 2.19, 0.9], [-41.5, -57.4, 1.2, 1.4, 0.81]] as const;

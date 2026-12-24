// The Golden Carp, the gilded restaurant that hangs on four cables over the canyon beside the Hanging Village. Its own metres have their zero in the middle of the dining hall's floor and the
// city's axes: x east over the canyon, z south to the gate. Mission 15 has its supper in a hall of the same measures (src/one/m15/palace.ts).
//
//   +12   the cable deck: four winches, a gilded pavilion, the neon carp          0   gate terrace, dining hall, aisle, the great kitchen: Kwok
//   +7    the gaming floor, two private rooms, the counting room                 -6   cold store, carp cellar, the blades' lodging, the coal hoist
import type { Vec } from '../../core/hook';

/** its zero in the city */ export const O = { x: -150, y: 372, z: -108 } as const;
export const city = (x: number, y: number, z: number): Vec => ({ x: x + O.x, y: y + O.y, z: z + O.z });
/** the outer walls' inside, and the heights of its floors */ export const X = 11, FRONT = 12, BACK = -31, UP = 6.9, ROOF = 11.9, DOWN = -5.6;
/** the galleries round it: their outer edge in the west, the east and the north */ export const WEST = -14, EAST = 13.8, NORTH = -34;
/** the gate's terrace: to the south as far as here, and in the west as far as the gangway */ export const TERRACE = { z1: 19.4, x1: 11.4 } as const;
/** the gangway along the cliff: x to x, from its stair's head to the terrace. The stair's foot is a landing 9.5 m lower, at the east end of the village's topmost gallery: that is as wide as from z0 to z1 there, and its railing has a gap */ export const WALK = { x0: -21.4, x1: -18.6, head: -33.5, n: 45, run: .3, foot: -9.48, gap: { x: -22.5, z0: -48.9, z1: -47 } } as const;
/** the great kitchen: the ranges along its west, the boards, and the hole of the stair down */ export const KITCHEN = { x0: -2.6, x1: 11, z0: -31, z1: -16.4, range: -1.3, boards: [4.6, 5.9], hole: { x0: 8.4, x1: 11, z0: -27.5, z1: -18.9 } } as const;
/** the winches on the deck, each at the foot of its cable: x, z; and where that cable goes into the cliff */ export const CABLES = [{ x: -9.6, z: -28.6, to: [-29.5, 21, -31] }, { x: -9.6, z: 9.6, to: [-29.5, 21, 12] }, { x: 9.6, z: -28.6, to: [-30, 29, -25] }, { x: 9.6, z: 9.6, to: [-30, 29, 6] }] as const;
/** the net under the counting room's window, the way out of whoever is in a hurry: over the gallery's railing and out on booms, as far as a running leap from up there goes (9 m) */ export const NET = { x0: 11.5, x1: 21.5, y: 1.3, z0: -28, z1: -19.8 } as const;
/** the dining hall's tables */ export const TABLES = [[-7.6, 8], [-7.6, 2], [-7.6, -4], [-7.6, -11], [7.8, 8], [7.8, 2], [7.8, -4], [7.8, -11.4], [0, 6]] as const;

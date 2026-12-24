// Where things lie in the sailmakers' yard behind the round tower, east of the washers' bank: the sails of the boats down in the river are sewn here, and hang on masts to dry. City metres.
import type { House, P } from '../lantern-yard/where';
import { STREET } from '../riverside/where';

export const Y = STREET + .03;
const house = (x: number, z: number, hx: number, hz: number, deg: number, top: number): House => ({ x, z, hx, hz, yaw: deg * Math.PI / 180, top });
export const HOUSES = {
  /** the two between it and the washers: their front is that bank's (../wash-steps/plan.ts) */ inn: house(-30.32, -167.93, 3.54, 3.77, 4, 81), laundry: house(-25.72, -184.22, 4.26, 4.65, 4, 79),
  back: house(-22, -194.4, 5.36, 3.06, 0, 73), loft: house(-9.6, -190.5, 4.67, 3.06, 0, 79), north: house(11.2, -194.9, 4.2, 4.15, 4, 82), store: house(10.8, -184.6, 5.21, 4.17, 0, 73), tall: house(24, -186.8, 4.35, 4.94, 0, 79), end: house(37.5, -181.6, 4.04, 3.99, 9, 73), corner: house(34.5, -167.2, 5.08, 4.31, 9, 85),
} as const;
/** the round tower's foot closes the yard in the south: its corners from west to east */
export const FOOT: readonly P[] = [[-22.5, -162.5], [-15.9, -167.5], [-8.2, -170.6], [0, -171.7], [8.2, -170.6], [15.9, -167.5], [22.5, -162.5]];

/** the masts with their sails: where, the turn (degrees; the sail reaches from the mast along its +x), how high the boom is over the paving, how high the sail, how wide at the boom, and its colour */
export interface Sail { x: number; z: number; turn: number; boom: number; high: number; wide: number; dye: 'bark' | 'ochre' | 'rust' | 'raw' }
export const SAILS: readonly Sail[] = [{ x: -16.4, z: -186.2, turn: -66, boom: 2.7, high: 8.4, wide: 5.6, dye: 'bark' }, { x: 5.2, z: -178.6, turn: -84, boom: 2.7, high: 7.6, wide: 5, dye: 'ochre' }, { x: 19.6, z: -180.4, turn: -72, boom: 2.7, high: 7.4, wide: 5, dye: 'rust' }];
/** The one he hoists himself: it lies folded on its boom until the winch is turned. And the winch: he stands at its -z */
export const OWN: Sail = { x: -5.6, z: -183.8, turn: -78, boom: 2.6, high: 9.6, wide: 6.4, dye: 'raw' }, WINCH = { x: -8.8, z: -181.2, turn: 120 } as const, SECS = 7;
/** a sail in work, laid over low trestles: its middle, its halves, and the turn */ export const SEWN = { x: -11.6, z: -174.8, hx: 2.9, hz: 1.35, turn: 8, up: .62 } as const;
/** a new mast on three trestles: from its foot to its top */ export const SPAR = { a: [10.6, -173.2], b: [21.6, -168.9], up: .86, r: .19 } as const;
/** the tubs with the bark in which sails are dyed, so that they last: x, z, radius */ export const TUBS: readonly (readonly [x: number, z: number, r: number])[] = [[-20.4, -170.2, .85], [-18.2, -168.8, .7]];
/** rolls of cloth, one upon the other: x, z, turn, how many lie at the bottom */ export const ROLLS: readonly (readonly [x: number, z: number, turn: number, n: number])[] = [[-6.6, -186.6, 0, 4], [13.4, -179.6, 0, 3], [3.2, -173.4, 82, 3]];
/** the fences where the yard ends */
export const FENCES: readonly (readonly [P, P])[] = [[[-26, -164.1], [-20.6, -164.1]], [[-21.7, -189.2], [-21.7, -191.4]], [[-16.8, -191.4], [-14.2, -190.4]], [[-5, -187.8], [5.7, -188.5]], [[15.9, -183.4], [19.7, -183.4]], [[28.4, -182], [29, -170.7]], [[22.3, -162.8], [30.3, -162.8]]];

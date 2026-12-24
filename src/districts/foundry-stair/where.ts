// Where the last piece of the porters' stair and the lane at its foot lie: what the card needs, which every player loads at the start. (plan.ts brings all the rest with it.) City metres.
import { on } from '../rope-street/where';

export { on, TO } from '../rope-street/where';
/** the stair's two terraces between the roof over the arches (110) and the valley's ground (64) */ export const LEVELS = [94.65, 79.35] as const;
export type Level = 0 | 1;
/** a terrace from the homes to its rim, in the stair's own measures (`a`), and its two ends (`b`) */ export const FROM = 8.55, RIM = 13.5, ENDS = [-6.45, 7.02] as const;
/** the lane's paving */ export const Y = 64.08;
/** the lane: its north end, its east side, the corner of the low house where it widens, its south side, and the gate to the Foundry's yard */
export const NORTH = 180.4, EAST = -182.6, WIDENS = 206, SOUTH = 223.6, GATE = { x: -168.7, z0: 219.5, z1: 223.3 } as const;
/** the lane's west side: along the open side of the stair's foot, and then before the arcades: x, z, from the south */
export const WEST: readonly (readonly [x: number, z: number])[] = [[-191.9, SOUTH], [-190.6, 195], [-190.45, 193.6], [-189.35, NORTH]];
export const westAt = (z: number): number => { for (let i = 0; i + 1 < WEST.length; i++) { const [ax, az] = WEST[i]!, [bx, bz] = WEST[i + 1]!; if (z <= az && z >= bz) return ax + (bx - ax) * (az - z) / (az - bz); } return WEST[z > SOUTH ? 0 : WEST.length - 1]![0]; };
export const FOOT = on(9.6, 5);

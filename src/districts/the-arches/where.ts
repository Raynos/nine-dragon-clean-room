// Where the Arches and the stair to them lie: what the card needs, which every player loads at the start. (plan.ts brings all the rest with it.) City metres.
import { on } from '../rope-street/where';

export { on, TO } from '../rope-street/where';
/** the stair's three terraces between Rope Street (180) and the roof over the arches (110) */ export const LEVELS = [162.5, 145, 127.5] as const;
export type Level = 0 | 1 | 2;
/** a terrace from the homes to its rim, in the stair's own measures (`a`), and its two ends (`b`) */ export const FROM = 5.05, RIM = 9.95, ENDS = [-6.45, 7.02] as const;
/** the paving of the roof */ export const Y = 110.1;
/** its back wall under the braces; the end wall over the freight yard; where the homes by the stair end */ export const BACK = -205.2, END = 222.4, HOMES = [-199.3, 195.5] as const;
/** the outer edge, from the end to the stair's lowest terrace: x, z */
export const EDGE: readonly (readonly [x: number, z: number])[] = [[-188.1, END], [-188.1, 194.4], [-190.4, 193.1], [-189.4, 179.9]];
export const rimAt = (z: number): number => { for (let i = 0; i + 1 < EDGE.length; i++) { const [ax, az] = EDGE[i]!, [bx, bz] = EDGE[i + 1]!; if (z <= az && z >= bz) return ax + (bx - ax) * (az - z) / (az - bz); } return EDGE[z > END ? 0 : EDGE.length - 1]![0]; };
export const COUNTER = [-204.1, 200.6, -90] as const;
/** the head of the flight that goes on down */ export const DOWN = on(4.4, 5.2);

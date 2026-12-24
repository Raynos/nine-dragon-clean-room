// Where Rope Street and the stair to it lie: what its card needs, which every player loads at the start. (plan.ts brings all the rest with it.) City metres.
/** the stair's terraces over the gorge, five by fourteen metres each, from the porters' road down to the street */ export const LEVELS = [250, 232.5, 215, 197.5, 180] as const;
export type Level = 0 | 1 | 2 | 3 | 4;
/** the stair's own measures: `a` east, out over the gorge, `b` south, along it */
const E = [.9965, .083] as const, S = [-.083, .9965] as const, MID = [-203.28, 185.35] as const;
export const on = (a: number, b: number): readonly [x: number, z: number] => [MID[0] + E[0] * a + S[0] * b, MID[1] + E[1] * a + S[1] * b];
/** degrees, as things and people turn */ export const TO = { south: -4.76, east: 85.24, north: 175.24, west: -94.76 } as const;
/** a terrace's two ends and its rim; the lowest is twice as deep */ export const ENDS = [-6.45, 7.02] as const, RIM = 2.45, DEEP = 9.95;

/** the paving of the street */ export const Y = 180.1;
/** the houses' fronts; where they begin and end; the arcade's back wall; the city's edge over the sea */ export const FRONT = -206.9, ROW = [195.3, 221] as const, BACK = -214.6, SEA = 249.2;
/** the passage out of the yard to the narrow stair in the rock */ export const PASS = [225.1, 227.4] as const;
/** the outer edge, from the sea to the stair: x, z */
export const EDGE: readonly (readonly [x: number, z: number])[] = [[-200.5, SEA], [-200.5, 238], [-199.3, 236], [-199.3, 214], [-198.5, 212], [-198.5, 192.9]];
/** its x at a z */ export const rimAt = (z: number): number => { for (let i = 0; i + 1 < EDGE.length; i++) { const [ax, az] = EDGE[i]!, [bx, bz] = EDGE[i + 1]!; if (z <= az && z >= bz) return ax + (bx - ax) * (az - z) / (az - bz); } return EDGE[z > SEA ? 0 : EDGE.length - 1]![0]; };
/** the tea counter, and the way its front looks (degrees) */ export const TEA = [-205.35, 199.6, -90] as const;

// Where the east stair's landings lie: what its card needs, which every player loads at the start. (plan.ts brings the whole stair with it.) City metres.
/** its landings over the gorge, whole streets of five by fourteen metres; the one at 192 is a terrace of twelve */
export const LEVELS = [141, 158, 175, 192, 211.33, 230.67, 250] as const;
export type Level = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/** the stair's own measures: `a` east, into the rock, `b` south, along the gorge; from the fourth landing on it stands seven metres further in */
const E = [.9978, -.0667] as const, S = [.0667, .9978] as const, LOW = [193.7, 177.14] as const, HIGH = [201.01, 176.65] as const;
export const on = (level: Level, a: number, b: number): readonly [x: number, z: number] => { const [x, z] = level > 3 ? HIGH : LOW; return [x + E[0] * a + S[0] * b, z + E[1] * a + S[1] * b]; };
/** degrees, as things and people turn */ export const TO = { south: 3.82, east: 93.82, north: 183.82, west: -86.18 } as const;
/** a landing's two ends and its rim, in these measures */ export const ENDS = [-7.05, 6.6] as const, RIM = -2.45;
/** the gap in the terrace's northern rail, where the street to Red Door begins */ export const GAP = [-1.6, 3.6] as const;

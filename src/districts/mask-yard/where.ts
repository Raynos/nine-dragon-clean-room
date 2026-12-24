// The mask yard's measures, in city metres: what its card, its plan and what is built in it all need. (The card is loaded by every player at the start: nothing heavy here.)
import { lineOf } from '../quarter';

type XZ = readonly [x: number, z: number];
/** a hair over the city's own roof */ export const Y = 192.05;
/** its edge over the gorge, and its other side, from Red Door's stair tower in the south to the ledge under Station Road's stair in the north */
export const RIM: readonly XZ[] = [[130.7, 22.6], [129.9, 16.6], [127.3, 16.45], [118.95, 2.97], [131.98, -5.2], [133.8, -10.5]], INNER: readonly XZ[] = [[131, 22.5], [135.4, 18.55], [135.3, 11.6], [140.3, 8.4], [137.8, 4], [138.3, -10.5]];
export const rim = lineOf(RIM), inner = lineOf(INNER);
/** The roof's own measures: `a` along its rim, to the south, `b` from the rim to the rock; from the middle of the stage */
const A = [.528, .849] as const, B = [.849, -.528] as const, STAGE_AT = [125.7, 8.1] as const;
export const on = (a: number, b: number): XZ => [STAGE_AT[0] + A[0] * a + B[0] * b, STAGE_AT[1] + A[1] * a + B[1] * b];
/** the stage: half its width, half its depth, how high its floor lies; and degrees to its front, and to whoever looks at it */ export const STAGE = { half: 4.9, deep: 2.7, high: 1.05 } as const, FRONT = 121.9, TO = FRONT - 180;
/** broad steps along its whole front, so that whoever took it comes down to him and he gets up to them: how far out */ export const STEPS = { out: 1.5, n: 5 } as const;
/** Red Door's gate in the south, and the gap in the ledge's wall in the north: the middle of each */ export const GATE = { x: 132.87, z: 20.93 } as const, NORTH = { x: 136, z: -10.3, wide: 4.2 } as const;
/** the benches before the stage, in three rows: he who sits looks at it */
export const BENCHES: readonly (readonly [x: number, z: number, turn: number])[] = [5.5, 6.8, 8.1].flatMap((b, i) => (i === 1 ? [-2.6, 0, 2.6] : [-1.5, 1.5]).map((a) => [...on(a, b), TO] as const));
/** the tea counter: x, z, turn */ export const TEA = [136.5, -4.4, -91] as const;

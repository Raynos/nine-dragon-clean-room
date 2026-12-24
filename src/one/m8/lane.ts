// What the burying brings to Temple Street and takes away again: a low beam across the narrow place of the ledge, poles with lanterns and white cloth along the railing, and three
// steps with a floor before the burial door. In the metres of the two frames (where.ts): `LEG` along the ledge, `WALL` before the door.
import type { Vec } from '../../core/hook';
import { dice } from '../../look/stand/street';
import { P, type Shape } from '../../look/hall/paints';
import type { Solid } from '../../core/place';
import { MID, STEPS, TOP, UP } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** along the ledge: where the coffin's front begins, the beam, the line of guards (the beam's roof is behind the lens when the officer shouts, upright too), where a foot goes; and past the
 *  corner, m to the rock: where they have to lift it together, and where it is over */
export const LANE = { from: -5.4, beam: 9.2, guards: 23.9, slip: 24, lift: 6.1, end: 13 } as const;
/** the poles stand at the railing */ const RAIL = MID - 2.2, POLES = [-4.2, 1.4, 7, 13.4, 19.6, 25.8, 31.6] as const;
/** The lanterns in the order he comes to them. They are drawn by whoever plays it, for they go out before the coffin and come on behind it */
export const LAMPS: readonly Vec[] = POLES.map((x) => V(x, UP + 2.78, RAIL + 0.62));
const beam = { y0: UP + 1.72, y1: UP + 2.1, z0: MID - 2.55, z1: MID + 3.55 } as const;

/** drawn, along the ledge */
export function lane(s: Shape): void {
  const r = dice(808), x = LANE.beam, { y0, y1, z0, z1 } = beam;
  // the beam: 1.72 m over the stones, and the lid goes at 1.92. A roof hangs on it, so that one sees why it is there
  s.box([x - 0.2, y0, z0], [x + 0.2, y1, z1], P.wood); s.box([x - 0.55, y1, z0 + 0.05], [x + 0.55, y1 + 0.1, z1 - 0.05], P.tiles); for (const z of [z0 + 0.12, z1 - 0.12]) s.tube([[x, UP, z], [x, UP + 1.8, z]], 0.07, P.wood, 8, true);
  for (const p of POLES) { s.tube([[p, UP - 0.1, RAIL], [p, UP + 3.2, RAIL]], 0.035, P.wood, 7, true); s.tube([[p, UP + 3.05, RAIL], [p, UP + 3.12, RAIL + 0.68]], 0.018, P.wood, 6, true); s.tube([[p, UP + 3.1, RAIL + 0.62], [p, UP + 2.98, RAIL + 0.62]], 0.006, P.iron, 4); }
  // white cloth from pole to pole, on the gorge's side: nobody has washing out today
  for (let i = 1; i < POLES.length; i++) {
    const a = POLES[i - 1]!, b = POLES[i]!, y = UP + 3; s.tube([0, 0.25, 0.5, 0.75, 1].map((k) => [a + (b - a) * k, y - 0.88 * k * (1 - k), RAIL] as [number, number, number]), 0.01, P.iron, 4);
    for (let k = 0.14; k < 0.9; k += 0.12) { const m = a + (b - a) * k, top = y - 0.88 * k * (1 - k); s.box([m - 0.17, top - 0.6 - 0.25 * r(), RAIL - 0.008], [m + 0.17, top, RAIL + 0.008], { scan: 'plain', tint: [0.72, 0.7, 0.65], wet: 0 }); }
  }
}
const solid = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, tone });
export const laneSolids = (): Solid[] => { const x = LANE.beam, { y0, y1, z0, z1 } = beam; return [solid(x - 0.2, x + 0.2, y0, y1, z0, z1), ...[z0 + 0.12, z1 - 0.12].map((z) => solid(x - 0.07, x + 0.07, UP, UP + 1.8, z - 0.07, z + 0.07))]; };

/** the floor before the door, between the two columns at the back: from the first step on, m to each side of the middle */
const BIERS = { to: 34.9, half: 2.02 } as const;
/** and before the wall */
export function steps(s: Shape): void {
  const { half, to } = BIERS; for (let i = 0; i < STEPS.many; i++) { const x = STEPS.from + i * STEPS.run; s.box([x, UP - 0.05, MID - half], [to, UP + STEPS.rise * (i + 1), MID + half], { ...P.stone, tint: [0.62, 0.58, 0.52] }, { bevel: 0.012 }); }
}
export const stepSolids = (): Solid[] => Array.from({ length: STEPS.many }, (_, i) => solid(STEPS.from + i * STEPS.run, BIERS.to, UP - 0.4, UP + STEPS.rise * (i + 1), MID - BIERS.half, MID + BIERS.half, 'floor'));
/** how high the floor lies there, for whoever is put on it (`WALL`) */
export const floorAt = (x: number): number => (x > STEPS.from ? Math.min(TOP, UP + STEPS.rise * Math.ceil((x - STEPS.from) / STEPS.run)) : UP);

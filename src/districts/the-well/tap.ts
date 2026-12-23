// The one tap of The Well, in the first street before the yard: the trough, its pipe, and the cans that stand in line for their owners. Each by itself,
// for whatever happens there. Metres and angles as in where.ts.
import { hash2 } from '../../core/rng';
import { COLD } from '../../look/parts/parts';
import { P, type Shape } from '../../one/m4/paints';
import type { Set4 } from './own';
import { block, shade } from './street';
import { round } from './where';

/** the one tap that two ring streets share: a tiled trough at the wall of the shut house, and the row of cans that stand in for their owners */
export const TAP = { deg: -65.4, r: 38.25 } as const;
function trough(s: Set4): void {
  const { shape } = s, [x, z] = round(TAP.deg, TAP.r); shape.at([x, 0, z], TAP.deg + 180, () => {
    for (const [a, b] of [[[-0.75, 0, -0.3], [0.75, 0.42, -0.2]], [[-0.75, 0, 0.3], [0.75, 0.42, 0.4]], [[-0.75, 0, -0.2], [-0.65, 0.42, 0.3]], [[0.65, 0, -0.2], [0.75, 0.42, 0.3]]] as const) shape.box(a, b, P.counter, { bevel: 0.015 }); shape.box([-0.65, 0, -0.2], [0.65, 0.05, 0.3], P.tile);
    shape.box([-0.8, 0.42, -0.36], [0.8, 1.55, -0.26], P.counter, { bevel: 0.015 }); shape.tube([[-0.07, 1.2, -0.05], [0.07, 1.2, -0.05]], 0.014, P.brass, 6); shape.at([0, 2.5, 0.35], 0, () => shade(s, COLD, 5));
  });
  block(s, TAP.deg, TAP.r - 0.03, 0, 0, [1.6, 1.5, 0.75]);
}
/** the pipe down the wall to the tap, bare iron */
function pipe({ shape }: Set4): void {
  const [x, z] = round(TAP.deg, TAP.r); shape.at([x, 0, z], TAP.deg + 180, () => { shape.tube([[0.5, 5, -0.2], [0.5, 1.1, -0.2], [0, 1.1, -0.2], [0, 1.1, 0.02], [0, 0.98, 0.04]], 0.028, P.iron, 8); });
}
/** Ten cans, on along the wall. Whoever has what happens here (event.ts) draws them: once two streets share a bench there, they are gone */
export function cans(shape: Shape): void {
  for (let k = 0; k < 10; k++) { const r = (n: number): number => hash2(k + 60, n), deg = TAP.deg + 1.9 + k * 0.7, [a, b] = round(deg, 37.95 - r(1) * 0.12); shape.at([a, 0, b], deg + 180 + r(2) * 40 - 20, () => { const tint = ([[0.6, 0.2, 0.12], [0.16, 0.34, 0.4], [0.62, 0.46, 0.14], [0.5, 0.5, 0.48]] as const)[Math.floor(r(3) * 4)]!, w = 0.115; shape.box([-w, 0, -w], [w, 0.36, w], { scan: 'metal-sheet', tint: [tint[0] * 1.8, tint[1] * 1.8, tint[2] * 1.8], grime: 0.9, wet: 0.4 }, { bevel: 0.015 }); shape.tube([[-w * 0.7, 0.36, 0], [-w * 0.7, 0.43, 0], [w * 0.7, 0.43, 0], [w * 0.7, 0.36, 0]], 0.012, P.wood, 5); }); }
}
/** (as long as event.ts is shut they stand here for everybody; on the day it opens `cans` goes from this line, or they would stand there twice and never go) */
export function tap(s: Set4): void { trough(s); pipe(s); cans(s.shape); }

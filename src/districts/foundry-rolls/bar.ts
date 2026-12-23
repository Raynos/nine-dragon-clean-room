// One red-hot bar goes through the rolls and back, all night: its clock in plain numbers. What is drawn, its lamps, its sound and whoever stands in its way all
// read this.
import { TABLE } from './where';

/** s from one end to the other, s it waits there; half its length (m), and how far its middle goes */
export const PASS = { runs: 3.4, waits: 2.1 } as const, BAR = { half: 2.5, thick: .075 } as const, FAR = TABLE.half - BAR.half - .5;
let t = 0;
export const passes = (dt: number): void => { t += Math.min(dt, .1); };
export const now = (): number => t;
/** where its middle is, along the table; `at` in s */
export function middle(at = t): number {
  const one = PASS.runs + PASS.waits, k = at % (one * 2), back = k >= one, u = Math.min(1, (back ? k - one : k) / PASS.runs), e = u * u * (3 - 2 * u);
  return FAR * (back ? 1 - 2 * e : 2 * e - 1);
}
/** does it run, and not wait? */
export const runs = (at = t): boolean => at % (PASS.runs + PASS.waits) < PASS.runs;
/** which way it runs, or ran last: 1 south, -1 north */
export const heads = (at = t): 1 | -1 => at % ((PASS.runs + PASS.waits) * 2) < PASS.runs + PASS.waits ? 1 : -1;
/** is it between the rolls just now? There the scale flies off it */
export const pressed = (at = t): boolean => runs(at) && Math.abs(middle(at)) < BAR.half;
/** 0 to 1: how much of its light falls at `z` */
export const light = (z: number, at = t): number => { const d = Math.max(0, Math.abs(z - middle(at)) - BAR.half * .6); return Math.exp(-d * d / 9); };
/** is he, `x` and `z` from the table's middle and `up` over the paving, where the bar burns him? */
export const burns = (x: number, z: number, up: number, at = t): boolean => Math.abs(x) < TABLE.wide && up > TABLE.high - .25 && up < TABLE.high + .3 && Math.abs(z - middle(at)) < BAR.half + .2;

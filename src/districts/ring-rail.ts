// The rail over the tower's hollow, where the steps to the next bay lift his feet and the rail has to climb with them. It ran on level there: from the top step
// it reached to his knees, and whoever walked aslant into it was over it without a leap. For ring-foot, ring-below, ring-above and the White Wards; a bay's own metres (white-wards/where.ts).
import type { V3 } from '../look/parts/shape';

/** It climbs before the first step (that one begins at -.82 beside the rail, the top one, .8 high, at .34): whoever dashes down the steps keeps their height for a metre and a half */
const EARLY = [-2.2, -.9] as const, TOP = .8;
/** `late`: a stair comes up close beside the rail there, and would run into it */
const LATE = [-1, -.4] as const, climb = (late: boolean): readonly [from: number, to: number] => (late ? LATE : EARLY);
/** how much higher the rail stands at `x` than on the bay's own floor */
export const risen = (x: number, late = false): number => { const [a, b] = climb(late); return TOP * Math.min(1, Math.max(0, (x - a) / (b - a))); };
/** the level pieces its body is made of between two places: from x to x, and how much higher than on the level */
export function rises(x0: number, x1: number, late = false): (readonly [x0: number, x1: number, up: number])[] {
  const [a, b] = climb(late), cuts = [x0, ...[0, 1, 2, 3, 4].map((i) => a + (b - a) * i / 4).filter((x) => x > x0 + .02 && x < x1 - .02), x1];
  return cuts.slice(1).map((x, i) => [cuts[i]!, x, risen(x, late)] as const);
}
/** its handrail from x to x, `high` over the floor: level, then up beside the steps, then level again */
export const line = (x0: number, x1: number, high: number, z: number, late = false): V3[] => [x0, ...climb(late).filter((x) => x > x0 + .02 && x < x1 - .02), x1].map((x) => [x, high + risen(x, late), z]);
/** its posts: about so far apart, and one where it begins to climb and where it ends */
export function posts(x0: number, x1: number, apart: number, late = false): number[] {
  const l = line(x0, x1, 0, 0, late); return [...l.slice(1).flatMap(([b], i) => { const a = l[i]![0], n = Math.max(1, Math.round((b - a) / apart)); return Array.from({ length: n }, (_, k) => a + (b - a) * k / n); }), x1];
}

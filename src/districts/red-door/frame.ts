// The terrace's own frame (src/look/street/where.ts), as the district's card and its state after a mission write their places in it.
import { ALONG, inLane, spot } from '../../look/street/where';
import type { Box } from '../../zone/city/district';

const { u, out } = ALONG;
export const OUT = Math.atan2(out[0], out[1]), IN = OUT + Math.PI, SOUTH = Math.atan2(u[0], u[1]), NORTH = SOUTH + Math.PI;
export const at = (s: number, q: number, facing: number) => { const [x, y, z] = spot(s, q, 0.05); return { at: { x, y, z }, facing }; };
export const lane = (s: number, q: number, facing: number) => { const [x, y, z] = inLane(s, q, 0.05); return { at: { x, y, z }, facing }; };
/** where he may be: along the terrace, the bridge and the steps, and in the lane, up to 6 m over the ground. In short boxes, because neither runs north */
export const strip = (of: typeof spot, from: number, to: number, near: number, far: number, step = 4, top = 198.2): Box[] => Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => {
  const a = from + i * step, b = Math.min(to, a + step), c = [of(a, near), of(a, far), of(b, near), of(b, far)], x = c.map((p) => p[0]), z = c.map((p) => p[2]);
  return { min: { x: Math.min(...x), y: 191.2, z: Math.min(...z) }, max: { x: Math.max(...x), y: top, z: Math.max(...z) } };
});
/** m over the paving: the canopy over the theatre's door, as it is drawn and as one stands on it (doorway.ts; the plain city's own, put out of the way there, lay at 5.07) */ export const CANOPY = 4.6;

// The plates of Coffin Row's two plank roads as the city has them, south end last, and the boards over the joints between them. A plate ends 12 to 30 cm before the next one:
// whoever walks gently stops at such a gap, and it is open air. So a board lies over each, and where the upper road changes its height by 45 cm there are two broad steps.
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';

/** the middle of a plate (x, z), its top, its length, and its turn (degrees): its long side is its own x */
export type Plate = readonly [x: number, z: number, top: number, long: number, turn: number];
export const DEEP = 4.6;
export const LOW: readonly Plate[] = [[-84.92, -121.36, 150, 5.82, -90.2], [-85.01, -115.41, 150, 5.82, -90.4], [-85.18, -109.46, 150, 5.82, -90.7], [-85.44, -103.52, 150, 5.81, -91], [-85.79, -97.58, 150, 5.81, -91.3], [-86.25, -91.65, 150, 5.78, -91.7],
  [-86.95, -85.79, 150, 5.68, -92.8], [-88.16, -80.01, 150, 5.66, -94.2], [-89.93, -74.32, 150, 5.62, -95.7], [-92.25, -68.77, 150, 5.57, -97.2], [-95.13, -63.4, 150, 5.53, -98.7], [-98.52, -58.09, 150, 5.76, -99.6], [-101.89, -52.67, 150, 5.77, -99.8]];
export const HIGH: readonly Plate[] = [[-85.43, -121.36, 158.54, 5.82, -90.2], [-85.52, -115.41, 158.54, 5.82, -90.4], [-85.72, -109.47, 158.99, 5.82, -90.7], [-85.95, -103.53, 158.54, 5.81, -91], [-86.31, -97.59, 158.54, 5.8, -91.3], [-86.77, -91.67, 158.54, 5.77, -91.7],
  [-87.47, -85.81, 158.54, 5.67, -92.8], [-88.67, -80.04, 158.54, 5.65, -94.2], [-90.42, -74.37, 158.09, 5.6, -95.7], [-92.73, -68.83, 158.09, 5.56, -97.2], [-95.61, -63.47, 158.09, 5.51, -98.7], [-99, -58.17, 158.09, 5.75, -99.6], [-102.36, -52.75, 158.09, 5.77, -99.8]];

/** a board or a step: the middle of its top, its length along the road, its thickness and its turn (degrees) */
export interface Board { at: V3; long: number; thick: number; turn: number }
const RAD = Math.PI / 180;
/** a place on a plate: `s` metres along it from its middle (to the south: +z of the city), `out` metres towards the gorge */
export const onPlate = ([x, z, top, , turn]: Plate, s: number, out = 0, up = 0): V3 => { const a = turn * RAD, c = Math.cos(a), n = Math.sin(a); return [x + s * c - out * n, top + up, z - s * n - out * c]; };
export function boards(): Board[] {
  return [LOW, HIGH].flatMap((road) => road.slice(1).flatMap((b, i) => {
    const a = road[i]!, p = onPlate(a, a[3] / 2), q = onPlate(b, -b[3] / 2), turn = (a[4] + b[4]) / 2, gap = Math.hypot(q[0] - p[0], q[2] - p[2]), at = (y: number, k: number): V3 => [p[0] + (q[0] - p[0]) * k, y, p[2] + (q[2] - p[2]) * k], low = Math.min(a[2], b[2]);
    // (the same height as the plates for the feet; the look lays its planks a finger higher)
    const lid: Board = { at: at(low, .5), long: gap + .3, thick: .1, turn }; if (a[2] === b[2]) return [lid];
    const side = a[2] < b[2] ? -1 : 1, k = side < 0 ? 0 : 1, step = (n: number): Board => { const m = at(low + .15 * n, k), run = .34 * (3 - n), half = run / 2; return { at: [m[0] + side * half * (q[0] - p[0]) / gap, m[1], m[2] + side * half * (q[2] - p[2]) / gap], long: run, thick: .15 * n, turn }; };
    return [step(1), step(2), { at: at(low + .45, .5), long: gap + .3, thick: .5, turn }];
  }));
}
export const boardSolids = (): Solid[] => boards().map(({ at: [x, y, z], long, thick, turn }) => ({ x, y: y - thick / 2, z, hx: long / 2, hy: thick / 2, hz: DEEP / 2, tone: 'floor', floor: 'wood', rot: { x: 0, y: Math.sin(turn * RAD / 2), z: 0, w: Math.cos(turn * RAD / 2) } }));

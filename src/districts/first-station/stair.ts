// The stair behind the warm wall, up to the quay of the Black Streets. Its steps and the rock round it are the city's own and solid already; here they get their surfaces, a rail and
// light.
import { hash2 } from '../../core/rng';
import { WARM } from '../../look/parts/parts';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { FLOOR as F } from './where';

const WALL: Paint = { scan: 'concrete-cast', tint: [0.6, 0.5, 0.39], wet: 0.35, grime: 1 }, ROCK: Paint = { scan: 'concrete-dark', tint: [0.5, 0.45, 0.38], wet: 0.4, grime: 0.9 }, TREAD: Paint = { ...P.paving, tint: [0.8, 0.72, 0.6], wet: 0.3 }, PIPE: Paint = { scan: 'plain', tint: [0.09, 0.05, 0.03], wet: 0.2 };
/** the middle of the stair, half its width, and half the width of the rock's tube round it */
const X = -58, HALF = 1.2, TUBE = 1.46;
/** both flights: where one begins, its height there, how many steps, 0.3 m long each; and the landing and the long way at the top */
const FLIGHTS = [{ z: 14.4, y: F, n: 16, rise: 2.8 / 16 }, { z: 21.2, y: 10, n: 15, rise: 2.7 / 15 }] as const, TOP = 12.7, END = 40.2;
/** the floor's height along the way */
export const floorAt = (z: number): number => { for (const { z: a, y, n, rise } of [...FLIGHTS].reverse()) if (z >= a) return y + rise * Math.min(n, Math.floor((z - a) / 0.3) + 1); return F; };
export function stair(s: Set4): void {
  const seen = { ghost: true } as const, box = (a: V3, b: V3, paint: Paint): void => s.box(a[0], b[0], a[1], b[1], a[2], b[2], paint, seen);
  // the room at its foot
  box([-61.5, F - 0.1, 8], [-54.5, F + 0.012, 13.4], TREAD); box([X - HALF, F - 0.1, 13.4], [X + HALF, F + 0.012, 14.4], TREAD); box([-61.8, F, 8], [-61.62, F + 3.3, 13.5], WALL); box([-54.38, F, 8], [-54.2, F + 3.3, 13.5], WALL); box([-61.8, F + 3.3, 8], [-54.2, F + 3.5, 13.5], ROCK);
  for (const [a, b] of [[-61.8, X - TUBE], [X + TUBE, -54.2]] as const) box([a, F, 13.36], [b, F + 3.3, 13.5], WALL);
  // (the back of the hall's wall, round the doorway: as thick as the city's rock stands out there, or that and two of its lamps looked through)
  for (const [a, b, y] of [[-61.8, -59.2, F], [-56.8, -54.2, F], [-59.2, -56.8, F + 2.6]] as const) box([a, y, 8.01], [b, F + 3.3, 8.75], WALL);
  // both flights and the landing, a finger over the city's own
  for (const { z, y, n, rise } of FLIGHTS) for (let i = 0; i < n; i++) { const top = y + rise * (i + 1); box([X - HALF, top - rise - 0.02, z + 0.3 * i], [X + HALF, top + 0.008, z + 0.3 * (i + 1) + 0.03], { ...TREAD, tint: hash2(i, 5) > 0.7 ? [0.66, 0.6, 0.5] : TREAD.tint! }); }
  box([X - HALF, 9.9, 19.2], [X + HALF, 10.009, 21.2], TREAD); box([X - HALF, TOP - 0.1, 25.7], [X + HALF, TOP + 0.009, END], TREAD);
  // the tube in lengths of 1.2 m: both walls, and the ceiling going up with the steps
  for (let z = 13.4; z < END - 0.1; z += 1.2) {
    const b = Math.min(END, z + 1.2), low = Math.min(floorAt(z), floorAt(b)) - 0.2, high = Math.max(floorAt(z), floorAt(b)) + 2.75;
    for (const e of [-1, 1]) { const [p, q] = e < 0 ? [X - TUBE - 0.02, X - HALF] : [X + HALF, X + TUBE + 0.02]; box([p, low, z], [q, high, b], WALL); }
    box([X - TUBE, high, z], [X + TUBE, high + 0.25, b], ROCK);
  }
  // the crossway at its head, from the quay's end into the rock
  box([-66, TOP - 0.1, 40.2], [-56.8, TOP + 0.009, 42.6], TREAD); box([-66, TOP - 0.2, 42.56], [-56.8, TOP + 2.75, 42.7], WALL); box([-66, TOP - 0.2, 40.1], [X - TUBE, TOP + 2.75, 40.24], WALL); box([X + TUBE - 0.02, TOP - 0.2, 40.1], [X + TUBE + 0.12, TOP + 2.75, 42.7], WALL); box([-66, TOP + 2.75, 40.1], [X + TUBE, TOP + 3, 42.7], ROCK);
  // (and beside its mouth a wall before the bare rock, at the quay's end)
  box([-70.5, TOP - 1.2, 40.06], [-65.98, TOP + 0.009, 43.6], TREAD); box([-71, TOP - 0.9, 39.8], [-65.98, TOP + 9, 40.1], WALL); box([-66.1, TOP + 2.75, 40.3], [-65.9, TOP + 9, 43.6], WALL); box([-66.1, TOP - 0.2, 42.56], [-65.9, TOP + 9, 43.9], WALL);
  // (a pipe takes the hall's warmth up to the street; the rail is what his hand finds)
  const along = [8.4, 13.4, 14.4, 19.2, 21.2, 25.7, END], line = (x: number, up: number, r: number, paint: Paint): void => { s.shape.tube(along.map((z): V3 => [x, floorAt(z - 0.01) + up, z]), r, paint, 8); };
  line(X + HALF - 0.07, 2.52, 0.055, PIPE); line(X - HALF + 0.1, 0.95, 0.025, P.iron);
  for (const z of [10.8, 17.2, 22.6, 28.6, 34, 39]) s.lamp([X - 0.7, floorAt(z) + 2.35, z], WARM, 10, 7);
}

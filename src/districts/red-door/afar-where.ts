// The theatre's two walls that look over the gorge, for the form one sees from across it (afar.ts). Only places: no drawing.
import { spot } from '../../look/street/where';
import type { Box } from '../../zone/city/district';

export const FOOT = 192, /** m over the terrace: where the wall begins, and its top */ LOW = .7, HIGH = 50;
/** what of all that hangs there one still makes out from 100 m */ export const HUNG = ['balcony', 'cage', 'roof', 'washing', 'cooler'] as const;
/** The front, along its foot, and the side to the north, from its back to the front: from left to right as whoever stands before them sees them (s0, q0, s1, q1 of the terrace's frame), and which way a thing on it is turned */
export const WALLS = [{ from: [0, 0], to: [25.5, 0], turn: -47.19 }, { from: [-1.16, -14.4], to: [-1.16, -.1], turn: -137.19 }] as const;
const A = spot(0, 0), U = spot(1, 0), O = spot(0, 1), ux = U[0] - A[0], uz = U[2] - A[2], ox = O[0] - A[0], oz = O[2] - A[2];
/** on which of the two something hangs that is at `at` in the city and turned so, and how far along it. null: on neither */
export function wallOf(at: readonly number[], turn: number): { wall: number; along: number } | null {
  const x = at[0]! - A[0], z = at[2]! - A[2], s = x * ux + z * uz, q = x * ox + z * oz, y = at[1]! - FOOT, wall = WALLS.findIndex((w) => Math.abs(((turn - w.turn + 540) % 360) - 180) < 3); if (wall < 0 || y < 2 || y > HIGH) return null;
  if (wall === 0) return q > -1 && q < .6 && s > -.4 && s < 25.4 ? { wall, along: s } : null;
  return s > -1.8 && s < -.5 && q > -14.6 && q < 0 ? { wall, along: q + 14.4 } : null;
}
/** What the plain city hangs on those two walls: slabs, tin roofs, washing. The theatre brings its own, and as long as only the terrace's look took these away, a front full of dark ledges was bare from one picture to the next. (The walls
 *  themselves are 13 and 24 m long: no such box takes one) */
const HALF = 3.6, over = (s: number, q: number): Box => { const [x, , z] = spot(s, q); return { min: { x: x - HALF, y: FOOT + 4, z: z - HALF }, max: { x: x + HALF, y: FOOT + HIGH + .4, z: z + HALF } }; };
export const COVERS: readonly Box[] = [...Array.from({ length: 10 }, (_, i) => over(-.6 + i * 2.7, .6)), ...Array.from({ length: 6 }, (_, i) => over(-1.8, -13.6 + i * 2.7)), /* and the noodle shop's sign over the door, 7 m long: near by the theatre's own name hangs there */ over(17, .6)];

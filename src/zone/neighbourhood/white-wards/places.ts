// Positive x goes uphill. The ground beside a door is level to x = .35,
// followed by five risers. A rider at the next door is 23/24 m higher.
import type { Vec } from '../../../core/hook';
import { spot } from '../../../districts/hum-street/where';
import { CRATES, H } from '../../../districts/ring-above/where';
import { mark } from '../../../districts/white-wards/where';

export const post = (bay: number, x: number, z: number, up = 0): Vec => mark(bay, x, z, 0, up).at;
export const foot = (bay: number, x = -1.03, z = 2.42, up = 0): Vec => post(bay, x, z, up + .05);
const [x, y, z] = spot(22.5, .75, .05);
const box = CRATES[2]!;
export const stops = {
  patient: foot(5, -1.03, 1.45),
  duplicate: foot(5, -.51, 3.37),
  arch: foot(6, -.53, 2.25),
  reel: foot(7, -.47, 3.16),
  // The rack hangs on the back of Hum Street's meter counter. Keep the
  // lane in front free for the customer and the other repair delivery.
  meter: { x, y, z },
  turn: foot(8, -.59, 3.03),
  lamp: foot(1, -1.43, 3.61),
  wash: foot(-4, -1.31, 1.48),
  steams: foot(-2, -1.17, 1.77),
  mangle: foot(-26, -.84, -1.65),
  pumps: foot(-9, 0, -3.09),
  frame: foot(34, -.06, -8.89, H),
  eye: foot(34, box[0], (box[3] + box[4]) / 2, H + box[2]),
  first: foot(3, -.34, 3.57), second: foot(4, -.44, 3.39), third: foot(5),
  blue: foot(7), amber: foot(8), red: foot(9), white: foot(10),
};
export type Site = keyof typeof stops;
export const circuits = [
  ['first', 'second', 'third'], ['blue', 'amber', 'red'], ['amber', 'red', 'white'],
] as const;
export type Leg = typeof circuits[number][number] | 'duplicate' | 'arch';
export const landing: Record<Leg, number> = {
  first: 3, second: 4, third: 5, duplicate: 5, arch: 6, blue: 7, amber: 8, red: 9, white: 10,
};
export const route = (occurrence: number): typeof circuits[number] => circuits[(occurrence - 1) % circuits.length]!;
export const near = (a: Vec, b: Vec, r = 1.32): boolean =>
  Math.abs(a.y - b.y) < .46 && (a.x - b.x) ** 2 + (a.z - b.z) ** 2 <= r ** 2;

/** The inside of the two short flights, beside the red cord. The bridge
 * begins at radius 20.9. Leave the outer 1.6 m of the street to its watch. */
export function onSteps(p: Vec): boolean {
  if (p.x < -7.78 || p.x > 2.48 || p.y < 336.65 || p.y > 339.05 || p.z < -124.4 || p.z > -120.7) return false;
  const r2 = p.x ** 2 + (p.z + 140) ** 2;
  return r2 >= 16.4 ** 2 && r2 <= 19.3 ** 2;
}

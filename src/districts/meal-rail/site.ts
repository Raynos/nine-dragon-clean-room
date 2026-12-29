// Coordinates on the existing truss. The lateral walk clears its southern face by 0.35 m.
import type { Vec } from '../../core/hook';

export const HIGH = 211, LOW = 205.9;
export const STAIR = { x: 72, run: 10.4, count: 26, near: 3.65, far: 5.75 };
export const BED = { x: 101.7, z: -5, turn: 25.696 };
export const at = (x: number, z: number, y = HIGH): Vec => ({ x, y: y + .05, z });
/** The long axis of the second girder. x is along its length and z is across it, both in metres. */
export function bend(x: number, z: number): Vec {
  const a = BED.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return at(95 + c * x + s * z, -.7 - s * x + c * z);
}
export const stops = {
  west: at(54.15, -.7), cook: at(61.3, -1.8), plate: at(64, -2.2), chair: at(67, 1.5),
  stair: at(70.7, 2.9), treadle: at(79, 1.23), brake: at(82, 1.05), cradle: at(85.8, 2.05),
  hook: at(89, -2), vent: at(92.5, -2.12), east: bend(11, .1), bedside: bend(8, -1.05),
  bearing: at(85, 4.6, LOW), tile: at(82.96, 4.53, LOW), sling: at(89.5, 4.68, LOW),
};

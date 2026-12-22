// Plain test ground for foes: a floor, two low walls to hide behind, two ledges to shoot from, a low roof, and a gap in the
// floor too wide to jump. Grey blocks and nothing else.
import type { Solid } from '../../core/place';
import type { Field } from '../field';

export const HALF = 26;
const wall = (x: number, y: number, z: number, hx: number, hy: number, hz: number): Solid => ({ tone: 'wall', x, y, z, hx, hy, hz });
/** the gap: from here to there along z, 9 m, right across; beyond it, more floor */
export const GAP = { z0: -HALF, z1: -HALF - 9, far: -HALF - 21 } as const;
export const GROUND: Solid[] = [
  { tone: 'floor', x: 0, y: -0.5, z: 0, hx: HALF, hy: 0.5, hz: HALF }, { tone: 'floor', x: 0, y: -0.5, z: (GAP.z1 + GAP.far) / 2, hx: HALF, hy: 0.5, hz: (GAP.z1 - GAP.far) / 2 },
  wall(-HALF - 0.5, 1.6, 0, 0.5, 1.6, HALF), wall(HALF + 0.5, 1.6, 0, 0.5, 1.6, HALF), wall(0, 1.6, HALF + 0.5, HALF, 1.6, 0.5),
  wall(-5, 0.6, -4, 1.8, 0.6, 0.35), wall(6.5, 0.6, 2, 0.35, 0.6, 1.8), wall(9, 1.5, -10, 1.2, 1.5, 0.4),
  wall(-13, 2, -17, 2.4, 2, 1.2), wall(13, 2, -17, 2.4, 2, 1.2), wall(-20, 1.8, 2, 1.2, 1.8, 2.4),
];
/** four lamps on posts, and night: for the one who puts them out */
export const LAMPS = [[-7, -9], [7, -9], [-7, 5], [7, 5]] as const;
export function furnish(field: Field, night: boolean): void {
  if (night) for (const [x, z] of LAMPS) field.lamps.push({ at: { x, y: 3.6, z }, r: 7.5, lit: true });
  field.perches.push({ at: { x: -13, y: 4, z: -16.4 }, foot: { x: -13, y: 0, z: -15.2 } }, { at: { x: 13, y: 4, z: -16.4 }, foot: { x: 13, y: 0, z: -15.2 } }, { at: { x: -19.4, y: 3.6, z: 2 }, foot: { x: -18.2, y: 0, z: 2 } });
  field.exits.push({ x: -22, y: 0, z: -23 }, { x: 22, y: 0, z: 22 });
}

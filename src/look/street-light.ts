// A field of light round whoever walks: a city is too big for one that covers it.
import * as THREE from 'three/webgpu';
import type { LampField } from './lamps';

/** The field that goes with him, in cells: 96 x 36 x 96 m, 98,000 cells,
 * 1.6 MB in both textures. A third of its height is under his feet. */
const ROUND = { cell: 1.5, x: 64, y: 24, z: 64, under: 8 };
/** it moves when he is so many cells off its middle, on the level and in height */
const OFF = 6, OFF_UP = 3;
type Point = { x: number; y: number; z: number };
const corner = (at: Point): THREE.Vector3 => {
  const c = ROUND.cell, whole = (v: number, by: number) => Math.round(v / (c * by)) * c * by;
  return new THREE.Vector3(whole(at.x, 8) - ROUND.x / 2 * c, whole(at.y, 4) - ROUND.under * c, whole(at.z, 8) - ROUND.z / 2 * c);
};

export function fieldRound(at: Point): { fieldMin: THREE.Vector3; fieldMax: THREE.Vector3; fieldCell: number } {
  const fieldMin = corner(at), { cell: c, x, y, z } = ROUND;
  return { fieldMin, fieldMax: new THREE.Vector3(x * c, y * c, z * c).add(fieldMin), fieldCell: c };
}
/** Once a frame with his feet, for a field made by fieldRound. True: it moved, and only what came in was baked. */
export function followField(lamps: LampField, at: Point): boolean {
  const { min, cell: c } = lamps;
  if (Math.abs(at.x - min.x - ROUND.x / 2 * c) <= OFF * c && Math.abs(at.z - min.z - ROUND.z / 2 * c) <= OFF * c && Math.abs(at.y - min.y - ROUND.under * c) <= OFF_UP * c) return false;
  return lamps.move(corner(at));
}

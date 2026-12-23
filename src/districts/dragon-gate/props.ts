// What stands on the square out of the art catalogue (src/look/catalogue/square.ts), all of it round the place where people fight in the morning: the
// lotus of inlaid stone in the floor, two benches, the board with the map and a clock. They stand close together, so they are one draw: 24,500
// triangles when he is near, and from 15 m on their light forms, 750 together.
import type * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { SQUARE, openSquare, type SquareName } from '../../look/catalogue/square';
import { Green } from '../../look/green/green';
import { FLOOR, RING } from './plan';

/** what, x, z, turn (0 looks south, 90 east), and half its solid size along and across it: none for what one walks over */
export const PLACED: readonly { name: SquareName; x: number; z: number; turn: number; stops?: readonly [number, number] }[] = [
  { name: 'medallion', x: RING[0], z: RING[1], turn: 0 },
  { name: 'map-board', x: 4.6, z: 93.5, turn: 236, stops: [.55, .14] },
  { name: 'carp-bench', x: 2.4, z: 97.2, turn: 237, stops: [.96, .34] }, { name: 'carp-bench', x: -5.9, z: 96.8, turn: 117, stops: [.96, .34] },
  // (not behind the board, as one sees it from the start)
  { name: 'square-clock', x: 8.9, z: 99.8, turn: 220, stops: [.3, .3] },
];
/** m from the nearest piece: from here on the light forms, and the full ones again a little nearer, so that they never go to and fro */
const LIGHT = 15, FULL = 13.5;
export const nearest = (x: number, z: number): number => Math.min(...PLACED.map((p) => Math.hypot(p.x - x, p.z - z)));
/** which form he sees, from how far he is and what he saw before */
export const fullAt = (d: number, was: boolean): boolean => d < (was ? LIGHT : FULL);

/** none without a browser: the catalogue has a picture */
export async function props(): Promise<{ things: THREE.Object3D[]; draw(eye: { x: number; z: number }): void }> {
  if (typeof document === 'undefined') return { things: [], draw() { /* nothing is there */ } };
  const set = await openSquare(), form = (near: 0 | 2): THREE.Mesh => { const g = new Green(); for (const { name, x, z, turn } of PLACED) g.at([x, FLOOR + .01, z], turn, () => { set.put(g, name, { near }); }); return set.mesh(g); };
  const full = form(2), light = form(0); full.visible = false;
  return { things: [full, light], draw({ x, z }) { full.visible = fullAt(nearest(x, z), full.visible); light.visible = !full.visible; } };
}
export const propStops = (): Solid[] => PLACED.flatMap(({ name, x, z, turn, stops }): Solid[] => { if (!stops) return []; const high = SQUARE[name].size[1]!, a = turn * Math.PI / 360; return [{ tone: 'wall', x, y: FLOOR + high / 2, z, hx: stops[0], hy: high / 2, hz: stops[1], rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }]; });

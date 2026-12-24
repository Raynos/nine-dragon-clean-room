// What stands on the square out of the art catalogue (src/look/catalogue/square.ts), all of it round the place where people fight in the morning: the
// lotus of inlaid stone in the floor, two benches, the board with the map, a clock, the old tree in its stone seat and a stand of flowers. They stand
// close together, so they are one draw: 36,400 triangles when he is near, and from 15 m on their light forms, 1,130 together. The dragon over the
// temple's door and the lion dancer's place before it are a second one.
import type * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { SQUARE, openSquare, type SquareName } from '../../look/catalogue/square';
import { Green } from '../../look/green/green';
import { FLOOR, RING, TEMPLE } from './plan';

/** what, x, z, turn (0 looks south, 90 east), and half its solid size along and across it: none for what one walks over; `up`: m over the floor; `high`: how high it is solid, if not all of it */
interface Put { name: SquareName; x: number; z: number; turn: number; stops?: readonly [number, number]; up?: number; high?: number }
export const TREE = { x: 8.4, z: 96.6 } as const;
export const PLACED: readonly Put[] = [
  { name: 'medallion', x: RING[0], z: RING[1], turn: 0 },
  { name: 'map-board', x: 4.6, z: 93.5, turn: 236, stops: [.55, .14] },
  { name: 'carp-bench', x: 2.4, z: 97.2, turn: 237, stops: [.96, .34] }, { name: 'carp-bench', x: -5.9, z: 96.8, turn: 117, stops: [.96, .34] },
  // (not behind the board, as one sees it from the start)
  { name: 'square-clock', x: 8.9, z: 99.8, turn: 220, stops: [.3, .3] },
  // (one may stand on the seat; its trunk is solid by itself)
  { name: 'old-tree', ...TREE, turn: 0, stops: [1.36, 1.36], high: .5 }, { name: 'flower-tiers', x: -13.4, z: 86.2, turn: 0, stops: [.95, .58] },
];
const BY_TEMPLE: readonly Put[] = [
  ...[-3.6, 0, 3.6].map((e): Put => ({ name: 'dragon-board', x: TEMPLE.x + e, z: TEMPLE.z - TEMPLE.upper[1] - .75, turn: 180, up: TEMPLE.high - FLOOR - 1.74 })),
  { name: 'performer-place', x: -5.6, z: 128, turn: 180, stops: [.9, .4] },
];
/** m from the nearest piece: from here on the light forms, and the full ones again a little nearer, so that they never go to and fro */
const LIGHT = 15, FULL = 13.5;
export const nearest = (x: number, z: number, of = PLACED): number => Math.min(...of.map((p) => Math.hypot(p.x - x, p.z - z)));
/** which form he sees, from how far he is and what he saw before */
export const fullAt = (d: number, was: boolean): boolean => d < (was ? LIGHT : FULL);

/** none without a browser: the catalogue has a picture */
export async function props(): Promise<{ things: THREE.Object3D[]; draw(eye: { x: number; z: number }): void }> {
  if (typeof document === 'undefined') return { things: [], draw() { /* nothing is there */ } };
  const set = await openSquare(...[...PLACED, ...BY_TEMPLE].map((q) => q.name)), form = (of: readonly Put[], near: 0 | 2): THREE.Mesh => { const g = new Green(); for (const { name, x, z, turn, up = .01 } of of) g.at([x, FLOOR + up, z], turn, () => { set.put(g, name, { near }); }); return set.mesh(g); };
  const groups = [PLACED, BY_TEMPLE].map((of) => ({ of, full: form(of, 2), light: form(of, 0) })); for (const { full } of groups) full.visible = false;
  return { things: groups.flatMap(({ full, light }) => [full, light]), draw({ x, z }) { for (const { of, full, light } of groups) { full.visible = fullAt(nearest(x, z, of), full.visible); light.visible = !full.visible; } } };
}
export const propStops = (): Solid[] => [{ tone: 'wall', x: TREE.x, y: FLOOR + 1.5, z: TREE.z, hx: .34, hy: 1.5, hz: .34 }, ...[...PLACED, ...BY_TEMPLE].flatMap(({ name, x, z, turn, stops, high = SQUARE[name].size[1]! }): Solid[] => { if (!stops) return []; const a = turn * Math.PI / 360; return [{ tone: 'wall', x, y: FLOOR + high / 2, z, hx: stops[0], hy: high / 2, hz: stops[1], rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }]; })];

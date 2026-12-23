// The painted furniture of the art catalogue (src/look/catalogue/red-door.ts) in the falling house and on the roof of Red Door. What moves together is one
// mesh; where it goes is dress.ts's business (`Goes`). Nothing of it stops anybody: what can be bumped into is the kit's.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { House } from '../../kit/bouts/house';
import { openHomes, openStreet, openTheatre, type HomesName, type TheatreName } from '../../look/catalogue/red-door';
import { layLuggage, type LaidPiece } from '../../look/catalogue/luggage';
import { Green } from '../../look/green/green';
import type { V3 } from '../../look/parts/shape';

export interface Stood { at: Vec; rot: { x: number; y: number; z: number; w: number } }
export type Goes = (h: House) => Stood | null;
/** one thing: which, where in its group's own frame, how it is turned (degrees), and times its own size */
export type Put = readonly [name: HomesName, at: V3, turn: number, size?: number, paint?: string];
export interface Group { puts: readonly Put[]; goes: Goes }

/** where nothing can be drawn (a test) there is none of it */
export const painted = (): boolean => typeof document !== 'undefined';

/** one mesh for a list of things */
async function mesh(puts: readonly Put[]): Promise<THREE.Mesh> {
  const props = await openHomes(), g = new Green(); for (const [name, at, turn, size = 1, paint] of puts) g.at(at, turn, () => { if (size !== 1) (g as unknown as { m: THREE.Matrix4 }).m.scale(new THREE.Vector3(size, size, size)); props.put(g, name, { dirt: 0.45, ...(paint && { paint }) }); });
  const m = props.mesh(g); m.frustumCulled = false; return m;
}
export async function furnish(groups: readonly Group[]): Promise<{ all: THREE.Mesh[]; follow(h: House | null): void }> {
  const all = painted() ? await Promise.all(groups.map((g) => mesh(g.puts))) : []; for (const m of all) m.position.y = -900;
  return { all, follow(h) { all.forEach((m, i) => { const w = h && groups[i].goes(h); if (!w) { m.position.y = -900; return; } m.position.set(w.at.x, w.at.y, w.at.z); m.quaternion.set(w.rot.x, w.rot.y, w.rot.z, w.rot.w); }); } };
}

/** what stands on the huts of Red Door's roof, out of everybody's way: they keep pigeons up there */
const ROOF: readonly Put[] = [
  ['water-tank', [-5.9, 4.4, -4.1], 8], ['aerial', [1.5, 3.1, -4.2], 20], ['aerial', [-10.6, 2.3, -2.2], -35], ['aerial', [10.95, 2.3, -3.2], 80],
  ['pigeon-house', [6.8, 2.3, -4.3], 4], ['pigeon', [5.7, 2.3, -3.4], 60], ['pigeon', [8, 2.3, -3.5], -40], ['pigeon', [-1.6, 3.1, -0.5], 15], ['pigeon', [-1.2, 3.1, -0.7], 130], ['pigeon', [2.1, 3.1, -1.4], -70], ['bird-cages', [9.3, 0, -4.7], 0],
];
export const roofThings = async (): Promise<THREE.Object3D[]> => (painted() ? [await mesh(ROOF)] : []);
/** the round table with its pot, and three stools round it */
export async function supperTable([x, y, z]: V3): Promise<THREE.Object3D[]> {
  if (!painted()) return []; const props = await openStreet(), g = new Green(); for (const [name, up, yaw] of [['round-table', 0, 20], ['teapot', 0.798, -40]] as const) g.at([x, y + up, z], yaw, () => props.put(g, name));
  const m = props.mesh(g); m.frustumCulled = false; return [m, await mesh([['wood-stool', [x - 0.8, y, z + 0.28], 25], ['wood-stool', [x + 0.18, y, z + 0.84], 75], ['wood-stool', [x + 0.95, y, z - 0.2], 140]])];
}
/** any list of them that stays where it is */
export const laid = async (puts: readonly Put[]): Promise<THREE.Object3D[]> => (painted() ? [await mesh(puts)] : []);
/** Zhen's hand cart, that one wheel of is in the crack: its long way is x, and it is loaded with what somebody could not leave */
const CART: readonly Put[] = [['cart', [0, 0, 0], 90, 1.5], ['bird-cages', [-0.3, 0.62, 0], 90, 0.62], ['quilt', [0.42, 0.62, 0.05], 85, 0.9]];
const ON_IT: readonly LaidPiece[] = [{ name: 'suitcase', at: [0.4, 0.84, 0], turn: 12, paint: 'brown', dirt: 0.5 }, { name: 'parcels', at: [0.38, 1.03, 0.02], turn: -20, dirt: 0.4 }];
let ahead: Promise<{ cart: THREE.Object3D[]; trunk: THREE.Object3D[] }> | null = null;
/** made once, and asked for before the roof opens, so that it stands there with the first picture */
export const cartThings = (): Promise<{ cart: THREE.Object3D[]; trunk: THREE.Object3D[] }> => (ahead ??= loads().catch((e: unknown) => { ahead = null; throw e; }));
async function loads(): Promise<{ cart: THREE.Object3D[]; trunk: THREE.Object3D[] }> {
  if (!painted()) return { cart: [], trunk: [] }; const [own, bags, chest] = await Promise.all([mesh(CART), layLuggage(ON_IT), layLuggage([{ name: 'chest', at: [0, 0, 0], paint: 'red', dirt: 0.5 }])]);
  for (const m of [own, bags.mesh, chest.mesh]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = true; } chest.mesh.scale.setScalar(1.15); return { cart: [own, bags.mesh], trunk: [chest.mesh] };
}
/** the stage of the little theatre behind him, and what stands on its side boxes (`up`: how high the floor lies there). Close to the walls: none of it stops him */
const STAGE: readonly (readonly [name: TheatreName, at: V3, turn: number])[] = [
  ['costume-rail', [-2.5, 0, 4.0], 180], ['drum', [2.9, 0, 4.1], 200], /* (all of it at the side walls: he comes in with the lens behind him, and a mask filled half of the first picture) */ ['masks', [3.2, 0, 3.1], 270], ['make-up-mirror', [-3.2, 0, 3.3], 90], ['costume-chest', [-3.1, 0, 2.4], 90], ['ropes', [3.0, 0, 2.2], 30], ['spotlight', [3.05, 0, 0.75], 200], ['shadow-screen', [0.4, 3.1, 4.6], 180],
];
export async function theatreThings(boxes: readonly { at: V3; side: 1 | -1 }[]): Promise<THREE.Object3D[]> {
  if (!painted()) return []; const props = await openTheatre(), g = new Green(); for (const [name, at, turn] of STAGE) g.at(at, turn, () => props.put(g, name, { dirt: 0.5 }));
  for (const [i, { at: [x, y, z], side }] of boxes.entries()) for (const [dz, name] of [[-1, 'red-stool'], [0.1, 'red-stool'], [1.05, (['pipa', 'red-stool', 'erhus', 'umbrella-stand'] as const)[i % 4]]] as const) g.at([x, y, z + dz], side * (80 + 20 * dz), () => props.put(g, name, { dirt: 0.6 }));
  const m = props.mesh(g); m.frustumCulled = false; return [m];
}

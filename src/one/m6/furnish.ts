// The painted furniture of the art catalogue (src/look/catalogue/red-door.ts) in the falling house and on the roof of Red Door. What moves together is one
// mesh; where it goes is dress.ts's business (`Goes`). Nothing of it stops anybody: what can be bumped into is the kit's.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { House } from '../../kit/bouts/house';
import { openHomes, type HomesName } from '../../look/catalogue/red-door';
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

// What the keepers and their families work with, out of the row's own set (src/look/catalogue/keeper.ts): the tea stand before the dead shutter, and in the yard and
// round the shed what a wind engine is mended with. One draw for all of it.
import type * as THREE from 'three/webgpu';
import type { KeeperName } from '../../look/catalogue/keeper';
import { ROAD } from './where';

export interface Stands { name: KeeperName; x: number; z: number; /** degrees: 0 fronts south, 90 the street */ turn: number; /** m over the street */ up?: number; /** half its width, height and depth as one bumps into it; left out: nobody comes near */ solid?: readonly [number, number, number] }
export const STAND = { x: -228.22, z: -124.2 } as const;
/** the stand's second counter, across its north end: half its width, half its depth, its height */
export const END = { x: -228.2, z: -126.12, half: .62, deep: .24, high: .96 } as const;
export const KEPT: readonly Stands[] = [
  { name: 'tea-stand', x: STAND.x, z: STAND.z, turn: 90, solid: [1.2, .55, .5] }, { name: 'kettle-stove', x: -228.45, z: -121.75, turn: 70, solid: [.22, .38, .22] },
  // along the wall of the third house, to the yard: belts, a bench to wait on, the gear that broke last winter
  { name: 'harness-rack', x: -231.2, z: -120.9, turn: 0, solid: [.78, .9, .2] }, { name: 'lash-bench', x: -235.2, z: -120.85, turn: 0, solid: [.76, .3, .22] }, { name: 'big-gear', x: -233.2, z: -120.72, turn: 0, solid: [.8, .86, .4] }, { name: 'grease-barrel', x: -229.72, z: -120.6, turn: 0, solid: [.6, .5, .3] },
  // the sailmaker's corner of the yard, and a blade that waits for its wheel
  { name: 'sail-bench', x: -240.55, z: -111.9, turn: 90, solid: [.96, .4, .4] }, { name: 'spare-blade', x: -238.2, z: -108.3, turn: 0, solid: [2.8, .45, .45] },
  { name: 'tripod-hoist', x: -232.1, z: -113.1, turn: 20, solid: [.7, 1.2, .6] },
  // past the shed, where the gust ends
  { name: 'wind-gauge', x: -229.2, z: -97.9, turn: 100, solid: [.12, 1.1, .12] },
];
export async function keepers(): Promise<THREE.Object3D> {
  const [{ openKeeper }, { Green }] = await Promise.all([import('../../look/catalogue/keeper'), import('../../look/green/green')]), set = await openKeeper(), g = new Green();
  for (const { name, x, z, turn, up = .03 } of KEPT) g.at([x, ROAD + up, z], turn, () => { set.put(g, name, { dirt: .3 }); }); return set.mesh(g);
}

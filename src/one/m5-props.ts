// What stands about in the switch hall of the fifth mission, out of the art catalogue (look/catalogue/roofs.ts): one draw. Their solids are plain boxes of their own size, so the game goes on the same where nothing can be drawn, or if they do not come.
import * as THREE from 'three/webgpu';
import { openRoofs, ROOFS, type RoofName } from '../look/catalogue/roofs';
import { Green } from '../look/green/green';
import type { V3 } from '../look/parts/shape';
import type { Set4 } from '../look/hall/build';
import { P } from '../look/hall/paints';

/** which, where, how it is turned (degrees), and times its own size. `far`: only ever seen from 25 m and more, and not solid */
export interface Put { name: RoofName; at: V3; turn: number; size?: number; far?: boolean }

export async function stand(s: Set4, puts: readonly Put[]): Promise<THREE.Object3D[]> {
  for (const { name, at: [x, y, z], turn, size = 1, far } of puts) {
    if (far) continue; const [w, h, d] = ROOFS[name].size.map((v) => v * size), a = (turn * Math.PI) / 180, c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a)), hx = (w * c + d * n) / 2, hz = (w * n + d * c) / 2;
    s.box(x - hx, x + hx, y, y + h, z - hz, z + hz, P.iron, { unseen: true });
  }
  if (typeof document === 'undefined') return [];
  try {
    const props = await openRoofs(), g = new Green();
    for (const { name, at, turn, size = 1, far } of puts) g.at(at, turn, () => { if (size !== 1) (g as unknown as { m: THREE.Matrix4 }).m.scale(new THREE.Vector3(size, size, size)); props.put(g, name, { dirt: 0.55, ...(far && { near: 0 as const }) }); });
    const m = props.mesh(g); m.frustumCulled = false; return [m];
  } catch (e) { console.warn('the things of the roofs do not come:', e); return []; }
}

/** the landing before the bridge, and the two ends of the hall: never on the lines, nor on the way to the tunnel */
export const IN_THE_HALL: readonly Put[] = [
  { name: 'repair-cart', at: [-3, 0, 8.8], turn: 70 }, { name: 'cable-drum', at: [3.2, 0, 8.9], turn: 10 },
  { name: 'relay-cabinet', at: [-3.4, 0, -15.7], turn: 180 }, { name: 'signal', at: [3.6, 0, -15.6], turn: 180 },
  { name: 'relay-cabinet', at: [-3.5, 0, -55.2], turn: 0 }, { name: 'signal', at: [3.7, 0, -55.3], turn: 0 }, { name: 'cable-drum', at: [-3.6, 0, -52.7], turn: 65 },
];

// What stands about on the roofs and in the switch hall of the fifth mission, out of the art catalogue (look/catalogue/roofs.ts): one draw a
// place. Their solids are plain boxes of their own size, so the game goes on the same where nothing can be drawn, or if they do not come.
import * as THREE from 'three/webgpu';
import { openHomes, type HomesName } from '../look/catalogue/red-door';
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

/** the theatre's roof: out of his way to the parapet, and out of the picture of the three with the tower */
export const ON_THE_ROOF: readonly Put[] = [
  { name: 'stair-house', at: [7.4, 0, 6.4], turn: -90 }, { name: 'cistern', at: [-7.6, 0, 2.6], turn: 20, size: 1.5 }, { name: 'tank', at: [7.4, 0, -1.4], turn: -65, size: 1.5 },
  { name: 'cistern', at: [-9.6, 0, 6.9], turn: 0, size: 1.2 }, { name: 'chimney', at: [-4.9, 0, -7.4], turn: 90, size: 1.2 }, { name: 'turbine', at: [-6.4, 0, -6.2], turn: 0 }, { name: 'vent-cowl', at: [4.5, 0, -7.7], turn: 25 },
  { name: 'duct-bend', at: [9.2, 0, 2.6], turn: 90 }, { name: 'tea-umbrella', at: [6, 0, -5.4], turn: 15 },
];
/** the landing before the bridge, and the two ends of the hall: never on the lines, nor on the way to the tunnel */
export const IN_THE_HALL: readonly Put[] = [
  { name: 'repair-cart', at: [-3, 0, 8.8], turn: 70 }, { name: 'cable-drum', at: [3.2, 0, 8.9], turn: 10 },
  { name: 'relay-cabinet', at: [-3.4, 0, -15.7], turn: 180 }, { name: 'signal', at: [3.6, 0, -15.6], turn: 180 },
  { name: 'relay-cabinet', at: [-3.5, 0, -55.2], turn: 0 }, { name: 'signal', at: [3.7, 0, -55.3], turn: 0 }, { name: 'cable-drum', at: [-3.6, 0, -52.7], turn: 65 },
];
/** on the roofs he glides over: `tops` are the middles of those roofs */
export const UNDER_THE_GLIDE = (tops: readonly V3[]): Put[] => {
  const kinds: readonly RoofName[] = ['tank', 'stair-house', 'chimney', 'turbine', 'cistern', 'duct-bend', 'vent-cowl', 'tea-umbrella'];
  return tops.flatMap(([x, y, z], i) => [0, 1, 2].map((k): Put => ({ name: kinds[(i * 3 + k * 5) % 8], at: [x + [-3, 2.6, 0.4][k], y, z + [1.6, -2.4, 2.8][(k + i) % 3]], turn: ((i * 7 + k * 5) % 8) * 45, size: k ? 1 : 1.4, far: true })));
};
/** the flat: a home that somebody lives in, along its walls and out of the way of the talk at the table */
const AT_HOME: readonly HomePut[] = [
  ['wardrobe', [-3.68, 0, 1.5], 90, 1.15], ['house-chest', [-3.6, 0, 0.25], 90], ['alarm-clock', [-3.6, 0.61, 0.25], 70], ['cabinet', [3.64, 0, -0.7], -90], ['radio', [3.68, 1.07, -1], -80], ['fan', [3.62, 1.07, -0.35], -115],
  ['sofa', [3.55, 0, 1.55], -90, 0.92], ['front-door', [2.2, 0, 3.52], 180], ['bunk-bed', [-0.4, 0, 3.02], 90, 0.95], ['paper-lamp', [-1.75, 0.9, -3.38], 10], ['newspapers', [1.35, 0.9, -3.38], 14], ['wood-stool', [-1.5, 0, -0.2], 25], ['wood-stool', [0.25, 0, -2.25], -10], ['ceiling-airer', [-2.4, 2.26, 1.2], 90],
];
type HomePut = readonly [name: HomesName, at: V3, turn: number, size?: number];
/** the stairs of the house: doors in its walls, what stands beside them, and Mrs Peng's room with the wardrobe that nearly fits. `low`, `mid`: its two lower floors, `w`: half its width, `z`: the wardrobe's back */
export const ON_THE_STAIRS = (low: number, mid: number, w: number, z: number): readonly HomePut[] => [
  ['front-door', [-w - 0.04, low, 29.4], 90], ['front-door', [w + 0.04, low, 33.4], -90], ['front-door', [-w - 0.04, mid, 21.7], 90], ['front-door', [w + 0.04, 0, 12.7], -90],
  ['wood-stool', [-w + 0.17, low, 30.35], 90], ['newspapers', [-w + 0.17, low + 0.46, 30.35], 80, 0.8], ['wood-stool', [w - 0.17, low, 32.4], 90], ['alarm-clock', [w - 0.17, low + 0.46, 32.4], -80], ['paper-lamp', [-w + 0.17, mid, 20.7], 0], ['wood-stool', [w - 0.17, 0, 13.7], 90],
  ['wardrobe', [w + 0.1, mid, z - 0.34], 0, 1.24], ['cabinet', [w + 1.54, mid, z + 1.15], -90], ['radio', [w + 1.6, mid + 1.07, z + 1.45], -80], ['fan', [w + 1.55, mid + 1.07, z + 0.8], -110], ['house-chest', [w + 1.5, mid, z - 1.75], -90], ['quilt', [w + 1.5, mid + 0.61, z - 1.75], -90, 0.8],
];
export async function furnished(all: readonly HomePut[] = AT_HOME): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  try {
    const props = await openHomes(), g = new Green(); for (const [name, at, turn, size = 1] of all) g.at(at, turn, () => { if (size !== 1) (g as unknown as { m: THREE.Matrix4 }).m.scale(new THREE.Vector3(size, size, size)); props.put(g, name, { dirt: 0.4 }); });
    const m = props.mesh(g); m.frustumCulled = false; return [m];
  } catch (e) { console.warn('the furniture of a home does not come:', e); return []; }
}

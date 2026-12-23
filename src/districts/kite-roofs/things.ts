// What stands about on the fourteen roofs, from the sets of the roofs and of the Hanging Village: data, and `stood`, which makes the pictures of it.
// What is as big as a man is solid. Nobody finds a way blocked: tests/districts/kite-roofs.test.ts.
import type * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import type { HangingVillageName } from '../../look/catalogue/hanging-village';
import type { RoofName } from '../../look/catalogue/roofs';
import type { PosterName } from '../../look/catalogue/posters';
import { HALL, houseOf } from './where';

export interface Thing { set: 'roofs' | 'village'; name: RoofName | HangingVillageName; at: readonly [x: number, y: number, z: number]; turn: number; /** half its width, height and depth, if one can't walk through it */ body?: readonly [number, number, number] }
const BODY: Partial<Record<RoofName | HangingVillageName, readonly [number, number, number]>> = { tank: [.73, .94, .65], cistern: [.5, .7, .5], chimney: [.49, .72, .45], 'pigeon-loft': [.75, .79, .53], 'hen-coop': [.65, .44, .51] };
const on = (house: string, all: readonly (readonly [RoofName | HangingVillageName, x: number, z: number, turn: number])[]): Thing[] => all.map(([name, x, z, turn]) => ({ set: SET.has(name) ? 'roofs' : 'village', name, at: [x, houseOf(house).top + .012, z], turn, body: BODY[name] }));
const SET: ReadonlySet<string> = new Set<RoofName>(['turbine', 'vent-cowl', 'cistern', 'tank', 'chimney', 'tea-umbrella']);
export const THINGS: readonly Thing[] = [
  ...on('w1', [['tank', 181.7, -157.3, 0], ['buckets', 179.4, -152.4, 40], ['bamboo-bundle', 178.6, -151.1, 3]]),
  ...on('w2', [['cistern', 182.7, -149.6, 0], ['cane-chair', 180, -149, 210], ['rope-coil', 179.4, -141.5, 30], ['turbine', 182.8, -146.2, 0]]),
  ...on('w3', [['chimney', 183.6, -138.1, 0], ['vent-cowl', 181, -132.8, 200]]),
  ...on('w4', [['tank', 184.6, -130, 90], ['turbine', 181.2, -130.2, 0], ['buckets', 183, -123, 10]]),
  ...on('w5', [['pigeon-loft', 185.6, -120.9, 0], ['hemp-bale', 183, -114.9, 8]]),
  ...on('w6', [['cistern', 189.4, -105.4, 0], ['tea-umbrella', 187.2, -101.7, 0], ['cane-chair', 186.4, -100.6, 160]]),
  ...on('b1', [['turbine', 192.6, -162, 0], ['turbine', 191.1, -162, 50], ['tank', 187.6, -167, 0]]),
  ...on('b2', [['pigeon-loft', 192.4, -158, 0], ['tank', 189, -158.1, 0], ['bamboo-bundle', 189.6, -150.9, -4]]),
  ...on('b3', [['chimney', 194.3, -131.6, 0], ['rope-wheel', 190, -131.4, 20], ['cistern', 188.2, -139.6, 0]]),
  ...on('b4', [['tank', 196.9, -121.5, 0], ['cane-chair', 195, -116.2, 250], ['rope-coil', 194.4, -114.4, 0]]),
  ...on('b5', [['cistern', 200.1, -105.8, 0], ['turbine', 198, -105.9, 0], ['hemp-bale', 199.8, -100.7, 85]]),
  ...on('e1', [['tank', 196.5, -168.5, 0], ['rope-bench', 198, -160.6, 5]]),
  ...on('e2', [['hen-coop', 197, -158, 0], ['chimney', 203.2, -158, 0], ['firewood', 199.4, -158.4, 0]]),
  ...on('e3', [['vent-cowl', 203.6, -142.5, 30], ['turbine', 198, -142.4, 0], ['bamboo-bundle', 200.8, -142.1, 2]]),
];
/** on the engine house's bare foot: a painted crane to the south, and what is left of old posters on both sides of its door */
export const PASTED: readonly { name: PosterName; at: readonly [number, number, number]; turn: number }[] = [
  { name: 'painting-crane', at: [HALL.x, HALL.from + 2.6, HALL.z + HALL.hz + .015], turn: 0 },
  { name: 'masks-column', at: [HALL.x - HALL.hx - .01, HALL.from + 1.1, HALL.z - 3.15], turn: -90 }, { name: 'masks-scraps', at: [HALL.x - HALL.hx - .01, HALL.from + 1.5, HALL.z + 3.1], turn: -90 },
];
/** as what one bumps into */
export const bodies = (): Solid[] => THINGS.flatMap(({ at: [x, y, z], turn, body }) => { if (!body) return []; const [hx, hy, hz] = body, a = turn * Math.PI / 360; return [{ tone: 'wall', x, y: y + hy, z, hx, hy, hz, ...(turn && { rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }) }]; });
/** as pictures. The sets are fetched only when he comes near */
export async function stood(): Promise<THREE.Object3D[]> {
  const [{ openRoofs }, { openHangingVillage }, { openPosters }, { Green }] = await Promise.all([import('../../look/catalogue/roofs'), import('../../look/catalogue/hanging-village'), import('../../look/catalogue/posters'), import('../../look/green/green')]), [roofs, village, posters] = await Promise.all([openRoofs(), openHangingVillage(), openPosters()]), a = new Green(), b = new Green(), c = new Green();
  for (const { set, name, at, turn } of THINGS) if (set === 'roofs') a.at([...at], turn, () => roofs.put(a, name as RoofName, { dirt: .5 })); else b.at([...at], turn, () => village.put(b, name as HangingVillageName, { dirt: .5 }));
  for (const { name, at, turn } of PASTED) c.at([...at], turn, () => posters.put(c, name));
  return [roofs.mesh(a), village.mesh(b), posters.mesh(c)];
}

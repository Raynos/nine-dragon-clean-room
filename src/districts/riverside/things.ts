// What stands and lies on the quay and on the bar out of Riverside's set, all in one draw: the crane, what is moored with, the bags that stand packed by
// every door, and what the river has left on the gravel.
import type * as THREE from 'three/webgpu';
import { RIVERSIDE, openRiverside, type RiversideName } from '../../look/catalogue/riverside';
import { Green } from '../../look/green/green';
import { lies } from './bar';
import { BANK, SHOPS, STREET, arcade, by, over } from './where';

type Put = readonly [name: RiversideName, z: number, out: number, turn: number, paint?: string];
const QUAY: readonly Put[] = [
  ['quay-crane', -100.9, BANK + 2.2, 90], ['slung-crate', -103.4, BANK + 3.1, 20], ['long-chest', -99, BANK + 3.4, 75], ['reed-basket', -101.8, BANK + 4.2, 130], ['reed-basket', -86.3, BANK + 1.9, 10], ['quay-shelf', -115.2, BANK + 5.6, 180], ['plank-forge', -124, BANK + 3, 40],
  ['bollard', -109.6, BANK + 1, 0], ['bollard', -95.6, BANK + 1, 0], ['bollard', -80.4, BANK + 1, 0], ['river-anchor', -106.4, BANK + 1.4, 65], ['row-boat-up', -122.2, BANK + 5.4, 84]];
/** by every door a packed bag: along the shops, m before them */
const BAGS: readonly (readonly [RiversideName, number, number, string])[] = [['packed-bags', -78.55, 8, 'own'], ['packed-bundle', -85.15, 30, 'dark'], ['packed-bags', -91.75, -6, 'dark'], ['packed-bundle', -98.6, 60, 'own'], ['packed-bags', -100.1, 4, 'own'], ['packed-bags', -109.15, -5, 'dark'], ['packed-bundle', -117.6, 15, 'own'], ['packed-bags', -125.4, 10, 'own']];
const LEFT: readonly Put[] = [['driftwood', -112, 3.4, 20], ['broken-pen', -90, 3.6, -35], ['driftwood', -84.6, 5, 100], ['river-anchor', -98.4, 2.6, 160]];
export async function things(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return []; const set = await openRiverside(), g = new Green(), RAD = 180 / Math.PI;
  for (const [name, z, out, turn] of QUAY) { const p = by(z, out); g.at([p.x, STREET + 0.03, p.z], over(z) * RAD + turn, () => set.put(g, name, { dirt: 0.6 })); }
  for (const [name, z, turn, paint] of BAGS) { const [x, w] = arcade(z, SHOPS - 0.42); g.at([x, STREET + 0.03, w], over(z) * RAD + turn, () => set.put(g, name, { dirt: 0.4, paint })); }
  for (const [name, z, out, turn] of LEFT) { const p = by(z, out); g.at([p.x, lies(z, out) - 0.05, p.z], over(z) * RAD + turn, () => set.put(g, name, { dirt: 1 })); }
  return [set.mesh(g)];
}
/** what of it stands in his way */
export function blocks(): { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }[] {
  const RAD = Math.PI / 180, size = (n: RiversideName): readonly number[] => RIVERSIDE[n].size;
  return [...QUAY, ...LEFT.filter(([n]) => n === 'broken-pen')].map(([name, z, out, turn]) => { const p = by(z, out), [w, h, d] = size(name), crane = name === 'quay-crane', low = out < BANK ? lies(z, out) : STREET; return { x: p.x, y: low + h! / 2, z: p.z, hx: crane ? 0.7 : w! / 2, hy: h! / 2, hz: d! / 2, yaw: over(z) + turn * RAD }; });
}

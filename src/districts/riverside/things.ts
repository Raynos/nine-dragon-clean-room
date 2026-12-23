// What stands and lies on the quay and on the bar out of Riverside's set, all in one draw: the crane, what is moored with, the bags that stand packed by
// every door, and what the river has left on the gravel.
import * as THREE from 'three/webgpu';
import { RIVERSIDE, openRiverside, type RiversideName } from '../../look/catalogue/riverside';
import { openDrownedMarket, type DrownedMarketName } from '../../look/catalogue/drowned-market';
import { Green } from '../../look/green/green';
import type { Paint, Shape } from '../../look/parts/shape';
import { lies } from './bar';
import { BANK, SHOPS, STREET, arcade, by, over } from './where';

type Put = readonly [name: RiversideName, z: number, out: number, turn: number, paint?: string];
const QUAY: readonly Put[] = [
  ['quay-crane', -100.9, BANK + 2.2, 90], ['slung-crate', -103.4, BANK + 3.1, 20], ['long-chest', -99, BANK + 3.4, 75], ['reed-basket', -101.8, BANK + 4.2, 130], ['reed-basket', -86.3, BANK + 1.9, 10], ['quay-shelf', -117, BANK + 3.6, 0], ['plank-forge', -124, BANK + 3, 40],
  ['bollard', -109.6, BANK + 1, 0], ['bollard', -95.6, BANK + 1, 0], ['bollard', -80.4, BANK + 1, 0], ['river-anchor', -106.4, BANK + 1.4, 65], ['row-boat-up', -122.2, BANK + 5.4, 84]];
/** by every door a packed bag: along the shops, m before them */
const BAGS: readonly (readonly [RiversideName, number, number, string])[] = [['packed-bags', -78.55, 8, 'own'], ['packed-bundle', -85.15, 30, 'dark'], ['packed-bags', -91.75, -6, 'dark'], ['packed-bundle', -98.6, 60, 'own'], ['packed-bags', -100.1, 4, 'own'], ['packed-bags', -109.15, -5, 'dark'], ['packed-bundle', -117.6, 15, 'own'], ['packed-bags', -125.4, 10, 'own']];
/** the two tubs of ice lean towards the houses, so that whoever comes from there sees what is in them, and not their black side */
const TILT = 0.3, LEAN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -TILT);
/** pale boards round them, on four legs */
export function trestles(s: Shape): void {
  const pale: Paint = { scan: 'wood-planks', tint: [1.5, 1.24, 0.9], grime: 0.25, wet: 0.3 };
  for (const [name, z, out, turn, up] of FISH) if (name.startsWith('ice')) { const p = by(z, out), dy = 0.47 * Math.sin(TILT), dz = 0.47 * Math.cos(TILT), y0 = up + 0.03; s.at([p.x, STREET, p.z], over(z) * 180 / Math.PI + turn, () => {
    for (const k of [-1, 1]) { s.tube([[-0.86, y0 + k * dy + 0.17, k * dz], [0.86, y0 + k * dy + 0.17, k * dz]], 0.012, pale, 5); s.box([-0.88, y0 + k * dy - 0.03, k * dz - 0.02], [0.88, y0 + k * dy + 0.36, k * dz + 0.02], pale, { bevel: 0.008 }); for (const x of [-0.8, 0.8]) s.box([x - 0.03, 0.03, k * dz * 0.86 - 0.03], [x + 0.03, y0 + k * dy + 0.02, k * dz * 0.86 + 0.03], pale, { bevel: 0.006 }); }
    for (const x of [-0.85, 0.85]) s.tube([[x, y0 - dy + 0.12, -dz], [x, y0 + dy + 0.12, dz]], 0.05, pale, 6); }); }
}
/** out of the Drowned Market's set: the morning's fish on ice, and the crates it came in */
const FISH: readonly (readonly [name: DrownedMarketName, z: number, out: number, turn: number, up: number])[] = [['ice-fish', -95, 12.6, 6, 0.47], ['fish-crate', -93.6, 12.2, 25, 0], ['fish-crate', -93.66, 12.24, 5, 0.28], ['buckets', -94, 13.2, 0, 0], /* before the first stall, for whoever comes from the stop */ ['fish-crate', -76.7, 13.1, 14, 0], ['fish-crate', -77.2, 12.6, -12, 0], ['fish-crate', -76.85, 12.95, 32, 0.28], ['buckets', -76, 12.6, 40, 0], ['ice-shells', -110.9, 12.5, -8, 0.47], ['fish-crate', -110, 13.4, 60, 0]];
const LEFT: readonly Put[] = [['driftwood', -112, 3.4, 20], ['broken-pen', -90, 3.6, -35], ['driftwood', -84.6, 5, 100], ['river-anchor', -98.4, 2.6, 160]];
export async function things(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return []; const set = await openRiverside(), g = new Green(), RAD = 180 / Math.PI;
  for (const [name, z, out, turn] of QUAY) { const p = by(z, out); g.at([p.x, STREET + 0.03, p.z], over(z) * RAD + turn, () => set.put(g, name, { dirt: 0.6 })); }
  for (const [name, z, turn, paint] of BAGS) { const [x, w] = arcade(z, SHOPS - 0.42); g.at([x, STREET + 0.03, w], over(z) * RAD + turn, () => set.put(g, name, { dirt: 0.4, paint })); }
  for (const [name, z, out, turn] of LEFT) { const p = by(z, out); g.at([p.x, lies(z, out) - 0.05, p.z], over(z) * RAD + turn, () => set.put(g, name, { dirt: 1 })); }
  const sea = await openDrownedMarket(), wet = new Green(); for (const [name, z, out, turn, up] of FISH) { const p = by(z, out); wet.at([p.x, STREET + 0.03 + up, p.z], over(z) * RAD + turn, () => sea.put(wet, name, { dirt: 0.25 }), name.startsWith('ice') ? LEAN : undefined); }
  return [set.mesh(g), sea.mesh(wet)];
}
/** what of it stands in his way */
export function blocks(): { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }[] {
  const RAD = Math.PI / 180, size = (n: RiversideName): readonly number[] => RIVERSIDE[n].size;
  const fish = FISH.filter(([name, , , , up]) => !up || name.startsWith('ice')).map(([name, z, out, turn]) => { const p = by(z, out), big = name.startsWith('ice'); return { x: p.x, y: STREET + (big ? 0.45 : 0.18), z: p.z, hx: big ? 0.86 : 0.28, hy: big ? 0.45 : 0.18, hz: big ? 0.45 : 0.22, yaw: over(z) + turn * RAD }; });
  return [...fish, ...[...QUAY, ...LEFT.filter(([n]) => n === 'broken-pen')].map(([name, z, out, turn]) => { const p = by(z, out), [w, h, d] = size(name), crane = name === 'quay-crane', low = out < BANK ? lies(z, out) : STREET; return { x: p.x, y: low + h! / 2, z: p.z, hx: crane ? 0.7 : w! / 2, hy: h! / 2, hz: d! / 2, yaw: over(z) + turn * RAD }; })];
}

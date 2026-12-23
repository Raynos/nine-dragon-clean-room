// The morning's catch between the two middle stalls: silver fish in rows on a table and in two flat crates, all on ice, bowls of shells, and the great
// iron cleat at the water's edge. Drawn here, because the sets have fish only deep in dark tubs, and by lamplight nobody saw that this is a fish market.
import * as THREE from 'three/webgpu';
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { ball, bowl } from '../../look/things/make';
import { BANK, STREET, by, over } from './where';

const RAD = 180 / Math.PI, plain = (r: number, g: number, b: number, wet = 0.9): Paint => ({ scan: 'plain', tint: [r, g, b], wet, grime: 0.1 });
const BELLY = plain(0.7, 0.7, 0.64), SIDE = plain(0.3, 0.35, 0.39), BACK = plain(0.035, 0.06, 0.09), ICE = plain(0.36, 0.41, 0.44, 1), SLAT: Paint = { scan: 'wood-planks', tint: [1.25, 1, 0.7], grime: 0.4, wet: 0.5 };
/** half its height at t from nose to tail, of its own length */
const THICK = [0.012, 0.075, 0.115, 0.12, 0.1, 0.065, 0.03, 0.022] as const;
/** a fish on its side, its nose to +x, its back to -z: only what is seen from above */
function fish(s: Shape, at: V3, turn: number, long: number): void {
  s.at(at, turn, () => {
    const n = THICK.length - 1, ring = (i: number): V3[] => { const t = i / n, w = THICK[i]! * long, x = (0.5 - t * 0.84) * long, bend = 0.02 * long * Math.sin(t * 5); return [-1, -0.62, 0, 0.62, 1].map((k): V3 => [x, w * 0.62 * Math.sqrt(1 - k * k * 0.98), k * w + bend]); };
    for (let i = 0; i < n; i++) { const a = ring(i), b = ring(i + 1); for (let k = 0; k < 4; k++) s.quad(a[k]!, b[k]!, b[k + 1]!, a[k + 1]!, k < 1 ? BACK : k < 2 ? SIDE : BELLY); }
    const [x, y] = [-0.34 * long, 0.012 * long]; for (const k of [-1, 1]) { const a: V3 = [x, y, 0], b: V3 = [x - 0.17 * long, y, k * 0.1 * long], c: V3 = [x - 0.1 * long, y, 0]; if (k > 0) s.quad(a, c, b, a, SIDE, { normal: [0, 1, 0] }); else s.quad(a, b, c, a, SIDE, { normal: [0, 1, 0] }); }
    ball(s, [0.4 * long, THICK[1] * long * 0.5, -0.012 * long], 0.012 * long + 0.002, plain(0.01, 0.01, 0.012), 5);
  });
}
/** ice in lumps, and on it so many fish side by side and in so many rows: most of them straight, or they are pebbles from five metres off, but as they were thrown in: here one lies across, there one the other way round. `y`: how high the ice lies */
function bed(s: Shape, wide: number, deep: number, y: number, across: number, rows: number, seed: number): void {
  s.box([-wide / 2, y - 0.08, -deep / 2], [wide / 2, y, deep / 2], ICE, { skip: 'yxXzZ' });
  for (let i = 0; i < Math.round(wide * deep * 60); i++) { const r = 0.018 + hash2(seed, i) * 0.026, x = (hash2(seed + 1, i) - 0.5) * (wide - 0.08), z = (hash2(seed + 2, i) - 0.5) * (deep - 0.08); s.at([x, y - r * 0.4, z], hash2(seed + 3, i) * 360, () => s.box([-r, 0, -r * 0.8], [r, r * 1.1, r * 0.8], ICE, { skip: 'y' })); }
  const step = wide / across; for (let k = 0; k < rows; k++) for (let i = 0; i < across; i++) { const long = (deep / rows) * (0.9 + hash2(seed + 4, k * 20 + i) * 0.14); fish(s, [-wide / 2 + (i + 0.5) * step, y + 0.014, ((k + 0.5) / rows - 0.5) * deep], 84 + (hash2(seed + 5, k * 20 + i) - 0.5) * 40 + (hash2(seed + 6, k * 20 + i) > 0.72 ? 180 : 0), Math.min(long, 0.52)); }
}
/** a flat crate of slats, 1.1 by 0.7 m */
function crate(s: Shape, seed: number): void {
  const w = 0.55, d = 0.35; for (const y of [0.02, 0.14]) { for (const k of [-1, 1]) { s.box([-w, y, k * d - 0.011], [w, y + 0.1, k * d + 0.011], SLAT, { bevel: 0.004 }); s.box([k * w - 0.011, y, -d], [k * w + 0.011, y + 0.1, d], SLAT, { bevel: 0.004 }); } }
  for (const x of [-w + 0.03, w - 0.03]) for (const z of [-d + 0.03, d - 0.03]) s.box([x - 0.02, 0, z - 0.02], [x + 0.02, 0.25, z + 0.02], SLAT); bed(s, 2 * w - 0.03, 2 * d - 0.03, 0.19, 8, 1, seed);
}
/** along the quay, m from the river's middle, turned by, and which it is */
const LIES = [/* (beside the stall and not before the water: from the houses the river was hidden behind it) */ ['table', -96.05, 12.2, 90], ['crate', -92.95, 13.3, -14], /* before the first stall, for whoever comes from the stop */ ['crate', -76.6, 13.3, 24]] as const, TOP = 0.74;
/** they lean towards the houses, for whoever comes from there */
const LEAN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.2);
export function caught(s: Shape): void {
  for (const [i, [what, z, out, turn]] of LIES.entries()) { const p = by(z, out), yaw = over(z) * RAD + turn;
    if (what === 'crate') { s.at([p.x, STREET + 0.1, p.z], yaw, () => crate(s, 60 + i * 9), LEAN); s.at([p.x, STREET + 0.03, p.z], yaw, () => s.box([-0.5, 0, 0.12], [0.5, 0.13, 0.28], SLAT, { skip: 'y' })); continue; }
    s.at([p.x, STREET + TOP, p.z], yaw, () => { for (const k of [-1, 1]) s.box([-0.78, -0.09, k * 0.42 - 0.012], [0.78, 0.05, k * 0.42 + 0.012], SLAT, { bevel: 0.005 }); for (const k of [-1, 1]) s.box([k * 0.78 - 0.012, -0.09, -0.42], [k * 0.78 + 0.012, 0.05, 0.42], SLAT, { bevel: 0.005 }); bed(s, 1.53, 0.82, 0.02, 13, 2, 47); }, LEAN);
    s.at([p.x, STREET + 0.03, p.z], yaw, () => { for (const x of [-0.7, 0.7]) for (const k of [-1, 1]) s.box([x - 0.03, 0, k * 0.34 - 0.03], [x + 0.03, TOP - 0.08 + k * 0.07, k * 0.34 + 0.03], SLAT); s.box([-0.7, 0.24, -0.3], [0.7, 0.27, 0.3], SLAT);
      // shells in bowls on the board under it, where the bulb of the stall beside it still reaches
      for (let k = 0; k < 4; k++) { const x = -0.5 + k * 0.33; bowl(s, [x, 0.27, -0.12], 0.13, 0.1, plain(0.3, 0.31, 0.3), plain(0.12, 0.12, 0.12)); for (let j = 0; j < 9; j++) ball(s, [x + 0.07 * Math.sin(j * 2.4) * (j / 9 + 0.3), 0.355 + (j % 3) * 0.012, -0.12 + 0.07 * Math.cos(j * 2.4) * (j / 9 + 0.3)], 0.026, plain(0.58, 0.28, 0.14), 6, 0.6); } }); }
  // a cleat as long as an arm, for ships that no longer come
  const p = by(-93.1, BANK + 1.05), iron: Paint = { scan: 'metal-flaking', tint: [0.14, 0.14, 0.15], grime: 0.6, wet: 1 }; s.at([p.x, STREET + 0.03, p.z], over(-93.1) * RAD, () => { s.box([-0.34, 0, -0.15], [0.34, 0.07, 0.15], iron, { bevel: 0.02 }); for (const k of [-1, 1]) { s.tube([[k * 0.17, 0.05, 0], [k * 0.17, 0.3, 0]], 0.075, iron, 9); s.tube([[0, 0.31, 0], [k * 0.24, 0.32, 0], [k * 0.42, 0.37, 0], [k * 0.52, 0.46, 0]], 0.07, iron, 9, true); } });
}
/** what of it stands in his way */
export const caughtBlocks = (): { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }[] => LIES.map(([what, z, out, turn]) => { const p = by(z, out), high = what === 'crate' ? 0.17 : 0.42; return { x: p.x, y: STREET + high, z: p.z, hx: what === 'crate' ? 0.55 : 0.78, hy: high, hz: what === 'crate' ? 0.35 : 0.42, yaw: over(z) + turn / RAD }; });

// The two towers over the kit's fronts, up to their roofs: homes made by formula, with cages, balconies and washing built on (the towers
// kit, src/look/towers). One draw.
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { hourAt } from '../../look/light/hours';
import { HOMES, clothe, type P3, type Piece } from '../../look/towers/clothe';
import { hazed } from '../../look/towers/hazed';
import { KIT_TOP, TOWERS, type Tower } from './plan';
import { road } from './where';

const HUES: readonly P3[] = [[.46, .4, .3], [.44, .25, .18], [.3, .34, .3], [.42, .34, .26]];
/** the bodies over the kit's fronts, and what has been built on to them */
export function homesAbove(towers: readonly Tower[] = TOWERS, seed = 'west market'): { line: P3[]; all: Piece[] } {
  const line = [-34, -20, -8, 4, 16, 28, 40, 56, 72, 88, 100].map((s): P3 => { const r = road(s); return [r.x, 252, r.z]; });
  const own = towers.map((t, i): Piece => ({ x: t.x, y: (KIT_TOP - .6 + t.top) / 2, z: t.z, hx: t.hx, hy: (t.top - KIT_TOP + .6) / 2, hz: t.hz, yaw: -t.yaw * Math.PI / 180, kind: HOMES, hue: HUES[i % HUES.length]! }));
  return { line, all: [...own, ...clothe(own, line, { near: 60, reach: 160, clear: 5, up: 60, seed })] };
}
/** `clock`: whose sky lights them. Empty without a browser */
export async function above(clock = 18.6, towers: readonly Tower[] = TOWERS, seed = 'west market'): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return []; const { towers: mesh } = await import('../../look/towers/mesh'), { line, all } = homesAbove(towers, seed), h = hourAt(clock), k = 2 / Math.PI, v = (c: readonly number[], by: number) => uniform(new THREE.Vector3(c[0]! * by, c[1]! * by, c[2]! * by));
  const m = hazed(mesh(all, { line, place: (at, own) => own.add(at.xyz), far: (c) => c, air: { lit: uniform(.46), power: uniform(1), sky: v(h.sky, k), ground: v([1, .6, .34], .07), sun: v([0, 0, 0], 1), way: v([0, 1, 0], 1), rim: uniform(1e4) } })); m.name = `homes over ${seed}`; return [m];
}

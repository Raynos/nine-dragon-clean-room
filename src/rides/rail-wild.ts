// What grows and has been trodden on the rock of the valley (row K28): trees on the terraces, bushes on the ledges and in the clefts,
// and stairs cut to and fro up both cliffs, with a rail and lanterns. Nothing of it comes near the line. Everything in the line's metres.
//
// Cost: two draws: some 2,000 plants at 140 triangles, and the stairs. (The light is the valley's: train-valley.ts.)
import * as THREE from 'three/webgpu';
import { Rng, vnoise } from '../core/rng';
import type { Shape, V3 } from '../look/parts/shape';
import type { Block } from './cable-gorge';
import { LINE } from './line';

export interface Ground { step: number; n: number; x0: number; z0: number; heights: readonly number[] }
/** where the face of a cliff is, for a place across the line and a height */
export type Face = { out: 1 | -1; at: (z: number, y: number) => V3 };

/** One plant, a metre high: a trunk and three heaps of leaves. `aTint`: 0 bark, 1 leaves */
function plant(): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], leaf: number[] = [], heap = (x: number, y: number, z: number, r: number, seed: number): void => {
    const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const [X, Y, Z] = [a.getX(i), a.getY(i), a.getZ(i)], k = r * (0.72 + 0.55 * vnoise(X * 1.7 + seed, Y * 1.7 + Z * 2.3)); p.push(x + X * k, y + Y * k * 0.8, z + Z * k); n.push(X, Y, Z); leaf.push(1); } };
  heap(0, 0.72, 0, 0.3, 1); heap(0.2, 0.56, 0.08, 0.23, 5); heap(-0.16, 0.52, -0.12, 0.24, 9);
  for (let i = 0; i < 4; i++) { const [a, b] = [(i * Math.PI) / 2, ((i + 1) * Math.PI) / 2], at = (t: number, y: number, r: number): number[] => [Math.cos(t) * r, y, Math.sin(t) * r], quad = [at(a, -0.12, 0.04), at(a, 0.55, 0.022), at(b, 0.55, 0.022), at(a, -0.12, 0.04), at(b, 0.55, 0.022), at(b, -0.12, 0.04)]; for (const q of quad) { p.push(...q); n.push(q[0] * 20, 0, q[2] * 20); leaf.push(0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(leaf, 1)); g.setIndex(p.map((_, i) => i).slice(0, p.length / 3)); return g;
}

export function plants(ground: Ground, faces: readonly Face[], blocks: readonly Block[], material: THREE.Material): THREE.InstancedMesh {
  const { step, n, x0, z0, heights: h } = ground, rng = new Rng('wild'), r = (a: number, b: number): number => a + (b - a) * rng.next(), list: THREE.Matrix4[] = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  // (which houses stand over each cell: nothing grows through a floor)
  const over = new Map<number, Block[]>(), cell = (x: number, z: number): number => Math.floor((x - x0) / step) + n * Math.floor((z - z0) / step);
  for (const b of blocks) { const e = Math.hypot(b.hx, b.hz); if (e > 60) continue; for (let x = b.x - e; x <= b.x + e + step; x += step) for (let z = b.z - e; z <= b.z + e + step; z += step) { const k = cell(x, z), l = over.get(k); if (l) l.push(b); else over.set(k, [b]); } }
  const put = (x: number, y: number, z: number, tall: number): void => {
    if (Math.abs(z) < 11 + tall && y + tall > LINE.high - 6 && y - tall < LINE.high + 16) return;
    if (Math.abs(z) < 26 && x < LINE.flats + 4) return; if (over.get(cell(x, z))?.some((b) => Math.hypot(b.x - x, b.z - z) < Math.hypot(b.hx, b.hz) + 1.5 && b.y - b.hy < y + tall && b.y + b.hy > y)) return;
    list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, r(0, 6.3)).clone(), new THREE.Vector3(tall * r(0.85, 1.35), tall, tall * r(0.85, 1.35))));
  };
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const c = [h[j * n + i], h[j * n + i + 1], h[(j + 1) * n + i], h[(j + 1) * n + i + 1]], lo = Math.min(...c), hi = Math.max(...c), z = z0 + (j + 0.5) * step, x = x0 + (i + 0.5) * step; if (hi < 30 || hi > 340 || Math.abs(z) > 210 || (Math.abs(z) < 44 && (x < LINE.west + 4 || x > LINE.east - 4))) continue;
    const level = hi - lo < 4, near = Math.abs(z) < 120, grove = vnoise(x * 0.035 + 5, z * 0.035); // (they stand in groves, with bare ground between)
    for (let k = 0; k < (level ? (grove > 0.45 ? 2 : grove > 0.3 ? 1 : 0) : near ? 2 : 1); k++) { const u = rng.next(), v = rng.next(), y = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v; put(x0 + (i + u) * step, y - 0.4, z0 + (j + v) * step, level ? r(4, 9) : r(1.5, 3.8)); }
  }
  for (const f of faces) for (let k = 0; k < 260; k++) { const z = r(9, 62) * (rng.next() < 0.5 ? 1 : -1), y = r(125, 285), [x] = f.at(z, y); put(x + f.out * 0.2, y - 0.6, z, r(1.2, 3.4)); }
  const m = new THREE.InstancedMesh(plant(), material, list.length); list.forEach((a, i) => m.setMatrixAt(i, a)); m.frustumCulled = false; m.name = 'plants'; return m;
}

/** Stairs to and fro up a cliff: treads out of the rock, a rail, a lantern at each turn. Gives where the lanterns hang, and the way up */
export function stairs(b: Shape, faces: readonly Face[]): { lanterns: V3[]; way: V3[] } {
  const lanterns: V3[] = [], way: V3[] = [], stone = { scan: 'plain', tint: [0.27, 0.24, 0.2] as V3 }, wood = { scan: 'plain', tint: [0.1, 0.065, 0.04] as V3 };
  for (const f of faces) for (const [mid, half] of f.out > 0 ? [[36, 8], [-36, 8]] : [[24, 9], [-28, 10], [48, 8]]) for (let flight = 0, y = 128; y < 272; flight++) {
    const dir = flight % 2 ? -1 : 1, steps = 22, rise = 8.2;
    let was: V3 | null = null; for (let i = 0; i <= steps; i++) {
      const z = mid + dir * (i / steps - 0.5) * 2 * half, Y = y + (i / steps) * rise, [x] = f.at(z, Y), X = x + f.out * 0.75; b.box([X - 1.1, Y - 0.32, z - half / steps - 0.06], [X + 1.1, Y, z + half / steps + 0.06], stone); way.push([X, Y + 1.1, z]);
      if (i % 2 === 0) { const post: V3 = [X + f.out * 1.0, Y, z]; b.box([post[0] - 0.05, Y, z - 0.05], [post[0] + 0.05, Y + 1.05, z + 0.05], wood); if (was) b.tube([[was[0], was[1] + 1, was[2]], [post[0], Y + 1, z]], 0.035, wood, 4); was = post; }
    }
    { const z = mid + dir * half, Y = y + rise, [x] = f.at(z, Y), X = x + f.out * 0.75; b.box([X - 1.4, Y - 0.35, z - 1.4], [X + 1.6, Y, z + 1.4], stone); b.box([X + f.out * 1.2 - 0.06, Y, z - 0.06], [X + f.out * 1.2 + 0.06, Y + 2.6, z + 0.06], wood); lanterns.push([X + f.out * 1.2, Y + 2.7, z]); }
    y += rise;
  }
  return { lanterns, way };
}

// What makes mission 2's station lived in: tiles and pipes along its red walls with damp and torn posters, a floor that feet have worn, and Mrs Fong's
// corner with its second table. All of it is drawn into the station's own shape, but for the torn posters and the steam: one draw each.
import * as THREE from 'three/webgpu';
import { bakeNoise } from '../../look/noise';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { type Steam, steamMesh } from '../../look/parts/steam';
import { can, wire } from '../../look/things/make';

type Wall = 'west' | 'east' | 'back';
const LENGTH: Readonly<Record<Wall, readonly [number, number]>> = { west: [0, 12], east: [0, 12], back: [-13, 13] };
/** a point on a wall: so far along it (z, or x at the back), so high, and so far before it (m) */
const on = (w: Wall, along: number, y: number, off: number): V3 => (w === 'west' ? [-13 + off, y, along] : w === 'east' ? [13 - off, y, along] : [along, y, 12 - off]);
const OUT: Readonly<Record<Wall, V3>> = { west: [1, 0, 0], east: [-1, 0, 0], back: [0, 0, -1] };
/** a flat piece of a wall, seen from the hall */
function flat(s: Shape, w: Wall, from: readonly [number, number], to: readonly [number, number], y0: number, y1: number, off: number, paint: Paint): void {
  // (from, to: where it begins and ends below and above)
  const [a, b] = w === 'east' ? [from, to] : [to, from], p = [on(w, a[0], y0, off), on(w, b[0], y0, off), on(w, b[1], y1, off), on(w, a[1], y1, off)] as const;
  s.quad(p[0], p[1], p[2], p[3], paint, { normal: OUT[w], u0: a[0], v0: y0 });
}
const rnd = (a: number, b: number): number => { const v = Math.sin(a * 91.7 + b * 47.3) * 24634.6345; return v - Math.floor(v); };
/** soft hills between whole metres, 0 to 1 */
const hills = (x: number, z: number): number => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (rnd(i, j) * (1 - a) + rnd(i + 1, j) * a) * (1 - b) + (rnd(i, j + 1) * (1 - a) + rnd(i + 1, j + 1) * a) * b; };

const TILE: Paint = { scan: 'tile-white', tint: [0.15, 0.3, 0.26], grime: 0.65, wet: 0.35 }, CAP: Paint = { scan: 'wood-dark', tint: [0.9, 0.7, 0.5], grime: 0.7 }, FOOT: Paint = { scan: 'concrete-dark', grime: 1, wet: 0.4 };
const POST: Paint = { scan: 'wood-dark', tint: [1.1, 0.42, 0.34], grime: 0.8 }, PIPE: Paint = { scan: 'metal-green', tint: [1.6, 1.5, 1.2], grime: 0.8, wet: 0.3 }, RUST: Paint = { scan: 'metal-flaking', grime: 0.9, wet: 0.2 };
/** how high the tiles go (m) */
const DADO = 1.2;
const PILLARS: Readonly<Record<Wall, readonly number[]>> = { west: [2.7, 8.75], east: [3.2, 7.6, 11.3], back: [-9.5, -5.2, 0.6, 5.2, 11.5] };
/** where water has come through: along the wall, how wide and how far down (m) */
const DAMP: Readonly<Record<Wall, readonly (readonly [number, number, number])[]>> = { west: [[1.4, 1, 2.6], [9.9, 1.3, 3.4]], east: [[5.4, 0.9, 2], [11.8, 0.5, 3.8]], back: [[-12.2, 0.9, 3.6], [-6.6, 1.2, 2.8], [-4, 0.6, 2], [1.4, 0.5, 3.3], [9.6, 1, 2.4]] };
export function walls(s: Shape, high: number): void {
  for (const w of ['west', 'east', 'back'] as const) {
    const [a, b] = LENGTH[w], box = (from: number, to: number, y0: number, y1: number, deep: number, paint: Paint, bevel = 0): void => { const p = on(w, from, y0, 0), q = on(w, to, y1, deep); s.box([Math.min(p[0], q[0]), y0, Math.min(p[2], q[2])], [Math.max(p[0], q[0]), y1, Math.max(p[2], q[2])], paint, bevel ? { bevel } : {}); };
    box(a, b, 0, DADO, 0.03, TILE); box(a, b, DADO, DADO + 0.09, 0.06, CAP, 0.015); box(a, b, 0, 0.14, 0.05, FOOT);
    for (const at of PILLARS[w]) { box(at - 0.17, at + 0.17, 0, high, 0.11, POST, 0.02); box(at - 0.23, at + 0.23, 0, 0.3, 0.15, FOOT, 0.02); }
    // two pipes and a bundle of cables under the ceiling
    const line = (y: number, off: number): V3[] => [on(w, a, y, off), on(w, (a + b) / 2, y, off), on(w, b, y, off)];
    s.tube(line(6.55, 0.2), 0.075, PIPE, 10); s.tube(line(6.3, 0.17), 0.04, RUST, 8); for (let t = a + 0.8; t < b; t += 2.1) box(t - 0.025, t + 0.025, 6.2, 6.68, 0.3, RUST);
    const holds = [a, ...PILLARS[w], b]; for (let i = 1; i < holds.length; i++) for (const k of [0, 1, 2]) wire(s, on(w, holds[i - 1], 6.08 - k * 0.05, 0.13), on(w, holds[i], 6.08 - k * 0.05, 0.13), 0.07 + 0.07 * rnd(i, k), 0.012);
    // damp: it comes from the pipes and runs down in tongues, darker in the middle
    for (const [at, wide, down] of DAMP[w]) for (const [k, dark] of [[1, 0.72], [0.62, 0.5]] as const) for (let i = 0, n = 5; i < n; i++) {
      const c = at + ((i + 0.5) / n - 0.5) * wide * k, half = (wide * k) / n / 2, end = 6.2 - down * k * (0.55 + 0.45 * rnd(at + i, w.length)), paint: Paint = { scan: 'plaster-pink', tint: [0.95 * dark, 0.42 * dark, 0.36 * dark], grime: 1, wet: 0.75 };
      flat(s, w, [c - half * 0.35, c - half * 1.02], [c + half * 0.35, c + half * 1.02], end, 6.2, k === 1 ? 0.004 : 0.007, paint);
    }
  }
  // the pipe comes down in the corner by the news stand and by Mrs Fong
  s.tube([[-12.8, 6.55, 11.8], [-12.8, 0.1, 11.8]], 0.075, PIPE, 10); s.tube([[12.8, 6.55, 11.8], [12.8, 0.1, 11.8]], 0.075, PIPE, 10);
}

/** The side of the stair to the bridge, seen from the hall: tiles as high as it is there, and a rail of wood on them */
export function sideOf(s: Shape, steps: readonly { x: number; y: number; z: number; hx: number; hy: number; hz: number }[]): void {
  for (const b of steps) { const z = b.z + b.hz, x0 = b.x - b.hx, x1 = b.x + b.hx, top = Math.min(DADO, b.y + b.hy - 0.05); if (top < 0.1) continue; s.box([x0, 0, z], [x1, top, z + 0.03], TILE); s.box([x0, 0, z], [x1, Math.min(top, 0.14), z + 0.05], FOOT); if (top === DADO) s.box([x0, DADO, z], [x1, DADO + 0.09, z + 0.06], CAP); }
}

/** The floor as feet have left it: a paler way from the stair to her table, dark corners, and water that stands along the platform's edge */
export function floor(s: Shape): void {
  const X0 = -12.95, X1 = 12.95, Z0 = 0.32, Z1 = 11.95, NX = 78, NZ = 36, at: number[][] = [];
  for (let j = 0; j <= NZ; j++) { at.push([]); for (let i = 0; i <= NX; i++) {
    const x = X0 + ((X1 - X0) * i) / NX, z = Z0 + ((Z1 - Z0) * j) / NZ, way = Math.exp(-(((z - 5.4 - 0.5 * Math.sin(x * 0.35)) / 1.35) ** 2)), edge = Math.min(1, Math.max(0, (2.6 - z) / 1.6)), pool = Math.min(1, Math.max(0, (hills(x * 0.62 + 9, z * 1.1) - 0.46) * 5)) * edge, patch = hills(x * 0.8, z * 0.8);
    const light = (0.6 + 0.4 * patch + 1.05 * way) * (1 - 0.5 * pool), warm = 1 + 0.14 * way;
    at[j].push(s.point([x, 0.006, z], [0, 1, 0], x, -z, { scan: 'paving-granite', tint: [light * warm, light * 1.02, light / warm], grime: 0.75 - 0.5 * way, wet: Math.min(1, 0.25 + 0.2 * patch + pool) }));
  } }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = at[j][i], b = at[j][i + 1], c = at[j + 1][i + 1], d = at[j + 1][i]; s.tri(a, d, c); s.tri(a, c, b); }
  // the yellow line, trodden: some of it is gone
  for (let x = -13; x < 13; x += 0.5) for (const [z0, z1] of [[0.02, 0.16], [0.16, 0.3]]) { const r = rnd(x, z0), k = 0.55 + 0.55 * rnd(x, 7 + z0); if (r > 0.12) s.box([x, 0, z0], [x + 0.5, 0.012, z1], { scan: 'paving-slabs', tint: [1.5 * k, 1.02 * k, 0.26 * k], grime: 1, wet: 0.3 }); }
}

/** A string of bulbs that sags between two points: a glow each, and one lamp for all of them */
export function bulbs(s: Shape, a: V3, b: V3, sag: number, power: number): void {
  wire(s, a, b, sag, 0.008); const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(3, Math.round(long / 0.55));
  for (let i = 1; i < n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), z = a[2] + (b[2] - a[2]) * t; can(s, [x, y - 0.05, z], 0.016, 0.05, { scan: 'plain', tint: [0.02, 0.02, 0.02] }, 6); can(s, [x, y - 0.115, z], 0.03, 0.065, { scan: 'plain', tint: [1, 0.7, 0.36], glow: 0.55 }, 8); }
  s.lamp({ at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag - 0.2, (a[2] + b[2]) / 2], colour: [1, 0.72, 0.42], power, reach: 5, kind: 'lamp' });
}
/** steam over her pots. Whoever draws the place moves its clock on */
export function steams(all: readonly Steam[], s: Shape): { mesh: THREE.Mesh; tick(dt: number): void } { const { mesh, time } = steamMesh(all, s.lamps, bakeNoise()); return { mesh, tick(dt) { time.value += dt; } }; }

/** Old posters, half torn off: what is left of each has an edge of its own, and the paper has gone brown */
export async function torn(url: string, all: readonly { wall: Wall; along: number; y: number; tilt: number }[]): Promise<THREE.Mesh> {
  const map = await new THREE.TextureLoader().loadAsync(url); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const place: number[] = [], uv: number[] = [], normal: number[] = [], index: number[] = [], W = 0.8, H = 1.2;
  all.forEach(({ wall, along, y, tilt }, k) => {
    // strips from the top: each ends where it was torn
    const n = 9, c = Math.cos(tilt), q = Math.sin(tilt), left = rnd(k, 3) > 0.5; for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n, keep = (u: number): number => { const t = left ? u : 1 - u; return Math.min(0.97, Math.max(0, 0.95 * t ** 0.7 + 0.22 * (rnd(k * 13 + Math.round(u * n), 5) - 0.5))); }, first = place.length / 3;
      for (const [u, v] of [[u0, keep(u0)], [u1, keep(u1)], [u1, 1], [u0, 1]]) { const h = (u - 0.5) * W, w = (v - 0.5) * H, a = h * c - w * q, b = h * q + w * c; place.push(...on(wall, along + (wall === 'east' ? a : -a), y + b, 0.018)); uv.push(u, v); normal.push(...OUT[wall]); }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ map, color: 0x8d7a5e, alphaTest: 0.5, roughness: 0.95, metalness: 0, side: THREE.DoubleSide })); mesh.receiveShadow = true; mesh.name = 'torn posters'; return mesh;
}

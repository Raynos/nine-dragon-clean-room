// Paving with nothing under it: a floor that a district draws, level with one he walks on and close beside it, and he falls through (the Black Streets had eight).
// tests/zone/rails-hold.test.ts asks it of every district; tools/zone/rails.mjs --floors lists the places. It looks at the shapes a look gives, whether its
// shapes.ts made them or its look.ts, and at nothing else: what the city draws itself, and single things put there later, it doesn't know.
import type * as THREE from 'three/webgpu';
import type { Vec } from '../../src/core/hook';
import type { Place } from '../../src/core/place';
import type { TileNav } from '../../src/ways/nav';
import type { Box, Card, Looks } from '../../src/zone/city/district';

/** m: how finely it looks, how far from a floor he walks on, how far off its height, how deep a fall counts, and the room his body needs beside him */
const STEP = .25, BESIDE = 1.5, LEVEL = .15, FALL = .6, BODY = .3, /** the half of it that must hang over nothing: what a floor's drawn lip lacks */ ROOM = .3;
/** m2, the smallest hole that is told */
const LEAST = .25;
export interface Hole { /** m2 */ size: number; /** a point of it, near its middle */ at: Vec; /** m, along x and z */ wide: number; deep: number }
export interface Floors { /** so many points of drawn floor lie level with one he walks on; 0: nothing could be judged */ level: number; /** m2 of such holes by floors he does not get to on foot */ away: number; holes: Hole[] }
interface Built { triangles: number; build(): THREE.BufferGeometry }

/** one point for each STEP of what looks up, x, y, z after one another, in the city's metres */
export function drawnFloors({ look, at = { x: 0, y: 0, z: 0 } }: Pick<Looks, 'look' | 'at'>): Float32Array {
  const all = new Map<string, readonly [number, number, number]>(), { shapes = {}, wet, rock } = (look ?? {}) as { shapes?: Readonly<Record<string, Built>>; wet?: Built; rock?: Built };
  for (const shape of [...Object.values(shapes), wet, rock]) {
    if (!shape?.triangles || !shape.build) continue; const g = shape.build(), p = g.attributes.position!, index = g.index; if (!index) continue;
    const point = (i: number): readonly [number, number, number] => { const n = index.getX(i); return [p.getX(n) + at.x, p.getY(n) + at.y, p.getZ(n) + at.z]; };
    for (let i = 0; i < index.count; i += 3) {
      const a = point(i), b = point(i + 1), c = point(i + 2), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], ny = uz * vx - ux * vz, size = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx);
      const det = ux * vz - uz * vx; if (!size || ny / size < .9 || Math.abs(det) < 1e-9) continue; const lo = (k: 0 | 2): number => Math.ceil(Math.min(a[k], b[k], c[k]) / STEP), hi = (k: 0 | 2): number => Math.floor(Math.max(a[k], b[k], c[k]) / STEP);
      for (let ix = lo(0); ix <= hi(0); ix++) for (let iz = lo(2); iz <= hi(2); iz++) {
        const x = ix * STEP - a[0], z = iz * STEP - a[2], s = (x * vz - z * vx) / det, t = (ux * z - uz * x) / det; if (s < 0 || t < 0 || s + t > 1) continue;
        const y = a[1] + s * uy + t * vy; all.set(`${ix},${Math.round(y / LEVEL)},${iz}`, [ix * STEP, y, iz * STEP]);
      }
    }
  }
  return Float32Array.from([...all.values()].flat());
}
/** those that hang together, each a hole */
function together(points: readonly (readonly [number, number, number])[]): Hole[] {
  const key = (x: number, y: number, z: number): string => `${Math.round(x / STEP)},${Math.round(y)},${Math.round(z / STEP)}`, left = new Map(points.map((q) => [key(...q), q])), out: Hole[] = [];
  for (const [k, first] of left) {
    if (!left.delete(k)) continue; const one = [first], next = [first];
    while (next.length) { const [x, y, z] = next.pop()!; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const n = key(x + a * STEP, y, z + b * STEP), q = left.get(n); if (q) { left.delete(n); one.push(q); next.push(q); } } }
    const size = one.length * STEP * STEP; if (size < LEAST) continue; const mid = (i: number): number => one.reduce((n, q) => n + q[i]!, 0) / one.length, off = (q: readonly number[]): number => Math.hypot(q[0]! - mid(0), q[2]! - mid(2)), near = one.reduce((a, b) => (off(b) < off(a) ? b : a)), side = (i: number): number => Math.max(...one.map((q) => q[i]!)) - Math.min(...one.map((q) => q[i]!)) + STEP;
    // (a strip one step wide is no floor: a rope of 3 cm that lay on the grid's line, z -166, was told as a floor of 0.3 m2 on the Kite Roofs)
    if (Math.min(side(0), side(2)) <= STEP) continue;
    out.push({ size, at: { x: near[0], y: near[1], z: near[2] }, wide: side(0), deep: side(2) });
  }
  return out.sort((a, b) => b.size - a.size);
}
/** `points`: drawnFloors of that district; `from`: places he is known to stand at; `within`: where the test has a city round it */
export function floorsIn(points: Float32Array, { phys }: Place, nav: TileNav, from: readonly Vec[], within: readonly Box[]): Floors {
  const his = new Set<number>(), todo = from.map((p) => nav.nearestId(p, BESIDE)).filter((f) => f >= 0); for (const f of todo) his.add(f);
  while (todo.length) for (const g of [...nav.beside(todo.pop()!)]) if (g >= 0 && !his.has(g)) { his.add(g); todo.push(g); }
  let level = 0, away = 0; const bare: [number, number, number][] = [];
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i]!, y = points[i + 1]!, z = points[i + 2]!; if (!within.some(({ min, max }) => x > min.x && x < max.x && y > min.y && y < max.y && z > min.z && z < max.z)) continue; const n = nav.nearestId({ x, y, z }, BESIDE); if (n < 0) continue; const f = nav.point(n); if (Math.abs(f.y - y) > LEVEL || Math.hypot(f.x - x, f.z - z) > BESIDE) continue; level++;
    if (([[0, 0], [ROOM, 0], [-ROOM, 0], [0, ROOM], [0, -ROOM]] as const).some(([dx, dz]) => phys.cast(x + dx, y + .9, z + dz, 0, -1, 0, .9 + FALL)) || ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dz]) => phys.cast(x, y + .9, z, dx, 0, dz, BODY))) continue;
    if (his.has(n)) bare.push([x, y, z]); else away += STEP * STEP;
  }
  return { level, away, holes: together(bare) };
}
export const spotsOf = (card: Card): Vec[] => Object.values(card.spots).map((s) => s.at);

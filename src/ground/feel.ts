// Feels the floors out of a hand-built city's colliders, for flat-nav.ts. It runs when the site is built and in tests,
// never on the page. Only ground somebody can get to is kept: from where the hero starts, by walking, stepping off
// edges and throwing the hook. The rest is the roofs of buildings nobody stands on. ('all' keeps those as well: src/ways.)
import RAPIER from '@dimforge/rapier3d-compat';
import type { Anchor, Vec } from '../core/hook';
import { G_PLATFORM, G_WORLD, groups, type Physics } from '../core/physics';
import { M } from '../metrics';
import { DIRS, floorAt, MAX_FALL, PITCH, sides, STEP, type FlatData } from './flat-nav';

const NO_TURN = { x: 0, y: 0, z: 0, w: 1 };
/** m: how wide a crack between two floors may be that he walks over without noticing, his foot being round; and how much higher or lower its other side may lie */
const CRACK = 0.36, LEVEL = 0.12, ACROSS = [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]] as const;

/** A flight of stairs so narrow that he only fits on its middle, where that lies between two lines of the grid: inside this box the floors are felt so far beside their line (m, less than half its pitch) */
export interface Lane { min: Vec; max: Vec; dx: number; dz: number }
/** the lane of a flight that runs along z at that x, from y0 to y1; none where the grid's own line lies well enough on it */
export const laneAt = (x: number, z0: number, z1: number, y0: number, y1: number): Lane[] => { const line = Math.round(x / PITCH) * PITCH; return Math.abs(x - line) < 0.12 ? [] : [{ min: { x: line - 0.01, y: Math.min(y0, y1) - 0.3, z: Math.min(z0, z1) }, max: { x: line + 0.01, y: Math.max(y0, y1) + 0.3, z: Math.max(z0, z1) }, dx: x - line, dz: 0 }]; };
/** the lanes of a flight that runs askew to the grid, from `a` to `b`: every column near its middle is felt on that middle, so many of them that one gets from each to the next without a corner */
export const laneAlong = (a: readonly [number, number, number], b: readonly [number, number, number]): Lane[] => {
  const ux = b[0] - a[0], uz = b[2] - a[2], long = Math.hypot(ux, uz), out: Lane[] = [], low = (p: number, q: number): number => Math.floor(Math.min(p, q) / PITCH) - 1, high = (p: number, q: number): number => Math.ceil(Math.max(p, q) / PITCH) + 1;
  for (let i = low(a[0], b[0]); i <= high(a[0], b[0]); i++) for (let k = low(a[2], b[2]); k <= high(a[2], b[2]); k++) {
    const x = i * PITCH, z = k * PITCH, t = ((x - a[0]) * ux + (z - a[2]) * uz) / long ** 2, dx = a[0] + ux * t - x, dz = a[2] + uz * t - z, y = a[1] + (b[1] - a[1]) * t;
    if (t >= 0 && t <= 1 && Math.hypot(dx, dz) <= 0.7 * PITCH) out.push({ min: { x: x - 0.01, y: y - 0.6, z: z - 0.01 }, max: { x: x + 0.01, y: y + 0.6, z: z + 0.01 }, dx, dz });
  }
  return out;
};
export function feel(phys: Physics, box: { min: Vec; max: Vec }, starts: readonly Vec[] | 'all', anchors: readonly Anchor[], lanes: readonly Lane[] = []): FlatData {
  const { min, max } = box, nx = Math.floor((max.x - min.x) / PITCH) + 1, nz = Math.floor((max.z - min.z) / PITCH) + 1;
  const body = new RAPIER.Capsule(0.32, M.bodyRadius - 0.02), solid = groups(0xffff, G_WORLD | G_PLATFORM), flat = Math.cos(((M.slopeClimb - 8) * Math.PI) / 180);
  // room to stand: from a step's height up, so the next stair is not a wall
  const room = (x: number, y: number, z: number): boolean => !phys.world.intersectionWithShape({ x, y: y + M.stepHeight + 0.62, z }, NO_TURN, body, undefined, solid);
  // floor all round the feet: the very edge of a deck is no place to send anybody
  // (or a crack, and the floor goes on behind it. Between the main tower's stair and the streets round The Well one runs at the foot and at the head: the stair was an island, and on it the arrow lay 9 m under him, 25 December 2026)
  const ground = (x: number, y: number, z: number): number | null => { const h = phys.cast(x, y + M.stepHeight + 0.1, z, 0, -1, 0, 2 * M.stepHeight + 0.2) ?? phys.below(x, y + M.stepHeight + 0.1, z, 2 * M.stepHeight + 0.2); return h ? y + M.stepHeight + 0.1 - h.t : null; };
  const level = (x: number, y: number, z: number): boolean => { const g = ground(x, y, z); return g !== null && Math.abs(g - y) <= LEVEL; };
  /** it lies in a crack: on two sides of it, right across from each other, the floor goes on */
  const edge = (x: number, y: number, z: number, a: number, b: number): number => { for (let d = 0.02; d < CRACK; d += 0.03) if (level(x + a * d, y, z + b * d)) return d; return Infinity; };
  const bridged = (x: number, y: number, z: number): boolean => ACROSS.some(([a, b]) => { const d = edge(x, y, z, a, b); return d < CRACK && d + edge(x, y, z, -a, -b) <= CRACK; });
  const footing = (x: number, y: number, z: number): boolean => [[0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]].every(([a, b]) => ground(x + a, y, z + b) !== null || bridged(x + a, y, z + b));
  // columns that stand on the side of an upright box, where a ray can fall between it and the next (Physics.below). Only they look twice
  const onSide = new Uint8Array(nx * nz), line = (v: number, from: number): number => { const i = Math.round((v - from) / PITCH); return Math.abs(from + i * PITCH - v) < 0.002 ? i : -1; };
  phys.world.forEachCollider((c) => {
    const q = c.rotation(); if (!(c.shape instanceof RAPIER.Cuboid) || Math.abs(q.w) < 1 - 1e-9) return;
    const p = c.translation(), e = c.shape.halfExtents, i0 = Math.max(0, Math.ceil((p.x - e.x - min.x) / PITCH - 0.01)), i1 = Math.min(nx - 1, Math.floor((p.x + e.x - min.x) / PITCH + 0.01));
    const k0 = Math.max(0, Math.ceil((p.z - e.z - min.z) / PITCH - 0.01)), k1 = Math.min(nz - 1, Math.floor((p.z + e.z - min.z) / PITCH + 0.01));
    for (const i of [line(p.x - e.x, min.x), line(p.x + e.x, min.x)]) if (i >= 0 && i < nx) for (let k = k0; k <= k1; k++) onSide[k * nx + i] = 1;
    for (const k of [line(p.z - e.z, min.z), line(p.z + e.z, min.z)]) if (k >= 0 && k < nz) for (let i = i0; i <= i1; i++) onSide[k * nx + i] = 1;
  });
  const first = new Uint32Array(nx * nz + 1); let ys: number[] = [], col: number[] = [];
  for (let c = 0; c < nx * nz; c++) {
    const x = min.x + (c % nx) * PITCH, z = min.z + Math.floor(c / nx) * PITCH;
    for (let y = max.y; y > min.y;) {
      const h = onSide[c] ? phys.below(x, y, z, y - min.y) : phys.cast(x, y, z, 0, -1, 0, y - min.y);
      if (!h) break;
      if (h.t > 1e-4) { y -= h.t; if (h.ny >= flat && room(x, y, z) && footing(x, y, z)) { ys.push(y); col.push(c); } }
      y -= 0.2; // on down through what was hit
    }
    const its = lanes.filter((l) => x >= l.min.x && x <= l.max.x && z >= l.min.z && z <= l.max.z);
    if (its.length) {
      const own = ys.splice(first[c]).filter((y) => !its.some((l) => y >= l.min.y && y <= l.max.y)); col.length = first[c];
      for (const l of its) for (let y = l.max.y; y > l.min.y;) { const h = phys.cast(x + l.dx, y, z + l.dz, 0, -1, 0, y - l.min.y); if (!h) break; if (h.t > 1e-4) { y -= h.t; if (h.ny >= flat && room(x + l.dx, y, z + l.dz) && footing(x + l.dx, y, z + l.dz)) own.push(y); } y -= 0.2; }
      for (const y of own.sort((a, b) => b - a)) { ys.push(y); col.push(c); }
    }
    first[c + 1] = ys.length;
  }
  // columns whose own ray falls into such a crack: their floor is that of its two sides
  const over = new Map<number, number[]>();
  for (let c = 0; c < nx * nz; c++) {
    const i = c % nx, k = Math.floor(c / nx); if (!i || !k || i === nx - 1 || k === nz - 1) continue; const x = min.x + i * PITCH, z = min.z + k * PITCH, own = ys.slice(first[c], first[c + 1]);
    for (const [dx, dz] of [[1, 0], [0, 1], [1, 1], [1, -1]] as const) {
      const a = c - dx - dz * nx, b = c + dx + dz * nx;
      for (let m = first[a]; m < first[a + 1]; m++) for (let n = first[b]; n < first[b + 1]; n++) {
        if (Math.abs(ys[m] - ys[n]) > LEVEL) continue; const y = (ys[m] + ys[n]) / 2; if (own.some((q) => Math.abs(q - y) < 0.3)) continue;
        if (bridged(x, y, z) && room(x, y, z) && footing(x, y, z)) { own.push(y); const its = over.get(c); if (its) its.push(y); else over.set(c, [y]); }
      }
    }
  }
  if (over.size) {
    const was = ys, from = first.slice(); ys = []; col = [];
    for (let c = 0; c < nx * nz; c++) { const more = over.get(c), its = was.slice(from[c], from[c + 1]); for (const y of more ? [...its, ...more].sort((a, b) => b - a) : its) { ys.push(y); col.push(c); } first[c + 1] = ys.length; }
  }
  const all: FlatData = { min, nx, nz, first, y: Float32Array.from(ys), drops: new Uint32Array(0) }, n = ys.length, side = sides(all, Uint32Array.from(col));
  const drops: number[] = [];
  for (let a = 0; a < n; a++) for (let s = 0; s < 4; s++) {
    if (side[a * 8 + s] >= 0) continue;
    // off the edge: clear air beside it, and a floor not too far down
    const [dx, dz] = DIRS[s], x = min.x + (col[a] % nx) * PITCH, z = min.z + Math.floor(col[a] / nx) * PITCH, y = ys[a];
    if (!room(x + dx * PITCH, y, z + dz * PITCH)) continue;
    for (const far of [2, 3]) {
      const i = (col[a] % nx) + dx * far, k = Math.floor(col[a] / nx) + dz * far, fx = min.x + i * PITCH, fz = min.z + k * PITCH;
      if (i < 0 || k < 0 || i >= nx || k >= nz || !room(fx, y, fz)) continue;
      let b = first[k * nx + i]; while (b < first[k * nx + i + 1] && ys[b] >= y - STEP) b++;
      if (b === first[k * nx + i + 1] || y - ys[b] > MAX_FALL) continue;
      // A walking drop has to open beside his foot. On an oblique landing the
      // first ray can miss the seam, the last ray sees a lower flight, yet
      // part of the stride still crosses the upper slab. For a descent of
      // more than two vertical samples he must fit in the gap one column
      // before landing. A shallower step can run past the corner.
      if (far === 3 && y - ys[b] > 2 * 1.2 && !room(fx - dx * PITCH, y - 1.2, fz - dz * PITCH)) continue;
      // nothing solid on the way (a floor nobody fits on, because a stool is there, is still a floor), and room for all of him
      // (the gap between two flights of a stair is too narrow to fall through)
      const land = phys.below(fx, y + 0.1, fz, MAX_FALL + 0.2);
      let clear = !!land && Math.abs(y + 0.1 - land.t - ys[b]) < 0.05;
      for (let h = y - 1.2; clear && h > ys[b]; h -= 1.2) clear = room(fx, h, fz);
      if (clear) { drops.push(a, b); break; }
    }
  }
  if (starts === 'all') return { ...all, drops: Uint32Array.from(drops) };
  // ---- what can be got to
  const near = (p: Vec, r = 2.5): number => {
    const i0 = Math.round((p.x - min.x) / PITCH), k0 = Math.round((p.z - min.z) / PITCH), w = Math.ceil(r / PITCH);
    let best = -1, bd = r;
    for (let k = k0 - w; k <= k0 + w; k++) for (let i = i0 - w; i <= i0 + w; i++) { const f = floorAt(all, i, k, p.y, r); if (f < 0) continue; const e = Math.hypot(min.x + i * PITCH - p.x, ys[f] - p.y, min.z + k * PITCH - p.z); if (e < bd) { bd = e; best = f; } }
    return best;
  };
  const down = new Map<number, number[]>();
  for (let i = 0; i < drops.length; i += 2) { const l = down.get(drops[i]); if (l) l.push(drops[i + 1]); else down.set(drops[i], [drops[i + 1]]); }
  const keep = new Uint8Array(n), queue: number[] = [];
  const take = (f: number): void => { if (f >= 0 && !keep[f]) { keep[f] = 1; queue.push(f); } };
  for (const s of starts) { const f = near(s, 0.8); if (f < 0) throw new Error(`nobody can stand at ${s.x}, ${s.y}, ${s.z}`); take(f); }
  for (const a of anchors) take(near(a.land));
  for (const a of queue) { for (let s = 0; s < 8; s++) take(side[a * 8 + s]); for (const b of down.get(a) ?? []) take(b); }
  const id = new Int32Array(n).fill(-1), y: number[] = [], start = new Uint32Array(nx * nz + 1);
  for (let c = 0; c < nx * nz; c++) { for (let a = first[c]; a < first[c + 1]; a++) if (keep[a]) { id[a] = y.length; y.push(ys[a]); } start[c + 1] = y.length; }
  const kept: number[] = [];
  for (let i = 0; i < drops.length; i += 2) if (keep[drops[i]]) kept.push(id[drops[i]], id[drops[i + 1]]);
  return { min, nx, nz, first: start, y: Float32Array.from(y), drops: Uint32Array.from(kept) };
}

/** Sight in the generated city: a ray through the columns, against walls, paving, decks and hung pieces. */
import { inPoly } from '../city/geom';
import type { Prism, Vec3 } from '../city/types';
import { colOf, Columns, corner, DECK, inCube, LAYERS, STOREY } from './columns';
import type { Piece } from './kit';

export interface Seen { readonly t: number; readonly by: 'sky' | 'wall' | 'paving' | 'piece' | null }

export class Sight {
  private readonly near = new Map<number, Piece[]>();
  constructor(readonly columns: Columns, pieces: readonly Piece[] = []) {
    for (const p of pieces) {
      const r = p.length / 2 + 1;
      for (let i = colOf(p.x - r) >> 2; i <= colOf(p.x + r) >> 2; i++) for (let j = colOf(p.z - r) >> 2; j <= colOf(p.z + r) >> 2; j++) {
        const k = i * 256 + j, l = this.near.get(k);
        if (l) l.push(p); else this.near.set(k, [p]);
      }
    }
  }

  /** The first thing along a unit direction. Out of the cube or over every roof is sky. */
  ray(from: Vec3, d: Vec3, max = 900): Seen {
    const c = this.columns;
    let i = colOf(from[0]), j = colOf(from[2]), t = 0;
    const si = d[0] > 0 ? 1 : -1, sj = d[2] > 0 ? 1 : -1;
    const next = (v: number, n: number, k: number): number => (Math.abs(d[k]) < 1e-9 ? Infinity : (corner(n + (d[k] > 0 ? 1 : 0)) - v) / d[k]);
    while (t < max) {
      const tx = next(from[0], i, 0), tz = next(from[2], j, 2), out = Math.min(tx, tz, max);
      if (!inCube(from[0] + d[0] * (t + out) / 2, from[2] + d[2] * (t + out) / 2)) return { t, by: 'sky' };
      const col = c.at(i, j), ya = from[1] + d[1] * t, yb = from[1] + d[1] * out;
      let hit = Infinity, by: Seen['by'] = null;
      // storeys passed in this column
      const step = yb >= ya ? 1 : -1;
      for (let k = Math.floor(ya / STOREY), end = Math.floor(yb / STOREY); ; k += step) {
        if (k >= LAYERS) return { t, by: 'sky' };
        if (k < 0 || !col.open[k]) { const edge = step > 0 ? k * STOREY : (k + 1) * STOREY; hit = Math.max(t, Math.abs(d[1]) < 1e-9 ? t : (edge - from[1]) / d[1]); by = 'wall'; break; }
        if (k === end) break;
      }
      const lo = Math.min(ya, yb), hi = Math.max(ya, yb);
      for (const f of col.floors) {
        if (f.kind === 'ledge' || f.kind === 'slot') continue;
        const foot = f.ground ? Math.floor(f.y / STOREY) * STOREY : f.y - DECK;
        if (hi < foot || lo > f.y) continue;
        const at = ya > f.y ? (f.y - from[1]) / d[1] : ya < foot ? (foot - from[1]) / d[1] : t;
        if (at < hit) { hit = at; by = 'paving'; }
      }
      for (const p of this.near.get((i >> 2) * 256 + (j >> 2)) ?? []) {
        if (p.y < lo - 0.1 || p.y - p.thick > hi + 0.1) continue;
        const tp = Math.abs(d[1]) < 1e-6 ? t : Math.max(t, Math.min(out, (p.y - p.thick / 2 - from[1]) / d[1]));
        const x = from[0] + d[0] * tp - p.x, z = from[2] + d[2] * tp - p.z, u = x * p.ax + z * p.az, v = -x * p.az + z * p.ax;
        if (Math.abs(u) < p.length / 2 && Math.abs(v) < p.width / 2 && tp < hit) { hit = tp; by = 'piece'; }
      }
      if (hit <= max && by) return { t: hit, by };
      if (out >= max) break;
      t = out;
      if (tx <= tz) i += si; else j += sj;
    }
    return { t: max, by: null };
  }

  /** Nothing between two points, but for the last metre. */
  clear(a: Vec3, b: Vec3): boolean {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const s = this.ray(a, [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], l);
    return s.t >= l - 1;
  }

  /** How much of the dome over the horizon an opening shows as sky from an eye, 0 to 1. */
  opening(eye: Vec3, top: { readonly y: number; readonly poly: Prism['poly'] }, grid = 2.5): number {
    const xs = top.poly.map((p) => p[0]), zs = top.poly.map((p) => p[1]);
    let sum = 0;
    for (let x = Math.min(...xs) + grid / 2; x < Math.max(...xs); x += grid) for (let z = Math.min(...zs) + grid / 2; z < Math.max(...zs); z += grid) {
      if (!inPoly(top.poly, x, z)) continue;
      const dx = x - eye[0], dy = top.y - eye[1], dz = z - eye[2], l = Math.hypot(dx, dy, dz);
      if (dy > 0 && this.ray(eye, [dx / l, dy / l, dz / l], l - 0.5).by === null) sum += (grid * grid * dy) / (l * l * l);
    }
    return sum / (2 * Math.PI);
  }

  /** Share of the view over the horizon that is open sky, from an eye. Even over the dome. */
  sky(eye: Vec3, rays = 400): number {
    let n = 0;
    for (let k = 0; k < rays; k++) {
      const y = (k + 0.5) / rays, r = Math.sqrt(1 - y * y), a = k * 2.399963;
      if (this.ray(eye, [Math.cos(a) * r, y, Math.sin(a) * r]).by === 'sky') n++;
    }
    return n / rays;
  }
}

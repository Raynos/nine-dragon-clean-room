// Where rain lands (row L9). For a square round the player, the height at which a falling drop is stopped, along the way the
// wind leans it. Streets lie on streets here, so this is worked out from the exact boxes, from the sky down: a street under
// another stays dry, and the open drop beside it does not. No renderer: a worker runs it and the tests read it.
import type { Boxes } from './boxes';

/** texels a side, and m a texel */
export const SIDE = 256, STEP = 0.25;
/** m over the player from which the rain is followed down: streets stand on streets here, so a roof far up still keeps the ground dry */
export const SHELTER = 200;
/** a height that means: nothing below, it falls on */
export const NOTHING = -400;
/** drips: at most so many, four numbers each: where the edge is, and how far it falls */
export const DRIPS = 512;

export interface Roofs {
  /** the middle of the first texel, m, and the height they are counted from */
  x: number; z: number; y: number; lean: readonly [number, number];
  /** heights over `y`: where a drop stops, and the same with a texel to spare on every side */
  land: Float32Array<ArrayBuffer>; spare: Float32Array<ArrayBuffer>;
  drips: Float32Array<ArrayBuffer>; count: number; ms: number;
}

/** `lean`: metres the rain goes along x and z for each metre it falls, against the wind's way: 0, 0 is straight down. */
export function roofsRound(boxes: Boxes | readonly Boxes[], x: number, y: number, z: number, lean: readonly [number, number], side = SIDE, step = STEP): Roofs {
  const t = performance.now(), snap = (v: number): number => Math.round(v / step / 8) * step * 8, wide = side * step, x0 = snap(x) - wide / 2 + step / 2, z0 = snap(z) - wide / 2 + step / 2, base = Math.round(y / 4) * 4, top = base + SHELTER;
  const land = new Float32Array(side * side).fill(NOTHING), under = new Float32Array(side * side).fill(NOTHING), [lx, lz] = lean, slope = Math.max(Math.abs(lx), Math.abs(lz)), reach = slope * 260;
  for (const some of 'near' in boxes ? [boxes] : boxes) for (const n of some.near(x0 - reach, base - 260, z0 - reach, x0 + wide + reach, top, z0 + wide + reach)) {
    const a = some.at, o = n * 6, hi = a[o + 4], lo = a[o + 1]; if (lo > top) continue;
    // a drop that passes the texel's middle at `base` is at x - lx * (y - base) at height y
    const s = [lx * (lo - base), lx * (hi - base)], q = [lz * (lo - base), lz * (hi - base)];
    const i0 = Math.max(0, Math.ceil((a[o] + Math.min(...s) - x0) / step)), i1 = Math.min(side - 1, Math.floor((a[o + 3] + Math.max(...s) - x0) / step)), k0 = Math.max(0, Math.ceil((a[o + 2] + Math.min(...q) - z0) / step)), k1 = Math.min(side - 1, Math.floor((a[o + 5] + Math.max(...q) - z0) / step));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      let up = hi, down = lo;
      if (lx) { const u = (x0 + i * step - a[o]) / lx, v = (x0 + i * step - a[o + 3]) / lx; up = Math.min(up, base + Math.max(u, v)); down = Math.max(down, base + Math.min(u, v)); }
      if (lz) { const u = (z0 + k * step - a[o + 2]) / lz, v = (z0 + k * step - a[o + 5]) / lz; up = Math.min(up, base + Math.max(u, v)); down = Math.max(down, base + Math.min(u, v)); }
      if (up < down) continue; const c = k * side + i; if (up - base > land[c]) { land[c] = up - base; under[c] = lo - base; }
    }
  }
  // the same with a texel to spare: no drop is ever drawn on the wrong side of a roof's edge
  const spare = new Float32Array(land);
  for (let k = 0; k < side; k++) for (let i = 0; i < side; i++) { let m = NOTHING; for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const v = land[Math.min(side - 1, Math.max(0, k + b)) * side + Math.min(side - 1, Math.max(0, i + c))]; if (v > m) m = v; } spare[k * side + i] = m; }
  // drips: off edges that stand well over what is beside them, picked by their place so that they stay when he walks on
  const drips = new Float32Array(DRIPS * 4); let count = 0; const all: number[][] = [];
  for (let k = 1; k < side - 1; k++) for (let i = 1; i < side - 1; i++) {
    const h = land[k * side + i]; if (h < -40 || h > 40) continue; const wx = Math.round((x0 + i * step) / step), wz = Math.round((z0 + k * step) / step); let s = Math.imul(wx, 374761393) ^ Math.imul(wz, 668265263); s = Math.imul(s ^ (s >>> 13), 1274126177); const dice = ((s ^ (s >>> 16)) >>> 0) / 4294967296; if (dice > 0.3) continue;
    for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const l = land[(k + d) * side + i + c]; if (h - l < 1.8) continue; const foot = Math.max(under[k * side + i], h - 6); all.push([Math.hypot(i - side / 2, k - side / 2), x0 + (i + c * 0.7) * step, foot, z0 + (k + d * 0.7) * step, Math.min(14, foot - Math.max(l, foot - 14))]); break; }
  }
  all.sort((p, q) => p[0] - q[0]); for (const d of all) { if (count === DRIPS) break; if (d[4] > 0.6) drips.set(d.slice(1), count++ * 4); }
  return { x: x0, z: z0, y: base, lean, land, spare, drips, count, ms: performance.now() - t };
}
/** does rain fall at this place? */
export function rainsAt(r: Roofs, x: number, y: number, z: number, side = SIDE, step = STEP): boolean {
  const i = Math.round((x + r.lean[0] * (y - r.y) - r.x) / step), k = Math.round((z + r.lean[1] * (y - r.y) - r.z) / step); if (i < 0 || k < 0 || i >= side || k >= side) return false; return y - r.y > r.spare[k * side + i];
}

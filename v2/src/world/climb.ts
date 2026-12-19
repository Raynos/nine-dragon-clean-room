/**
 * Can a hook climb be played? Its throws are tested as the game makes them: in range, the line clear, no better
 * anchor for the pick, and room for the body at the lip and where it lands. Two climbs too near each other spoil
 * each other, and the kit then leaves one of them out.
 */
import type { Vec3 } from '../city/types';
import { hookScore } from '../core/hook';
import { M } from '../metrics';
import { colOf, Columns, DECK, STOREY } from './columns';
import type { KitAnchor, Piece } from './kit';

export interface Climb { readonly pieces: readonly Piece[]; readonly anchors: readonly KitAnchor[] }

/** An anchor this near as good a pick as ours takes the throw, when the player's aim is a little off. */
const NEAR_TIE = 0.02;
/** Room over a lip for a body coming in over it. */
const ROOM = M.hookClear + M.bodyHalfHeight * 2 + M.bodyRadius * 2 + 0.1;
const FAT = M.bodyRadius + 0.1;
const BESIDE = [[FAT, 0], [-FAT, 0], [0, FAT], [0, -FAT]] as const;

const eyeOf = (p: Vec3): { x: number; y: number; z: number } => ({ x: p[0], y: p[1] + M.grappleFrom, z: p[2] });
const gap = (a: KitAnchor): number => { const e = eyeOf(a.from); return Math.hypot(a.x - e.x, a.y - e.y, a.z - e.z); };

/** The city's own solids leave every throw of this climb free. */
export function fits(c: Climb, cols: Columns): boolean {
  return c.anchors.every((a) => {
    const d = gap(a), e = eyeOf(a.from);
    if (d < M.grappleMin + 0.15 || d > M.grappleRange - 0.3) return false;
    for (let t = 0.4; t < d - 0.5; t += 0.4) {
      const k = t / d;
      const x = e.x + (a.x - e.x) * k, y = e.y + (a.y - e.y) * k, z = e.z + (a.z - e.z) * k, feet = y - 1.1 - 0.2 * k;
      if (!air(cols, x, y, z)) return false;
      // the body that follows the rope up
      if (feet > a.from[1] + 0.7 && BESIDE.some(([p, q]) => !air(cols, x + p, feet, z + q))) return false;
    }
    return [[0, 0], ...BESIDE].every(([p, q]) => air(cols, a.x + p, a.y + 1, a.z + q)) && tall(cols, a.x, a.y, a.z) && tall(cols, a.land[0], a.land[1] + 0.2, a.land[2]);
  });
}
const air = (cols: Columns, x: number, y: number, z: number): boolean =>
  cols.clear(x, y, z) && !cols.at(colOf(x), colOf(z)).floors.some((f) => !f.ground && y < f.y && y > f.y - DECK);
const tall = (cols: Columns, x: number, y: number, z: number): boolean => {
  for (let h = 0; h < ROOM; h += STOREY / 3) if (!air(cols, x, y + h, z)) return false;
  return air(cols, x, y + ROOM, z);
};

/** One of the two is in the other's way. */
export const clash = (a: Climb, b: Climb): boolean => spoils(a, b) || spoils(b, a);
/** Something of `b` stands in a throw or a landing of `a`, or its anchor takes the pick. */
export function spoils(b: Climb, a: Climb): boolean {
  for (const t of a.anchors) {
    const e = eyeOf(t.from), d = gap(t);
    for (const p of b.pieces) {
      if (p.id === t.on || p.id === t.off) continue;
      if (Math.abs(p.x - t.x) > 12 || Math.abs(p.z - t.z) > 12 || p.y > t.y + 4 || p.y < t.from[1] - 1) continue;
      // the rope, and the feet that follow it up
      if (cuts(p, e, t, 0.1) || cuts(p, { x: e.x, y: e.y - 1.1, z: e.z }, { x: t.x, y: t.y - 1.3, z: t.z }, FAT)) return true;
      if (over(p, t.x, t.y - 1.3, t.y + ROOM, t.z, FAT) || over(p, t.land[0], t.land[1] - 0.2, t.land[1] + ROOM, t.land[2], 0.9)) return true;
    }
    if (b === a) continue;
    const view = { x: (t.x - e.x) / d, y: (t.y - e.y) / d, z: (t.z - e.z) / d }, aim = { eye: e, heading: Math.atan2(t.x - e.x, t.z - e.z), view }, own = hookScore(aim, t);
    for (const o of b.anchors) {
      const s = o.id === t.id ? null : hookScore(aim, o);
      if (s !== null && own !== null && s < own + NEAR_TIE) return true;
    }
  }
  return false;
}

/** A segment passes through a piece grown by `r`. */
function cuts(p: Piece, a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, r: number): boolean {
  let lo = 0, hi = 1;
  const slab = (from: number, to: number, min: number, max: number): boolean => {
    const v = to - from;
    if (Math.abs(v) < 1e-9) return from > min && from < max;
    const s = (min - from) / v, t = (max - from) / v;
    lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t));
    return lo < hi;
  };
  const along = (q: { x: number; z: number }): number => (q.x - p.x) * p.ax + (q.z - p.z) * p.az, side = (q: { x: number; z: number }): number => (q.z - p.z) * p.ax - (q.x - p.x) * p.az;
  return slab(a.y, b.y, p.y - p.thick - r, p.y + r) && slab(along(a), along(b), -p.length / 2 - r, p.length / 2 + r) && slab(side(a), side(b), -p.width / 2 - r, p.width / 2 + r);
}
/** A piece comes within `r` of an upright line. */
function over(p: Piece, x: number, y0: number, y1: number, z: number, r: number): boolean {
  if (p.y < y0 || p.y - p.thick > y1) return false;
  const dx = x - p.x, dz = z - p.z;
  return Math.abs(dx * p.ax + dz * p.az) < p.length / 2 + r && Math.abs(dz * p.ax - dx * p.az) < p.width / 2 + r;
}

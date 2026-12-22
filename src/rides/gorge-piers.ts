// The plan's upper city stands on great piers, but the piece of it round the cable line has lost most of them, so whole houses hung in the
// air over the car. Here every one of them near the line stands on concrete again, down to what is under it, with ties between the piers.
import { touch, type P3, type Piece } from '../look/towers/clothe';

const STONE: P3 = [0.34, 0.32, 0.29], TIE: P3 = [0.24, 0.22, 0.2], W = 14;
/** no pier nearer to another than this (m): closer they were a forest that hid the evening sky */
const APART = 21;
type Way = readonly (readonly [number, number, number])[];
/** `far` how deep a pier goes when it finds nothing, for there one no longer sees it (m) */
export function piers(all: readonly Piece[], way: Way, free: (p: Piece) => boolean, reach = 80, far = 100): Piece[] {
  const solid = all.filter((b) => !b.added && !b.round && (b.kind === 0 || b.kind === 1) && Math.min(b.hx, b.hz) > 0.4), near = new Map<number, Piece[]>(), out: Piece[] = [], id = (x: number, z: number): number => Math.floor(x / W) * 4099 + Math.floor(z / W);
  for (const b of solid) { const q = Math.hypot(b.hx, b.hz); for (let x = Math.floor((b.x - q) / W); x <= Math.floor((b.x + q) / W); x++) for (let z = Math.floor((b.z - q) / W); z <= Math.floor((b.z + q) / W); z++) { const k = x * 4099 + z, l = near.get(k); if (l) l.push(b); else near.set(k, [b]); } }
  const over = (b: Piece, x: number, z: number, more = 0.3): boolean => { const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c + dz * s) < b.hx + more && Math.abs(dz * c - dx * s) < b.hz + more; };
  /** the top of what stands under the point, from the height `y` down */
  const below = (x: number, y: number, z: number): number => { let top = -Infinity; for (const o of near.get(id(x, z)) ?? []) if (o.y - o.hy < y - 0.4 && over(o, x, z)) top = Math.max(top, Math.min(y, o.y + o.hy)); return top; };
  const big = solid.filter((b) => Math.min(b.hx, b.hz) > 3.2 && way.some((p) => Math.hypot(p[0] - b.x, p[2] - b.z) < reach && b.y - b.hy > p[1] - 45)).sort((a, b) => b.hx * b.hz - a.hx * a.hz);
  for (const b of big) {
    const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), low = b.y - b.hy, feet: { x: number; z: number; to: number }[] = [];
    const nx = b.hx > 9 ? [-0.8, 0, 0.8] : [-0.74, 0.74], nz = b.hz > 9 ? [-0.8, 0, 0.8] : [-0.74, 0.74];
    for (const e of nx) for (const f of nz) { const u = e * b.hx, w = f * b.hz, x = b.x + u * c - w * s, z = b.z + u * s + w * c, to = below(x, low, z); if (low - to > 5) feet.push({ x, z, to: Math.max(to, low - far) }); }
    // (what stands on something with half of itself needs no more)
    if (feet.length * 2 <= nx.length * nz.length) continue;
    const t = Math.min(1.15, 0.45 + Math.min(b.hx, b.hz) * 0.09), own: Piece[] = [];
    for (const f of feet) { const p: Piece = { x: f.x, y: (low + f.to) / 2, z: f.z, hx: t, hy: (low - f.to) / 2 + 0.1, hz: t, yaw: b.yaw ?? 0, kind: 0, hue: STONE }; if (!free(p) || out.some((o) => o.hue === STONE && Math.hypot(o.x - p.x, o.z - p.z) < APART && Math.abs(o.y - p.y) < o.hy + p.hy - 2)) continue; own.push(p); }
    out.push(...own);
    for (let i = 0; i < own.length; i++) for (let k = i + 1; k < own.length; k++) { const p = own[i], q = own[k], dx = q.x - p.x, dz = q.z - p.z, long = Math.hypot(dx, dz), u = Math.abs(dx * c + dz * s), w = Math.abs(dz * c - dx * s); if (long > 40 || Math.min(u, w) > 0.3) continue; const foot = Math.max(p.y - p.hy, q.y - q.hy); for (let y = low - 9; y > foot + 3; y -= 24) { const tie: Piece = { x: (p.x + q.x) / 2, y, z: (p.z + q.z) / 2, hx: u > w ? long / 2 : t * 0.6, hy: 0.45, hz: u > w ? t * 0.6 : long / 2, yaw: b.yaw ?? 0, kind: 0, hue: TIE }; if (free(tie)) out.push(tie); } }
  }
  // (none of them through a room that somebody lives in)
  return out.filter((p) => p.hue !== TIE || !(near.get(id(p.x, p.z)) ?? []).some((o) => o.kind === 1 && touch(p, o, -0.3)));
}

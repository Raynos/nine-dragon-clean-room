// What stands on the plan's flat roofs and lawns along the last stretch of the cable line, for one looks down on them from the car: beds
// with bushes, benches, lamps, washing, tanks, huts and people. The plan draws them as one bare slab, and that looked like a carpet.
import { CLOTH, GLOW, HOMES, LEAF, TIN, touch, type P3, type Piece } from '../look/towers/clothe';
import type { Rng } from '../core/rng';

const DARK: P3 = [0.15, 0.145, 0.15], WOOD: P3 = [0.26, 0.15, 0.08], PAVED: P3 = [0.34, 0.31, 0.27], BULB: P3 = [1, 0.56, 0.22], SKIN: P3 = [0.1, 0.07, 0.06];
const GREENS: readonly P3[] = [[0.09, 0.2, 0.07], [0.13, 0.26, 0.09], [0.07, 0.15, 0.08], [0.2, 0.28, 0.1]], CLOTHS: readonly P3[] = [[0.62, 0.1, 0.08], [0.72, 0.68, 0.6], [0.16, 0.36, 0.45], [0.68, 0.46, 0.14], [0.5, 0.2, 0.34]], TINS: readonly P3[] = [[0.33, 0.35, 0.37], [0.36, 0.17, 0.09], [0.18, 0.31, 0.3], [0.43, 0.16, 0.11]], COATS: readonly P3[] = [DARK, WOOD, [0.12, 0.15, 0.2], [0.34, 0.1, 0.08]];
/** how large a square one thing gets, m */
const BED = 3.1;
type Way = readonly (readonly [number, number, number])[];

/** `all` is changed: its lawns are paved between their beds. Gives what stands on them and on the bare roofs within `reach` of the line, `most` pieces at most, the nearest first */
export function roofs(all: readonly Piece[], way: Way, free: (p: Piece) => boolean, rng: Rng, reach = 105, most = 1050): Piece[] {
  const out: Piece[] = [], pick = <T,>(l: readonly T[]): T => l[Math.floor(rng.next() * l.length)], r = (a: number, b: number): number => a + (b - a) * rng.next(), W = 12, near = new Map<number, Piece[]>(), id = (i: number, k: number): number => i * 4099 + k;
  for (const b of all) { const q = Math.hypot(b.hx, b.hz); for (let i = Math.floor((b.x - q) / W); i <= Math.floor((b.x + q) / W); i++) for (let k = Math.floor((b.z - q) / W); k <= Math.floor((b.z + q) / W); k++) { const l = near.get(id(i, k)); if (l) l.push(b); else near.set(id(i, k), [b]); } }
  const lawn = (b: Piece): boolean => b.kind === LEAF && !b.round && b.hy < 0.6 && Math.min(b.hx, b.hz) > 0.9, off = (b: Piece): number => way.reduce((d, p) => Math.min(d, Math.hypot(Math.max(0, Math.abs(p[0] - b.x) - b.hx), (p[1] - b.y) * 0.6, Math.max(0, Math.abs(p[2] - b.z) - b.hz))), Infinity);
  // (seen from above only: no roof that lies higher than the car goes there)
  const flat = all.filter((b) => lawn(b) || (!b.added && !b.round && (b.kind === 0 || b.kind === HOMES) && Math.min(b.hx, b.hz) > 1.9 && Math.max(b.hx, b.hz) < 30)).map((b) => ({ b, d: off(b), green: lawn(b) })).filter((q) => q.d < reach).sort((p, q) => p.d - q.d);
  for (const { b, green } of flat) {
    if (green) { (b as { kind: Piece['kind'] }).kind = 0; b.hue = PAVED; } if (out.length > most) continue;
    const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), top = b.y + b.hy, n = Math.floor(b.hx * 2 / BED), m = Math.floor(b.hz * 2 / BED); if (n < 1 || m < 1) continue;
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
      const u0 = ((i + 0.5) / n * 2 - 1) * b.hx, w0 = ((k + 0.5) / m * 2 - 1) * b.hz, room: Piece = { x: b.x + u0 * c - w0 * s, y: top + 1.2, z: b.z + u0 * s + w0 * c, hx: 1.25, hy: 1, hz: 1.25, yaw: b.yaw ?? 0 };
      if (rng.next() < (green ? 0.12 : 0.34) || !free(room) || (near.get(id(Math.floor(room.x / W), Math.floor(room.z / W))) ?? []).some((o) => o !== b && touch(room, o, 0))) continue;
      const put = (u: number, y: number, w: number, hx: number, hy: number, hz: number, hue: P3, kind: Piece['kind'] = 0, round = false): void => { out.push({ x: room.x + u * c - w * s, y: top + y, z: room.z + u * s + w * c, hx, hy, hz, yaw: b.yaw ?? 0, kind, hue, added: true, ...(round && { round }) }); };
      const what = rng.next();
      if (what < (green ? 0.55 : 0.14)) { const long = rng.next() < 0.5, a = long ? 1.2 : 0.5, q = long ? 0.5 : 1.2; put(0, 0.2, 0, a, 0.22, q, WOOD); for (let j = green ? 4 : 3; j > 0; j--) { const h = r(0.35, 0.8); put(r(-0.75, 0.75) * a, 0.35 + h * 0.7, r(-0.75, 0.75) * q, r(0.4, 0.7), h, r(0.4, 0.7), pick(GREENS), LEAF, true); } }
      else if (what < (green ? 0.68 : 0.3)) { put(0, 1.3, 0, 0.045, 1.3, 0.045, DARK); put(0, 2.62, 0, 0.17, 0.11, 0.17, BULB, GLOW); if (green) for (const e of [-1, 1]) put(e * 0.75, 0.42, 0, 0.5, 0.05, 0.2, WOOD); }
      else if (what < (green ? 0.86 : 0.42)) for (let j = 1 + Math.floor(rng.next() * 2); j > 0; j--) { const h = r(0.76, 0.88), u = r(-0.9, 0.9), w = r(-0.9, 0.9); put(u, h * 0.8, w, 0.2, h * 0.8, 0.14, pick(COATS)); put(u, h * 1.78, w, 0.1, 0.13, 0.1, SKIN); }
      else if (green) continue;
      else if (what < 0.6) { put(0, 1.92, 0, 1.3, 0.015, 0.015, DARK); for (const e of [-1, 1]) put(e * 1.3, 1, 0, 0.04, 1, 0.04, DARK); for (let t = -1; t < 1.1; t += 0.62) { const h = r(0.3, 0.6); put(t, 1.9 - h, 0, 0.26, h, 0.025, pick(CLOTHS), CLOTH); } }
      else if (what < 0.76) { const h = r(1.25, 1.4), hx = r(0.9, 1.25), hz = r(0.9, 1.25); put(0, h, 0, hx, h, hz, pick(TINS), HOMES); put(0, h * 2 + 0.06, 0, hx + 0.25, 0.06, hz + 0.25, pick(TINS), TIN); }
      else if (what < 0.86) { const q = r(0.6, 0.85); for (const e of [-1, 1]) for (const f of [-1, 1]) put(e * q * 0.7, 0.7, f * q * 0.7, 0.05, 0.7, 0.05, DARK); put(0, 1.4 + q, 0, q, q, q, [0.34, 0.34, 0.36]); }
      else { put(0, 0.3, 0, 0.95, 0.3, 0.7, DARK); put(0, 0.62, 0, 0.82, 0.03, 0.57, BULB, GLOW); }
    }
  }
  return out;
}

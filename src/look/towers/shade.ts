// How much of the sky and of the sun reaches each box past the houses round it, worked into its colour while the towers are baked: between the
// houses it is dark, and one stands out before the other. No picture pays for it. The colours lose a little of their fresh paint as well.
//
//   const list = shaded(all, houses, { sun: [x, y, z], rock: (x, y, z) => inTheHill });
import { vnoise } from '../../core/rng';
import { HOMES, type P3, type Piece, PLAIN } from './clothe';

export interface Shade { /** the way to the sun, any length */ sun: P3; /** is there ground at that point? */ rock?: (x: number, y: number, z: number) => boolean; /** what is left where no sky is seen, 0 to 1 */ least?: number; /** how far colours go towards grey, 0 to 1 */ dull?: number }
/** is somebody up? By house (what is built on to one has its turn to the last digit) and by quarter */
export function awake(b: Piece): boolean { const own = Math.abs(Math.sin((b.yaw ?? 0) * 9176.3 + Math.round(b.x / 22) * 12.9 + Math.round(b.z / 22) * 78.2) * 43758.5) % 1; return vnoise(b.x * 0.03 + 5, b.z * 0.03 + b.y * 0.035) * 0.75 + own * 0.45 > 0.56; }
const W = 12;
/** `houses`: what is large enough to stand in the light */
export function shaded(all: readonly Piece[], houses: readonly Piece[], { sun: to, rock = () => false, least = 0.3, dull = 0.36 }: Shade): Piece[] {
  interface Stood { b: Piece; low: number; high: number; c: number; s: number }
  const cells = new Map<number, Stood[]>();
  for (const b of houses) {
    if (Math.min(b.hx, b.hz) < 1.2 || b.hy < 1.4) continue; const e = Math.hypot(b.hx, b.hz), own: Stood = { b, low: b.y - b.hy, high: b.y + b.hy, c: Math.cos(b.yaw ?? 0), s: Math.sin(b.yaw ?? 0) };
    for (let i = Math.floor((b.x - e) / W); i <= Math.floor((b.x + e) / W); i++) for (let k = Math.floor((b.z - e) / W); k <= Math.floor((b.z + e) / W); k++) { const id = i * 4099 + k, l = cells.get(id); if (l) l.push(own); else cells.set(id, [own]); }
  }
  const full = (x: number, y: number, z: number, but: Piece): boolean => {
    if (rock(x, y, z)) return true; const l = cells.get(Math.floor(x / W) * 4099 + Math.floor(z / W)); if (!l) return false;
    for (const { b, low, high, c, s } of l) { if (y < low || y > high || b === but) continue; const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * c + dz * s) < b.hx && Math.abs(dz * c - dx * s) < b.hz) return true; } return false;
  };
  /** how far one sees that way, 1: all of `far` */
  const free = (x: number, y: number, z: number, d: P3, but: Piece, far: number): number => { for (let t = 2; t < far; t += t < 12 ? 2.5 : 5) if (full(x + d[0] * t, y + d[1] * t, z + d[2] * t, but)) return t / far; return 1; };
  const l = Math.hypot(...to), sun: P3 = [to[0] / l, to[1] / l, to[2] / l];
  return all.map((b) => {
    if (b.kind === 7 || !b.hue) return b; const c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0), y = b.y + b.hy * 0.4; let sky = 0, sides = 0, lit = 0;
    for (const [u, w, e] of [[1, 0, b.hx], [-1, 0, b.hx], [0, 1, b.hz], [0, -1, b.hz]] as const) {
      const nx = u * c - w * s, nz = u * s + w * c, x = b.x + nx * (e + 0.7), z = b.z + nz * (e + 0.7); if (full(x, y, z, b)) continue; sides++;
      for (const [out, up] of [[0.94, 0.34], [0.7, 0.7], [0.3, 0.95]] as const) sky += free(x, y, z, [nx * out, up, nz * out], b, 55) / 3;
      if (nx * sun[0] + nz * sun[2] > 0.1) lit = Math.max(lit, free(x, y, z, sun, b, 70));
    }
    const k = (sides ? least + 0.8 * Math.pow(sky / sides, 1.3) : least) * (0.72 + 0.4 * lit), grey = b.hue[0] * 0.3 + b.hue[1] * 0.55 + b.hue[2] * 0.15, to = (b.kind ?? 1) === HOMES || b.kind === PLAIN ? dull : dull / 3, own = (v: number): number => (v + (grey - v) * to) * k;
    return { ...b, hue: [own(b.hue[0]), own(b.hue[1]), own(b.hue[2])] };
  });
}

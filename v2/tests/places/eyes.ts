// What an eye sees of a grey place: rays against everything drawn, not only what the hero can touch.
import type { Build, P3, Part } from '../../src/places/build';

export interface Seen { part: Part; t: number; /** which face, and where that plane lies */ face: string }
export class Eyes {
  private readonly cells = new Map<number, Part[]>();
  private static readonly S = 6;
  private static id(i: number, j: number, k: number): number { return ((i + 200) * 400 + j) * 400 + k + 200; }
  constructor(b: Build) {
    const S = Eyes.S;
    for (const p of b.parts) {
      if (p.ghost || p.shade === 'bars') continue;
      const r = p.rot ? Math.hypot(p.hx, p.hy, p.hz) : 0, [hx, hy, hz] = p.rot ? [r, r, r] : [p.hx, p.hy, p.hz];
      for (let i = Math.floor((p.x - hx) / S); i <= Math.floor((p.x + hx) / S); i++) for (let j = Math.floor((p.y - hy) / S); j <= Math.floor((p.y + hy) / S); j++) for (let k = Math.floor((p.z - hz) / S); k <= Math.floor((p.z + hz) / S); k++) { const c = Eyes.id(i, j, k), l = this.cells.get(c); if (l) l.push(p); else this.cells.set(c, [p]); }
    }
  }
  private static hit(p: Part, o: P3, d: P3): { t: number; face: string } | null {
    let ox = o[0] - p.x, oy = o[1] - p.y, oz = o[2] - p.z, [dx, dy, dz] = d;
    if (p.rot) {
      const { x, y, z, w } = p.rot, back = (a: number, b: number, c: number): P3 => { const tx = 2 * (-y * c + z * b), ty = 2 * (-z * a + x * c), tz = 2 * (-x * b + y * a); return [a + w * tx + (-y * tz + z * ty), b + w * ty + (-z * tx + x * tz), c + w * tz + (-x * ty + y * tx)]; };
      [ox, oy, oz] = back(ox, oy, oz); [dx, dy, dz] = back(dx, dy, dz);
    }
    let a = 1e-4, b = Infinity, face = '';
    for (const [q, v, h, n] of [[ox, dx, p.hx, 'x'], [oy, dy, p.hy, 'y'], [oz, dz, p.hz, 'z']] as const) {
      if (Math.abs(v) < 1e-9) { if (Math.abs(q) > h) return null; continue; }
      const u = (-h - q) / v, w = (h - q) / v, near = Math.min(u, w), far = Math.max(u, w);
      if (near > a) { a = near; face = n; }
      b = Math.min(b, far); if (a > b) return null;
    }
    if (!face) return null;
    const c = face === 'x' ? p.x - Math.sign(dx) * p.hx : face === 'y' ? p.y - Math.sign(dy) * p.hy : p.z - Math.sign(dz) * p.hz;
    return { t: a, face: p.rot ? `${face}r${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}` : `${face}${c.toFixed(1)}` };
  }
  look(o: P3, d: P3, max = 140): Seen | null {
    const S = Eyes.S, c = o.map((v) => Math.floor(v / S)), step = d.map((v) => Math.sign(v)), next = o.map((v, a) => (d[a] ? ((c[a] + (d[a] > 0 ? 1 : 0)) * S - v) / d[a] : Infinity)), each = d.map((v) => (v ? S / Math.abs(v) : Infinity));
    let best: Seen | null = null;
    for (let t = 0; t < max;) {
      for (const p of this.cells.get(Eyes.id(c[0], c[1], c[2])) ?? []) { const h = Eyes.hit(p, o, d); if (h && h.t < (best?.t ?? max)) best = { part: p, ...h }; }
      const a = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2; t = next[a];
      if (best && best.t <= t) return best;
      c[a] += step[a]; next[a] += each[a];
    }
    return best;
  }
  /** a picture's worth of rays: yaw and pitch as the camera has them */
  view(eye: P3, yaw: number, pitch: number, fov = 52, nx = 32, ny = 20): (Seen | null)[] {
    const th = Math.tan((fov * Math.PI) / 360), tw = th * 1.6, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), out: (Seen | null)[] = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const u = ((i + 0.5) / nx) * 2 - 1, v = 1 - ((j + 0.5) / ny) * 2, a = u * tw, b = v * th, f = cp - b * sp, up = sp + b * cp, dx = -sy * f + cy * a, dz = -cy * f - sy * a, l = Math.hypot(dx, up, dz);
      out.push(this.look(eye, [dx / l, up / l, dz / l]));
    }
    return out;
  }
  clear(a: P3, b: P3, slack = 0.5): boolean { const d = b.map((v, k) => v - a[k]), l = Math.hypot(d[0], d[1], d[2]), s = this.look(a, [d[0] / l, d[1] / l, d[2] / l], l); return !s || s.t > l - slack; }
}
/** the largest part of a view that is one flat plain face of wall */
export function bare(view: readonly (Seen | null)[]): number { const n = new Map<string, number>(); for (const s of view) if (s && 'wall mass slab room dark far'.includes(s.part.shade) && !s.face.startsWith('y')) n.set(s.face + s.part.shade, (n.get(s.face + s.part.shade) ?? 0) + 1); return Math.max(0, ...n.values()) / view.length; }
export const yawTo = (a: P3, b: P3): [yaw: number, pitch: number] => [Math.atan2(a[0] - b[0], a[2] - b[2]), Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))];

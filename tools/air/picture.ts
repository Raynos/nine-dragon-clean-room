// A picture of a finding, drawn here without a browser: the part that hangs in the air in red, what is round it in grey, a line
// down to the next thing under it in blue, and a person of 1.8 m in yellow on top of it. A few hundred ms each.
import { crc32, deflateSync } from 'node:zlib';
import type { Finding, Report } from './stand.ts';
import type { Shapes } from './shapes.ts';

const W = 960, H = 640, FOV = 50;
type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

interface Eye { at: V; right: V; up: V; to: V; near: number; f: number }
class Sheet {
  readonly z: Float32Array; readonly rgb: Uint8Array; readonly who: Uint8Array; readonly w: number; readonly h: number;
  constructor(w: number, h: number) { this.w = w; this.h = h; this.z = new Float32Array(w * h).fill(Infinity); this.rgb = new Uint8Array(w * h * 3); this.who = new Uint8Array(w * h); }
  /** one triangle, lit by which way it faces, with a metre grid on it. `who`: 0 the rest, 1 the finding, 2 the line, 3 the person */
  triangle(e: Eye, a: V, b: V, c: V, tint: V, who: number, grid: number): void {
    const n = unit(cross(sub(b, a), sub(c, a))), light = 0.42 + 0.4 * Math.abs(dot(n, [0.36, 0.86, 0.36])) + 0.18 * Math.abs(n[0]);
    let p = [a, b, c].map((v) => { const d = sub(v, e.at); return [dot(d, e.right), dot(d, e.up), dot(d, e.to), ...v]; });
    if (p.some((q) => q[2] < e.near)) { const kept: number[][] = []; p.forEach((q, i) => { const r = p[(i + 1) % 3]; if (q[2] >= e.near) kept.push(q); if ((q[2] - e.near) * (r[2] - e.near) < 0) { const k = (e.near - q[2]) / (r[2] - q[2]); kept.push(q.map((v, j) => v + (r[j] - v) * k)); } }); p = kept; }
    const flat = Math.abs(n[1]) > 0.6 ? [3, 5] : Math.abs(n[0]) > Math.abs(n[2]) ? [5, 4] : [3, 4];
    for (let i = 2; i < p.length; i++) {
      const q = [p[0], p[i - 1], p[i]].map((v) => [this.w / 2 + (v[0] / v[2]) * e.f * this.h, this.h / 2 - (v[1] / v[2]) * e.f * this.h, 1 / v[2], v[3], v[4], v[5]]), area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); if (Math.abs(area) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor(Math.min(q[0][0], q[1][0], q[2][0]))), x1 = Math.min(this.w - 1, Math.ceil(Math.max(q[0][0], q[1][0], q[2][0]))), y0 = Math.max(0, Math.floor(Math.min(q[0][1], q[1][1], q[2][1]))), y1 = Math.min(this.h - 1, Math.ceil(Math.max(q[0][1], q[1][1], q[2][1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, u = ((q[1][0] - px) * (q[2][1] - py) - (q[2][0] - px) * (q[1][1] - py)) / area, v = ((q[2][0] - px) * (q[0][1] - py) - (q[0][0] - px) * (q[2][1] - py)) / area, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
        const iz = u * q[0][2] + v * q[1][2] + w * q[2][2], z = 1 / iz, o = y * this.w + x; if (z >= this.z[o]) continue; this.z[o] = z; this.who[o] = who;
        const at = (k: number): number => (u * q[0][k] * q[0][2] + v * q[1][k] * q[1][2] + w * q[2][k] * q[2][2]) * z, line = (k: number): boolean => { const g = at(k) / grid, r = Math.abs(g - Math.round(g)) * grid; return r < z * 0.0012; };
        const fog = Math.min(0.75, z / (e.near + 900)), l = light * (grid && (line(flat[0]) || line(flat[1])) ? 0.72 : 1);
        for (let k = 0; k < 3; k++) this.rgb[o * 3 + k] = Math.min(255, tint[k] * l * (1 - fog) + [178, 192, 204][k] * fog);
      }
    }
  }
  png(): Buffer {
    const raw = Buffer.alloc((this.w * 3 + 1) * this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const o = y * this.w + x, r = y * (this.w * 3 + 1) + 1 + x * 3; for (let k = 0; k < 3; k++) raw[r + k] = this.z[o] === Infinity ? [178, 192, 204][k] : this.rgb[o * 3 + k]; }
    const chunk = (type: string, body: Buffer): Buffer => { const b = Buffer.concat([Buffer.from(type, 'latin1'), body]), out = Buffer.alloc(body.length + 12); out.writeUInt32BE(body.length, 0); b.copy(out, 4); out.writeUInt32BE(crc32(b) >>> 0, body.length + 8); return out; };
    const head = Buffer.alloc(13); head.writeUInt32BE(this.w, 0); head.writeUInt32BE(this.h, 4); head[8] = 8; head[9] = 2;
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
  }
}
const eye = (at: V, look: V, near: number): Eye => { const to = unit(sub(look, at)), right = unit(cross(to, [0, 1, 0])); return { at, to, right, up: cross(right, to), near, f: 0.5 / Math.tan((FOV * Math.PI) / 360) }; };

export interface Shot { png: Buffer; /** where the camera stands, for a look in the game */ from: V; /** the share of the finding that is seen */ seen: number }
export function picture(s: Shapes, r: Report, f: Finding): Shot {
  const { tri } = s, guilty = new Set(f.pieces), of = r.pieces.of, b = f.box, mid: V = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], size = Math.max(3, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]));
  // on a very large finding, go to its worst spot
  const big = size > 90, look: V = big ? [f.at[0], f.at[1], f.at[2]] : mid, r0 = big ? 45 : size / 2, back = (r0 / Math.sin((FOV * Math.PI) / 360)) * 1.35, wide = back * 1.8 + 30;
  const near: number[] = [], own: number[] = [];
  for (let t = 0; t < tri.length / 9; t++) {
    let out = false; for (let k = 0; k < 3 && !out; k++) { const a = tri[t * 9 + k], c = tri[t * 9 + 3 + k], d = tri[t * 9 + 6 + k]; if (Math.min(a, c, d) > look[k] + wide || Math.max(a, c, d) < look[k] - wide || !(Math.abs(a + c + d) < 1e12)) out = true; }
    if (!out) (of[t] >= 0 && guilty.has(of[t]) ? own : near).push(t);
  }
  const v = (t: number, i: number): V => [tri[t * 9 + i * 3], tri[t * 9 + i * 3 + 1], tri[t * 9 + i * 3 + 2]];
  // straight down from the worst spot to the next thing
  const top = f.at[1], x = f.at[0], z = f.at[2]; let down = -Infinity;
  for (const t of near) { const [p, q, w] = [v(t, 0), v(t, 1), v(t, 2)], d = (q[0] - p[0]) * (w[2] - p[2]) - (w[0] - p[0]) * (q[2] - p[2]); if (Math.abs(d) < 1e-9) continue; const u = ((x - p[0]) * (w[2] - p[2]) - (w[0] - p[0]) * (z - p[2])) / d, m = ((q[0] - p[0]) * (z - p[2]) - (x - p[0]) * (q[2] - p[2])) / d; if (u < 0 || m < 0 || u + m > 1) continue; const y = p[1] + u * (q[1] - p[1]) + m * (w[1] - p[1]); if (y < top - 0.05 && y > down) down = y; }
  const grid = r0 > 60 ? 10 : r0 > 12 ? 5 : 1;
  const draw = (sheet: Sheet, e: Eye, lines: boolean): void => {
    for (const t of lines ? near : large) sheet.triangle(e, v(t, 0), v(t, 1), v(t, 2), t < s.land ? [128, 142, 112] : [168, 166, 160], 0, lines ? grid : 0);
    for (const t of own) sheet.triangle(e, v(t, 0), v(t, 1), v(t, 2), [226, 62, 44], 1, lines ? grid : 0);
    if (!lines) return;
    const post = (px: number, pz: number, y0: number, y1: number, half: number, tint: V, who: number): void => { for (const [dx, dz] of [[half, 0], [0, half]]) { const a: V = [px - dx, y0, pz - dz], c: V = [px + dx, y0, pz + dz], d: V = [px + dx, y1, pz + dz], g: V = [px - dx, y1, pz - dz]; sheet.triangle(e, a, c, d, tint, who, 0); sheet.triangle(e, a, d, g, tint, who, 0); } };
    if (down > -Infinity && top - down > 0.3) post(x, z, down, top, Math.max(0.04, r0 * 0.006), [40, 96, 255], 2);
    let roof = -Infinity; for (const t of own) { const c = (v(t, 0)[1] + v(t, 1)[1] + v(t, 2)[1]) / 3; if (c > roof) roof = c; } const t0 = own.reduce((m, t) => ((v(t, 0)[1] + v(t, 1)[1] + v(t, 2)[1]) / 3 > (v(m, 0)[1] + v(m, 1)[1] + v(m, 2)[1]) / 3 ? t : m), own[0]); if (t0 !== undefined) { const a = v(t0, 0), c = v(t0, 1), d = v(t0, 2); post((a[0] + c[0] + d[0]) / 3, (a[2] + c[2] + d[2]) / 3, roof, roof + 1.8, 0.25, [255, 214, 40], 3); }
  };
  // (small things do not hide it: they are left out while looking for a place to stand)
  const large = near.filter((t) => { const o = t * 9; for (let k = 0; k < 3; k++) if (Math.max(tri[o + k], tri[o + 3 + k], tri[o + 6 + k]) - Math.min(tri[o + k], tri[o + 3 + k], tri[o + 6 + k]) > r0 * 0.12) return true; return false; });
  // from the side it is seen best: small pictures first. If it is walled in on all sides, everything in front of it is cut away
  let best: { e: Eye; seen: number } | null = null;
  for (const cutaway of [false, true]) {
    if (best && best.seen > 0.35) break;
    for (const tilt of [-0.16, 0.3]) for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.35, at: V = [look[0] + Math.cos(a) * Math.cos(tilt) * back, look[1] + Math.sin(tilt) * back, look[2] + Math.sin(a) * Math.cos(tilt) * back], e = eye(at, look, cutaway ? Math.max(0.1, back - r0 * 1.15) : 0.1), full = new Sheet(120, 80), alone = new Sheet(120, 80);
      draw(full, e, false); for (const t of own) alone.triangle(e, v(t, 0), v(t, 1), v(t, 2), [255, 0, 0], 1, 0);
      let n = 0, m = 0; for (let k = 0; k < full.who.length; k++) { n += full.who[k] === 1 ? 1 : 0; m += alone.who[k] === 1 ? 1 : 0; } const seen = (n / Math.max(1, m)) * (cutaway ? 0.7 : 1); if (!best || seen > best.seen + 0.02) best = { e, seen };
    }
  }
  const sheet = new Sheet(W, H); draw(sheet, best!.e, true);
  return { png: sheet.png(), from: best!.e.at, seen: best!.seen };
}

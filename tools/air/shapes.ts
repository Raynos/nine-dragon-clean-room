// The finished shapes of a world as one list of triangles, and the pieces they make. This is all the air check is given: no
// names, no plan, nothing about how a thing was made or what it was meant to rest on.

/** triangles, nine numbers each: three corners of x, y, z in metres */
/** what decks are made of, where somebody has said so (stand.ts, BEARS) */
export type Made = 'steel' | 'mega' | 'rc' | 'rc_old' | 'timber' | 'brick' | 'stone';
export interface Shapes { /** what a piece is made of, by its first triangle and its middle. Without an answer a deck is concrete with bars */ made?: (triangle: number, at: readonly [number, number, number]) => Made | undefined; tri: Float32Array; /** how many of them, from the first, are the land: the hill or valley itself, which rests on nothing */ land: number }
export interface Turned { x: number; y: number; z: number; w: number }
export interface Box { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: Turned }

/** gathers triangles. Land first, or it is refused */
export class Heap {
  private a = new Float32Array(9 * 1024);
  private n = 0;
  private landed = 0;
  get count(): number { return this.n / 9; }
  private room(more: number): void { if (this.n + more <= this.a.length) return; const b = new Float32Array(Math.max(this.a.length * 2, this.n + more)); b.set(this.a.subarray(0, this.n)); this.a = b; }
  triangles(p: ArrayLike<number>): this { this.room(p.length); this.a.set(p, this.n); this.n += p.length; return this; }
  mesh(pos: ArrayLike<number>, idx: ArrayLike<number> | null, at: readonly number[] = [0, 0, 0]): this {
    const n = idx ? idx.length : pos.length / 3; this.room(n * 3);
    for (let i = 0; i < n; i++) { const v = (idx ? idx[i] : i) * 3; for (let k = 0; k < 3; k++) this.a[this.n++] = pos[v + k] + at[k]; }
    return this;
  }
  land(pos: ArrayLike<number>, idx: ArrayLike<number> | null): this { if (this.landed * 9 !== this.n) throw new Error('land goes in first'); this.mesh(pos, idx); this.landed = this.n / 9; return this; }
  box(b: Box): this {
    const { x, y, z, w } = b.rot ?? { x: 0, y: 0, z: 0, w: 1 }, c: number[][] = [];
    for (let i = 0; i < 8; i++) {
      const p = (i & 1 ? 1 : -1) * b.hx, q = (i & 2 ? 1 : -1) * b.hy, r = (i & 4 ? 1 : -1) * b.hz, tx = 2 * (y * r - z * q), ty = 2 * (z * p - x * r), tz = 2 * (x * q - y * p);
      c.push([b.x + p + w * tx + y * tz - z * ty, b.y + q + w * ty + z * tx - x * tz, b.z + r + w * tz + x * ty - y * tx]);
    }
    for (const [p, q, r, s] of [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]]) this.triangles([c[p], c[q], c[r], c[p], c[r], c[s]].flat());
    return this;
  }
  /** a square bar from one point to another, `t` metres thick */
  bar(a: readonly number[], b: readonly number[], t: number, wide = t): this {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]), u = d.map((v) => v / l), up = Math.abs(u[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0];
    const cross = (p: number[], q: number[]): number[] => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let s = cross(up, u); const sl = Math.hypot(s[0], s[1], s[2]); s = s.map((v) => (v / sl) * (wide / 2)); const n = cross(u, s.map((v) => v / (wide / 2))).map((v) => (v * t) / 2);
    const at = (e: readonly number[], i: number, j: number): number[] => [0, 1, 2].map((k) => e[k] + s[k] * i + n[k] * j), c = [a, b].flatMap((e) => [at(e, -1, -1), at(e, 1, -1), at(e, 1, 1), at(e, -1, 1)]);
    for (const [p, q, r, v] of [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) this.triangles([c[p], c[q], c[r], c[p], c[r], c[v]].flat());
    return this;
  }
  /** the same shapes seen from the inside */
  inside(from = 0): this { for (let t = from; t < this.count; t++) for (let k = 0; k < 3; k++) { const i = t * 9 + 3 + k, v = this.a[i]; this.a[i] = this.a[i + 3]; this.a[i + 3] = v; } return this; }
  done(): Shapes { return { tri: this.a.slice(0, this.n), land: this.landed }; }
}

/** what the triangles make: things that hang together edge to edge */
export interface Pieces {
  n: number;
  /** the piece each triangle is in, -1 for land */
  of: Int32Array;
  /** six numbers each: least x y z, most x y z */
  box: Float32Array;
  /** m³, of a piece whose skin is closed; 0 for an open sheet */
  volume: Float64Array;
  /** m² of skin */
  skin: Float64Array;
  closed: Uint8Array;
  /** drawn with its faces turned inwards */
  inverted: Uint8Array;
  /** its length and its two other measures, longest first (m) */
  long: Float32Array; wide: Float32Array; thin: Float32Array;
  /** an open sheet with no bend in it */
  flat: Uint8Array;
  /** the middle of its skin: x y z */
  middle: Float64Array;
  /** triangles with a corner that is no number at all */
  broken: number;
}

const GRAIN = 1 / 2000;
export function piecesOf(s: Shapes): Pieces {
  const { tri } = s, nt = tri.length / 9, up = new Int32Array(nt), find = (i: number): number => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  for (let i = 0; i < nt; i++) up[i] = i;
  const bad = new Uint8Array(nt); let broken = 0;
  for (let t = 0; t < nt; t++) for (let k = 0; k < 9; k++) if (!Number.isFinite(tri[t * 9 + k])) { bad[t] = 1; broken++; break; }
  // corners that are the same corner
  const nv = nt * 3, size = 1 << Math.ceil(Math.log2(Math.max(16, nv * 1.6))), slot = new Int32Array(size).fill(-1), corner = new Int32Array(nv), qx = new Int32Array(3);
  const same = (a: number, b: number): boolean => { for (let k = 0; k < 3; k++) if (Math.abs(tri[a * 3 + k] - tri[b * 3 + k]) > GRAIN) return false; return true; };
  for (let v = s.land * 3; v < nv; v++) {
    for (let k = 0; k < 3; k++) qx[k] = Math.round(tri[v * 3 + k] / GRAIN);
    let h = (Math.imul(qx[0], 73856093) ^ Math.imul(qx[1], 19349663) ^ Math.imul(qx[2], 83492791)) >>> 0; h = (h ^ (h >>> 15)) & (size - 1);
    while (slot[h] >= 0 && !same(slot[h], v)) h = (h + 1) & (size - 1);
    if (slot[h] < 0) slot[h] = v;
    corner[v] = slot[h];
  }
  // Triangles that share an edge are one piece. Where four or more meet on one edge (two boxes stacked exactly), they pair up in
  // the order they were drawn, so that two boxes stay two pieces.
  const ne = nt * 3, es = 1 << Math.ceil(Math.log2(Math.max(16, ne * 1.6))), eslot = new Int32Array(es).fill(-1), open = new Uint8Array(ne);
  const ends = (e: number): [number, number] => { const t = (e / 3) | 0, i = e % 3, a = corner[t * 3 + i], b = corner[t * 3 + ((i + 1) % 3)]; return a < b ? [a, b] : [b, a]; };
  for (let t = s.land; t < nt; t++) { if (bad[t]) continue; for (let i = 0; i < 3; i++) {
    const e = t * 3 + i, [a, b] = ends(e); if (a === b) continue;
    let h = (Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b)) >>> 0; h = (h ^ (h >>> 13)) & (es - 1);
    for (;;) {
      const f = eslot[h]; if (f < 0) { eslot[h] = e; open[e] = 1; break; }
      const [c, d] = ends(f); if (c !== a || d !== b) { h = (h + 1) & (es - 1); continue; }
      if (open[f]) { open[f] = 0; const x = find(t), y = find((f / 3) | 0); if (x !== y) up[Math.max(x, y)] = Math.min(x, y); }
      else { eslot[h] = e; open[e] = 1; }
      break;
    }
  } }
  const of = new Int32Array(nt).fill(-1), id = new Int32Array(nt).fill(-1); let n = 0;
  for (let t = s.land; t < nt; t++) { if (bad[t]) continue; const r = find(t); if (id[r] < 0) id[r] = n++; of[t] = id[r]; }
  const box = new Float32Array(n * 6), volume = new Float64Array(n), skin = new Float64Array(n), closed = new Uint8Array(n).fill(1), inverted = new Uint8Array(n);
  for (let p = 0; p < n; p++) for (let k = 0; k < 3; k++) { box[p * 6 + k] = Infinity; box[p * 6 + 3 + k] = -Infinity; }
  const mean = new Float64Array(n * 3), facing = new Float64Array(n * 3), flat = new Uint8Array(n), cov = new Float64Array(n * 6);
  for (let t = s.land; t < nt; t++) {
    const p = of[t]; if (p < 0) continue;
    for (let i = 0; i < 9; i++) { const v = tri[t * 9 + i], k = i % 3; if (v < box[p * 6 + k]) box[p * 6 + k] = v; if (v > box[p * 6 + 3 + k]) box[p * 6 + 3 + k] = v; }
    for (let i = 0; i < 3; i++) if (open[t * 3 + i]) closed[p] = 0;
  }
  const c = [0, 0, 0], e = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let t = s.land; t < nt; t++) {
    const p = of[t]; if (p < 0) continue;
    // measured from the piece's own middle, so that a thing far from 0 keeps its volume
    for (let k = 0; k < 3; k++) { c[k] = (box[p * 6 + k] + box[p * 6 + 3 + k]) / 2; for (let i = 0; i < 3; i++) e[i * 3 + k] = tri[t * 9 + i * 3 + k] - c[k]; }
    const ax = e[3] - e[0], ay = e[4] - e[1], az = e[5] - e[2], bx = e[6] - e[0], by = e[7] - e[1], bz = e[8] - e[2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, a = Math.hypot(nx, ny, nz) / 2;
    volume[p] += (e[0] * nx + e[1] * ny + e[2] * nz) / 6; skin[p] += a;
    { const s = nx + ny * 1e-3 + nz * 1e-6 < 0 ? -0.5 : 0.5; facing[p * 3] += nx * s; facing[p * 3 + 1] += ny * s; facing[p * 3 + 2] += nz * s; }
    // the spread of its skin about that middle, which says which way it is long
    for (let i = 0; i < 3; i++) { const x = e[i * 3], y = e[i * 3 + 1], z = e[i * 3 + 2], w = a / 3; mean[p * 3] += w * x; mean[p * 3 + 1] += w * y; mean[p * 3 + 2] += w * z; cov[p * 6] += w * x * x; cov[p * 6 + 1] += w * y * y; cov[p * 6 + 2] += w * z * z; cov[p * 6 + 3] += w * x * y; cov[p * 6 + 4] += w * y * z; cov[p * 6 + 5] += w * z * x; }
  }
  const axis = new Float32Array(n * 3), lo = new Float32Array(n).fill(Infinity), hi = new Float32Array(n).fill(-Infinity);
  for (let p = 0; p < n; p++) {
    if (volume[p] < 0) { inverted[p] = closed[p]; volume[p] = -volume[p]; }
    if (!closed[p]) { volume[p] = 0; if (Math.hypot(facing[p * 3], facing[p * 3 + 1], facing[p * 3 + 2]) > 0.98 * skin[p]) flat[p] = 1; }
    const w = skin[p] || 1, m = [mean[p * 3] / w, mean[p * 3 + 1] / w, mean[p * 3 + 2] / w], [xx, yy, zz, xy, yz, zx] = [0, 1, 2, 3, 4, 5].map((k) => cov[p * 6 + k] / w - [m[0] * m[0], m[1] * m[1], m[2] * m[2], m[0] * m[1], m[1] * m[2], m[2] * m[0]][k]);
    let x = Math.sqrt(Math.max(0, xx)) + 1e-9, y = Math.sqrt(Math.max(0, yy)) * (xy < 0 ? -1 : 1) + 1e-9, z = Math.sqrt(Math.max(0, zz)) * (zx < 0 ? -1 : 1) + 1e-9;
    for (let i = 0; i < 14; i++) { const u = xx * x + xy * y + zx * z, v = xy * x + yy * y + yz * z, q = zx * x + yz * y + zz * z, l = Math.hypot(u, v, q) || 1; x = u / l; y = v / l; z = q / l; }
    axis[p * 3] = x; axis[p * 3 + 1] = y; axis[p * 3 + 2] = z;
  }
  for (let t = s.land; t < nt; t++) { const p = of[t]; if (p < 0) continue; for (let i = 0; i < 3; i++) { let d = 0; for (let k = 0; k < 3; k++) d += (tri[t * 9 + i * 3 + k] - (box[p * 6 + k] + box[p * 6 + 3 + k]) / 2) * axis[p * 3 + k]; if (d < lo[p]) lo[p] = d; if (d > hi[p]) hi[p] = d; } }
  const long = new Float32Array(n), wide = new Float32Array(n), thin = new Float32Array(n);
  for (let p = 0; p < n; p++) {
    const l = Math.max(1e-6, hi[p] - lo[p]); long[p] = l;
    if (!closed[p]) { wide[p] = skin[p] / l; thin[p] = 0; continue; }
    // a box as long as this with the same volume and the same skin
    const face = volume[p] / l, sum = Math.max(0, (skin[p] / 2 - face) / l), root = Math.sqrt(Math.max(0, sum * sum - 4 * face)); wide[p] = (sum + root) / 2; thin[p] = Math.max((sum - root) / 2, wide[p] ? Math.min(wide[p], face / wide[p]) : 0);
  }
  for (let p = 0; p < n; p++) for (let k = 0; k < 3; k++) mean[p * 3 + k] = mean[p * 3 + k] / (skin[p] || 1) + (box[p * 6 + k] + box[p * 6 + 3 + k]) / 2;
  return { n, of, flat, middle: mean, box, volume, skin, closed, inverted, long, wide, thin, broken };
}

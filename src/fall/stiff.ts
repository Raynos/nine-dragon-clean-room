// How far stiff blocks on springs move under a load: K u = f, solved outright, with no rule about what breaks in it. The building is
// halved again and again by where its blocks are; each cut is one small full matrix, and what lies on both sides of it is worked
// out first. When a few joints change, only the matrices over them are done again.

/** what each joint does to its two blocks, and how stiff it is */
export interface Springs {
  /** 18 a joint: for each of its three directions, how a block's six movements (three along, three round) show there. A: its block a, B: b */ Ba: Float64Array; Bb: Float64Array;
  /** 9 a joint: its three directions */ jf: Float64Array;
  /** 6 a joint: stiffness along the three, and round the three */ kl: Float64Array;
  /** 6 a block: a little hold of its own, so that a loose one has an answer too: a very large one */ dg: Float64Array;
  /** which joints there still are */ on: Uint8Array;
}
export class Stiff {
  /** full matrices: how many, how many numbers in them, the side of the largest */ readonly fronts: number; size = 0; readonly most: number;
  private readonly ord: Int32Array; private readonly front: Int32Array; private readonly first: Int32Array; private readonly up: Int32Array; private readonly rows: Int32Array[] = []; private readonly kids: number[][]; private readonly rel: (Int32Array | null)[]; private readonly joints: number[][]; private readonly place: Int32Array;
  private readonly L: Float64Array[]; private readonly U: Float64Array[]; private readonly buf: Float64Array; private readonly x: Float64Array; private readonly x3: Float64Array; private readonly stale: Uint8Array;
  /** n blocks at pos (3 each); joints ja (-1: earth), jb */
  constructor(readonly n: number, pos: ArrayLike<number>, ja: ArrayLike<number>, jb: ArrayLike<number>, leaf = 8) {
    const m = ja.length, deg = new Int32Array(n + 1); for (let j = 0; j < m; j++) if (ja[j] >= 0) { deg[ja[j] + 1]++; deg[jb[j] + 1]++; } for (let i = 0; i < n; i++) deg[i + 1] += deg[i]; const at = deg.slice(), nb = new Int32Array(deg[n]); for (let j = 0; j < m; j++) if (ja[j] >= 0) { nb[at[ja[j]]++] = jb[j]; nb[at[jb[j]]++] = ja[j]; }
    const side = new Int8Array(n).fill(-1), sets: number[][] = [], cut = (ids: number[]): void => {
      if (ids.length <= leaf) { if (ids.length) sets.push(ids); return; } let best: { cost: number; o: number[]; h: number; sep: number[] } | null = null;
      for (let a = 0; a < 3; a++) { const o = Array.from(ids).sort((x, y) => pos[3 * x + a] - pos[3 * y + a] || x - y); for (const f of [.35, .42, .5, .58, .65]) { const h = Math.round(o.length * f); if (h < 1 || h >= o.length) continue; o.forEach((v, i) => { side[v] = i < h ? 0 : 1; }); const edge: number[][] = [[], []]; for (const v of o) { for (let e = deg[v]; e < deg[v + 1]; e++) if (side[nb[e]] >= 0 && side[nb[e]] !== side[v]) { edge[side[v]].push(v); break; } } const s = edge[0].length <= edge[1].length ? 0 : 1, c = edge[s].length, big = Math.max(h, o.length - h) / o.length, cost = (c + .5) * (1 + 2 * (big - .5) ** 2 * 4); if (!best || cost < best.cost) best = { cost, o, h, sep: edge[s] }; } }
      for (const v of ids) side[v] = -1; const { o, h, sep } = best!, S = new Set(sep), lo = o.slice(0, h).filter((v) => !S.has(v)), hi = o.slice(h).filter((v) => !S.has(v)); cut(lo); cut(hi); if (sep.length) sets.push(sep); };
    cut(Array.from({ length: n }, (_, i) => i)); const F = this.fronts = sets.length, where = new Int32Array(n), ord = this.ord = new Int32Array(n), front = this.front = new Int32Array(n), first = this.first = new Int32Array(F + 1); let c = 0; sets.forEach((s, f) => { first[f] = c; for (const v of s) { ord[c] = v; where[v] = c++; front[v] = f; } }); first[F] = c;
    const kids: number[][] = Array.from({ length: F }, () => []); this.up = new Int32Array(F).fill(-1); let most = 0;
    for (let f = 0; f < F; f++) { const s = new Set<number>(); for (const v of sets[f]) for (let e = deg[v]; e < deg[v + 1]; e++) if (where[nb[e]] >= first[f + 1]) s.add(where[nb[e]]); for (const k of kids[f]) { const r = this.rows[k]; for (let i = first[k + 1] - first[k]; i < r.length; i++) if (r[i] >= first[f + 1]) s.add(r[i]); } const own = first[f + 1] - first[f], r = new Int32Array(own + s.size); for (let i = 0; i < own; i++) r[i] = first[f] + i; r.set([...s].sort((a, b) => a - b), own); this.rows.push(r); if (s.size) { const p = front[ord[r[own]]]; this.up[f] = p; kids[p].push(f); } const N = 6 * r.length, K = 6 * own; this.size += N * K; most = Math.max(most, N); }
    this.kids = kids; this.L = this.rows.map((r, f) => new Float64Array(6 * r.length * 6 * (first[f + 1] - first[f]))); this.U = this.rows.map((r, f) => new Float64Array((6 * (r.length - first[f + 1] + first[f])) ** 2)); this.rel = this.rows.map((r, f) => { const p = this.up[f]; if (p < 0) return null; const own = first[f + 1] - first[f], q = this.rows[p], o = new Int32Array(r.length - own); let i = 0; for (let k = own; k < r.length; k++) { while (q[i] !== r[k]) i++; o[k - own] = i; } return o; });
    this.joints = Array.from({ length: F }, (): number[] => []); this.place = new Int32Array(2 * m).fill(-1); for (let j = 0; j < m; j++) { const f = ja[j] < 0 ? front[jb[j]] : Math.min(front[ja[j]], front[jb[j]]); this.joints[f].push(j); const r = this.rows[f], find = (v: number): number => { const w = where[v]; if (w < first[f + 1]) return w - first[f]; let lo = first[f + 1] - first[f], hi = r.length - 1; while (lo < hi) { const h = lo + hi >> 1; if (r[h] < w) lo = h + 1; else hi = h; } return lo; }; if (ja[j] >= 0) this.place[2 * j] = find(ja[j]); this.place[2 * j + 1] = find(jb[j]); }
    this.buf = new Float64Array(most * most); this.x = new Float64Array(6 * n); this.x3 = new Float64Array(18 * n); this.stale = new Uint8Array(F).fill(1); this.most = most; }
  /** a joint between these two, or this block, is not what it was */
  touch(ja: number, jb: number): void { this.stale[ja < 0 ? this.front[jb] : Math.min(this.front[ja], this.front[jb])] = 1; }
  touchBlock(i: number): void { this.stale[this.front[i]] = 1; }
  /** Works out again whatever was touched. Returns how many matrices that took */
  factor(S: Springs): number {
    const { fronts: F, rows, first, kids, up, rel, buf: A, stale } = this; let did = 0;
    for (let f = 0; f < F; f++) if (stale[f] && up[f] >= 0) stale[up[f]] = 1;
    for (let f = 0; f < F; f++) { if (!stale[f]) continue; stale[f] = 0; did++; const own = first[f + 1] - first[f], N = 6 * rows[f].length, K = 6 * own; A.fill(0, 0, N * N);
      for (let b = 0; b < own; b++) { const i = this.ord[first[f] + b]; for (let c = 0; c < 6; c++) A[(6 * b + c) * (N + 1)] = S.dg[6 * i + c]; }
      for (const j of this.joints[f]) if (S.on[j]) { const pa = this.place[2 * j], pb = this.place[2 * j + 1]; spring(A, N, pb, pb, S.Bb, S.Bb, S.kl, S.jf, j, 1); if (pa >= 0) { spring(A, N, pa, pa, S.Ba, S.Ba, S.kl, S.jf, j, 1); if (pa > pb) spring(A, N, pa, pb, S.Ba, S.Bb, S.kl, S.jf, j, -1); else spring(A, N, pb, pa, S.Bb, S.Ba, S.kl, S.jf, j, -1); } }
      for (const k of kids[f]) { const r = rel[k]!, u = this.U[k], w = 6 * r.length; for (let x = 0; x < r.length; x++) for (let xx = 0; xx < 6; xx++) { const to = (6 * r[x] + xx) * N, fr = (6 * x + xx) * w; for (let y = 0; y <= x; y++) { const q = to + 6 * r[y], p = fr + 6 * y; A[q] += u[p]; A[q + 1] += u[p + 1]; A[q + 2] += u[p + 2]; A[q + 3] += u[p + 3]; A[q + 4] += u[p + 4]; A[q + 5] += u[p + 5]; } } }
      chol(A, N, K); const L = this.L[f]; for (let i = 0; i < N; i++) { const o = i * N; for (let c = 0, e = i < K ? i + 1 : K; c < e; c++) L[i * K + c] = A[o + c]; } const U = this.U[f], w = N - K; for (let i = 0; i < w; i++) { const o = (i + K) * N + K; for (let c = 0; c <= i || c % 6; c++) U[i * w + c] = c <= i ? A[o + c] : 0; } }
    return did; }
  /** How far each block goes, six numbers each, under each of the loads f. Three at once cost little more than one: it is reading the matrices that takes the time */
  solve(f: readonly Float64Array[], u: readonly Float64Array[]): void {
    let q = 0; for (; q + 2 < f.length; q += 3) this.three(f[q], f[q + 1], f[q + 2], u[q], u[q + 1], u[q + 2]); for (; q < f.length; q++) this.one(f[q], u[q]); }
  private one(f: Float64Array, u: Float64Array): void {
    const { x, rows, first, ord, n, fronts: F } = this; for (let i = 0; i < n; i++) for (let c = 0; c < 6; c++) x[6 * i + c] = f[6 * ord[i] + c];
    for (let q = 0; q < F; q++) { const L = this.L[q], r = rows[q], K = 6 * (first[q + 1] - first[q]), N = 6 * r.length, b = 6 * first[q]; for (let i = 0; i < K; i++) { let s = x[b + i]; const o = i * K; for (let c = 0; c < i; c++) s -= L[o + c] * x[b + c]; x[b + i] = s / L[o + i]; } for (let i = K; i < N; i++) { let s = 0; const o = i * K; for (let c = 0; c < K; c++) s += L[o + c] * x[b + c]; x[6 * r[i / 6 | 0] + i % 6] -= s; } }
    for (let q = F - 1; q >= 0; q--) { const L = this.L[q], r = rows[q], K = 6 * (first[q + 1] - first[q]), N = 6 * r.length, b = 6 * first[q]; for (let i = K; i < N; i++) { const s = x[6 * r[i / 6 | 0] + i % 6], o = i * K; if (s) for (let c = 0; c < K; c++) x[b + c] -= L[o + c] * s; } for (let i = K - 1; i >= 0; i--) { const o = i * K, s = x[b + i] /= L[o + i]; for (let c = 0; c < i; c++) x[b + c] -= L[o + c] * s; } }
    for (let i = 0; i < n; i++) for (let c = 0; c < 6; c++) u[6 * ord[i] + c] = x[6 * i + c]; }
  private three(f0: Float64Array, f1: Float64Array, f2: Float64Array, u0: Float64Array, u1: Float64Array, u2: Float64Array): void {
    const { x3: x, rows, first, ord, n, fronts: F } = this; for (let i = 0; i < n; i++) for (let c = 0; c < 6; c++) { const o = 18 * i + 3 * c, g = 6 * ord[i] + c; x[o] = f0[g]; x[o + 1] = f1[g]; x[o + 2] = f2[g]; }
    for (let q = 0; q < F; q++) { const L = this.L[q], r = rows[q], K = 6 * (first[q + 1] - first[q]), N = 6 * r.length, b = 18 * first[q];
      for (let i = 0; i < N; i++) { const o = i * K, to = i < K ? b + 3 * i : 18 * r[i / 6 | 0] + 3 * (i % 6), e = i < K ? i : K; let s = 0, t = 0, v = 0; for (let c = 0, y = b; c < e; c++, y += 3) { const l = L[o + c]; s += l * x[y]; t += l * x[y + 1]; v += l * x[y + 2]; } const d = i < K ? 1 / L[o + i] : 1; x[to] = (x[to] - s) * d; x[to + 1] = (x[to + 1] - t) * d; x[to + 2] = (x[to + 2] - v) * d; } }
    for (let q = F - 1; q >= 0; q--) { const L = this.L[q], r = rows[q], K = 6 * (first[q + 1] - first[q]), N = 6 * r.length, b = 18 * first[q];
      for (let i = N - 1; i >= 0; i--) { const o = i * K, at = i < K ? b + 3 * i : 18 * r[i / 6 | 0] + 3 * (i % 6), e = i < K ? i : K; if (i < K) { const d = 1 / L[o + i]; x[at] *= d; x[at + 1] *= d; x[at + 2] *= d; } const s = x[at], t = x[at + 1], v = x[at + 2]; for (let c = 0, y = b; c < e; c++, y += 3) { const l = L[o + c]; x[y] -= l * s; x[y + 1] -= l * t; x[y + 2] -= l * v; } } }
    for (let i = 0; i < n; i++) for (let c = 0; c < 6; c++) { const o = 18 * i + 3 * c, g = 6 * ord[i] + c; u0[g] = x[o]; u1[g] = x[o + 1]; u2[g] = x[o + 2]; } }
}
const spring = (A: Float64Array, N: number, p: number, q: number, X: Float64Array, Y: Float64Array, kl: Float64Array, jf: Float64Array, j: number, s: number): void => { for (let e = 0; e < 3; e++) { const k = s * kl[6 * j + e], t = s * kl[6 * j + 3 + e], a = 18 * j + 6 * e, f = 9 * j + 3 * e; for (let x = 0; x < 6; x++) { const o = (6 * p + x) * N + 6 * q, kx = k * X[a + x], tx = x > 2 ? t * jf[f + x - 3] : 0; for (let y = 0; y < 6; y++) A[o + y] += kx * Y[a + y] + (y > 2 ? tx * jf[f + y - 3] : 0); } } };
/** the first K columns of an N x N lower half, and what they take from the rest */
const NB = 48; const chol = (A: Float64Array, N: number, K: number): void => {
  for (let p = 0; p < K; p += NB) { const e = Math.min(p + NB, K);
    for (let i = p; i < N; i++) { const o = i * N, end = i < e ? i : e; for (let j = p; j < end; j++) { const q = j * N; let s = A[o + j]; for (let c = p; c < j; c++) s -= A[o + c] * A[q + c]; A[o + j] = s / A[q + j]; } if (i < e) { let s = A[o + i]; for (let c = p; c < i; c++) s -= A[o + c] * A[o + c]; A[o + i] = Math.sqrt(s > 1e-12 ? s : 1e-12); } }
    let i = e; for (; i + 3 < N; i += 4) { // four rows by four columns: sixteen sums at once, which is as much as fits in the processor's own registers
      const a0 = i * N, a1 = a0 + N, a2 = a1 + N, a3 = a2 + N; for (let j = e; j < i + 4; j += 4) { const b0 = j * N, b1 = b0 + N, b2 = b1 + N, b3 = b2 + N, four = j + 3 < N;
        if (!four) { for (let r = 0; r < 4; r++) for (let c = j; c < N; c++) { let v = 0; for (let x = p; x < e; x++) v += A[a0 + r * N + x] * A[c * N + x]; A[a0 + r * N + c] -= v; } continue; }
        let s00 = 0, s01 = 0, s02 = 0, s03 = 0, s10 = 0, s11 = 0, s12 = 0, s13 = 0, s20 = 0, s21 = 0, s22 = 0, s23 = 0, s30 = 0, s31 = 0, s32 = 0, s33 = 0;
        for (let x = p; x < e; x++) { const u0 = A[a0 + x], u1 = A[a1 + x], u2 = A[a2 + x], u3 = A[a3 + x], v0 = A[b0 + x], v1 = A[b1 + x], v2 = A[b2 + x], v3 = A[b3 + x]; s00 += u0 * v0; s01 += u0 * v1; s02 += u0 * v2; s03 += u0 * v3; s10 += u1 * v0; s11 += u1 * v1; s12 += u1 * v2; s13 += u1 * v3; s20 += u2 * v0; s21 += u2 * v1; s22 += u2 * v2; s23 += u2 * v3; s30 += u3 * v0; s31 += u3 * v1; s32 += u3 * v2; s33 += u3 * v3; }
        A[a0 + j] -= s00; A[a0 + j + 1] -= s01; A[a0 + j + 2] -= s02; A[a0 + j + 3] -= s03; A[a1 + j] -= s10; A[a1 + j + 1] -= s11; A[a1 + j + 2] -= s12; A[a1 + j + 3] -= s13; A[a2 + j] -= s20; A[a2 + j + 1] -= s21; A[a2 + j + 2] -= s22; A[a2 + j + 3] -= s23; A[a3 + j] -= s30; A[a3 + j + 1] -= s31; A[a3 + j + 2] -= s32; A[a3 + j + 3] -= s33; } }
    for (; i < N; i++) for (let j = e; j <= i; j++) { let s = 0; for (let x = p; x < e; x++) s += A[i * N + x] * A[j * N + x]; A[i * N + j] -= s; } } };

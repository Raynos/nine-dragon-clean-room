// The air check: does anything here hang in the air? It looks at the finished shapes only (shapes.ts), as an eye would, and asks
// of every part "what holds this up?". It is the second opinion. The plan has its own check, and the two share nothing.
//
// How it looks:
//   1. Which pieces really touch: skins within half a centimetre of each other, over a patch worth calling a seat.
//   2. Every piece is cut into upright strips, 4 m square. Strips that touch, one over another, are one stack.
//   3. From the ground it walks through whatever touches. Up and down is free. Sideways costs, and costs more through thin
//      things. What it cannot reach floats.
//   4. Of what it reached: how far out is it, is there support on both sides of it, and how thin is what carries it there?
//   5. Of every piece: could the patches it rests on hold its weight, or does it balance on a point, a stick or an edge?
//   6. Of everything that hangs on one single thing: can that one thing bear all of it?
//   7. Of every deck: is it thick enough for the weight that goes sideways through it?
//
// The way is measured from seat to seat, so a street of short pieces laid end to end is one street, as long as all of them.
//
// It is on the kind side: concrete as good as steel, and houses as light as houses. What fails here looks wrong to anybody.
import { piecesOf, type Pieces, type Shapes, type Made } from './shapes.ts';

/** metres, and what an eye allows */
export const RULES = {
  /** strips and search cells */
  cell: 4,
  /** two skins this near are touching; between small things (under 1 m), `near` */
  touch: 0.005, near: 0.03,
  /** a seat is at least this wide, or half as wide as the thinner of the two is thick */
  seat: 0.06,
  /** furthest out from everything that stands, with nothing on the other side */
  out: 8,
  /** a slab this deep (h) held at both ends spans as far as √(span · h) says: 47 m for 1 m, 26 m for 30 cm. Held at one end: half */
  span: 2200,
  /** what the strongest stuff bears: N/m² */
  bears: 2e8, rope: 6e8, stiff: 2e11,
  /** N/m³: solid things thinner than 1.5 m, and whole buildings; N/m² of open sheet */
  heavy: 24000, light: 4000, sheet: 500,
} as const;

/** what a deck of each stuff bears when it bends, N/m² over its whole depth. Concrete: with bars, 1% of it; old: half the bars */
export const BEARS = { steel: 2e8, mega: 5e7, rc: 2.2e7, rc_old: 1.1e7, timber: 1.5e7, brick: 1e6, stone: 1e6 } as const satisfies Record<Made, number>;
/** a deck that is too thin for what it carries if it is made of `of`: a finding, or only a warning when `Ask.later` says so */
export interface Weak { of: Made; /** nobody has said what it is made of */ guessed: boolean; at: [number, number, number]; box: [number, number, number, number, number, number]; /** metres its load goes sideways to what holds it, at most; how thick it is, and would have to be */ over: number; thick: number; need: number; /** tonnes that go sideways, not those that go straight down through it */ load: number; pieces: number[] }

export type Why = 'floats' | 'too far out' | 'too thin for its span' | 'balances' | 'its support is too thin';
export interface Finding {
  why: Why;
  /** in words, with metres */
  say: string;
  /** where to look, and the corners of the part */
  at: [number, number, number]; box: [number, number, number, number, number, number];
  /** metres across, for the worst first */
  size: number;
  pieces: number[];
}
export interface Report {
  ok: boolean;
  findings: Finding[];
  pieces: Pieces;
  counts: { triangles: number; pieces: number; strips: number; touching: number; inverted: number; broken: number };
  /** decks too thin for their load, by what they are made of, the worst first */
  weak: Weak[];
  /** buried under the land with nothing drawn beneath: taken to lie on rock */
  buried: number;
  /** the ground it stood things on */
  ground: string;
  ms: number;
}
export interface Ask {
  /** the height (m) of a flat bottom to the world that is not drawn; 'lowest' takes the lowest thing there is for ground, and says so */
  floor?: number | 'lowest';
  /** places in the open where somebody can stand, x y z. Air runs from them (and from the sky) as far as nothing drawn stops it: where it comes, there is no rock */
  open?: readonly (readonly number[])[];
  /** where rooms are cut in the rock, when that is known: middle x y z, half sizes, cos and sin of the turn. Then all else under the land is rock, and no air is run */
  caves?: readonly (readonly number[])[];
  /** how far apart (m) two skins may be and still touch: `RULES.touch` without it, 10 cm at most. A plan leaves such gaps for its joints */
  joint?: number;
  /** decks too thin by what they are made of are only listed in `weak`, and are no findings yet */
  later?: boolean;
}
/** a deck that is too thin, in words */
export const deck = (w: Weak): string => `${w.guessed ? 'concrete, for all we know' : w.of}, ${w.thick.toFixed(2)} m thick, carries ${Math.round(w.load)} t sideways, up to ${w.over.toFixed(1)} m, to what holds it; ${w.need.toFixed(2)} m would do`;

class Grow {
  a: Float64Array; n = 0; readonly w: number;
  constructor(w: number, first = 1024) { this.w = w; this.a = new Float64Array(first * w); }
  /** the place of a new row */
  row(): number { if ((this.n + 1) * this.w > this.a.length) { const b = new Float64Array(this.a.length * 2); b.set(this.a); this.a = b; } return this.n++ * this.w; }
}

/** cuts a polygon at `axis` = `at`, keeping the side `sign` points to. Returns the corners left */
function cut(p: Float64Array, n: number, axis: number, at: number, sign: number, out: Float64Array): number {
  let m = 0;
  for (let i = 0; i < n; i++) {
    const a = i * 3, b = ((i + 1) % n) * 3, da = (p[a + axis] - at) * sign, db = (p[b + axis] - at) * sign;
    if (da >= 0) { out[m * 3] = p[a]; out[m * 3 + 1] = p[a + 1]; out[m * 3 + 2] = p[a + 2]; m++; }
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const k = da / (da - db); for (let c = 0; c < 3; c++) out[m * 3 + c] = p[a + c] + (p[b + c] - p[a + c]) * k; out[m * 3 + axis] = at; m++; }
  }
  return m;
}
/** the same, at a plane through n·x = d, keeping n·x ≤ d */
function trim(p: Float64Array, n: number, nx: number, ny: number, nz: number, d: number, out: Float64Array): number {
  let m = 0;
  for (let i = 0; i < n; i++) {
    const a = i * 3, b = ((i + 1) % n) * 3, da = d - (p[a] * nx + p[a + 1] * ny + p[a + 2] * nz), db = d - (p[b] * nx + p[b + 1] * ny + p[b + 2] * nz);
    if (da >= 0) { out[m * 3] = p[a]; out[m * 3 + 1] = p[a + 1]; out[m * 3 + 2] = p[a + 2]; m++; }
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const k = da / (da - db); for (let c = 0; c < 3; c++) out[m * 3 + c] = p[a + c] + (p[b + c] - p[a + c]) * k; m++; }
  }
  return m;
}
const areaOf = (p: Float64Array, n: number): number => { let x = 0, y = 0, z = 0; for (let i = 1; i + 1 < n; i++) { const a = i * 3, b = a + 3, ux = p[a] - p[0], uy = p[a + 1] - p[1], uz = p[a + 2] - p[2], vx = p[b] - p[0], vy = p[b + 1] - p[1], vz = p[b + 2] - p[2]; x += uy * vz - uz * vy; y += uz * vx - ux * vz; z += ux * vy - uy * vx; } return Math.hypot(x, y, z) / 2; };
const key = (x: number, z: number): number => (x + 1048576) * 2097152 + (z + 1048576);

export function check(shapes: Shapes, ask: Ask = {}): Report {
  const began = performance.now(), { tri, land } = shapes, nt = tri.length / 9, S = RULES.cell, P = piecesOf(shapes), { of } = P;

  // ---- the triangles, cut at the walls of the cells. A reference: which triangle, which column, which cell of it, its corners there
  const MOST = 2 ** 20 - 2, cols = new Map<number, number>(), colX: number[] = [], colZ: number[] = [], REF = 9, refs = new Grow(REF, 65536), refCol = new Grow(1, 65536), refTri = new Grow(1, 65536), lands = new Grow(2, 1024);
  const column = (x: number, z: number): number => { const k = key(x, z); let c = cols.get(k); if (c === undefined) { cols.set(k, (c = colX.length)); colX.push(x); colZ.push(z); } return c; };
  const poly = [0, 1, 2, 3, 4, 5, 6].map(() => new Float64Array(64)), joint = Math.min(0.1, ask.joint ?? RULES.touch), E = Math.max(RULES.near, joint);
  /** every part of a triangle, by column and by storey, each a hand wider than its cell so that things either side of a wall meet */
  const spread = (t: number, put: (ix: number, iy: number, iz: number, p: Float64Array, n: number) => void): void => {
    const p0 = poly[0]; for (let k = 0; k < 9; k++) p0[k] = tri[t * 9 + k];
    const x0 = Math.floor((Math.min(p0[0], p0[3], p0[6]) - E) / S), x1 = Math.floor((Math.max(p0[0], p0[3], p0[6]) + E) / S);
    for (let ix = x0; ix <= x1; ix++) {
      let a = p0, n = 3; if (x0 !== x1) { n = cut(p0, 3, 0, ix * S - E, 1, poly[1]); n = cut(poly[1], n, 0, (ix + 1) * S + E, -1, poly[2]); a = poly[2]; } if (n < 3) continue;
      let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { const v = a[i * 3 + 2]; if (v < lo) lo = v; if (v > hi) hi = v; }
      const z0 = Math.floor((lo - E) / S), z1 = Math.floor((hi + E) / S);
      for (let iz = z0; iz <= z1; iz++) {
        let b = a, m = n; if (z0 !== z1) { m = cut(a, n, 2, iz * S - E, 1, poly[3]); m = cut(poly[3], m, 2, (iz + 1) * S + E, -1, poly[4]); b = poly[4]; } if (m < 3) continue;
        lo = Infinity; hi = -Infinity; for (let i = 0; i < m; i++) { const v = b[i * 3 + 1]; if (v < lo) lo = v; if (v > hi) hi = v; }
        const y0 = Math.floor((lo - E) / S), y1 = Math.floor((hi + E) / S);
        for (let iy = y0; iy <= y1; iy++) {
          let c = b, q = m; if (y0 !== y1) { q = cut(b, m, 1, iy * S - E, 1, poly[5]); q = cut(poly[5], q, 1, (iy + 1) * S + E, -1, poly[6]); c = poly[6]; } if (q < 3) continue;
          put(ix, iy, iz, c, q);
        }
      }
    }
  };
  let faraway = 0;
  const top = new Map<number, number[]>(); // the land's triangles, by column
  for (let t = 0; t < nt; t++) {
    if (t >= land && of[t] < 0) continue;
    let far = false; for (let k = 0; k < 9; k++) if (!(Math.abs(tri[t * 9 + k]) / S < MOST)) far = true;
    if (far) { faraway++; continue; }
    spread(t, (ix, iy, iz, p, n) => {
      const c = column(ix, iz), r = refs.row(), a = refs.a; refCol.a[refCol.row()] = c; refTri.a[refTri.row()] = t;
      a[r] = a[r + 1] = a[r + 2] = Infinity; a[r + 3] = a[r + 4] = a[r + 5] = -Infinity;
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = p[i * 3 + k]; if (v < a[r + k]) a[r + k] = v; if (v > a[r + 3 + k]) a[r + 3 + k] = v; }
      a[r + 6] = iy; a[r + 7] = areaOf(p, n); a[r + 8] = 0;
      if (t < land) { const g = top.get(c); if (!g) top.set(c, [t]); else if (g[g.length - 1] !== t) g.push(t); }
    });
  }
  const nr = refs.n, R = refs.a, RT = refTri.a, nc = colX.length;
  /** the land's height at a point, or -Infinity where there is none */
  const landAt = (c: number, x: number, z: number): number => {
    let y = -Infinity; for (const t of top.get(c) ?? []) { const v = under(tri, t, x, z); if (v !== null && v > y) y = v; } return y;
  };

  // ---- references in order of column, then piece
  const start = new Int32Array(nc + 1), order = new Int32Array(nr); for (let i = 0; i < nr; i++) start[refCol.a[i] + 1]++; for (let c = 0; c < nc; c++) start[c + 1] += start[c];
  { const at = start.slice(); for (let i = 0; i < nr; i++) order[at[refCol.a[i]]++] = i; }
  for (let c = 0; c < nc; c++) order.subarray(start[c], start[c + 1]).sort((a, b) => of[RT[a]] - of[RT[b]] || a - b);

  // ---- strips: the solid lengths of each piece in each column
  const N = 9 /* piece, column, y0, y1, x, z (its middle), area, wx, wz */, strips = new Grow(N, 65536), first = new Int32Array(nc + 1);
  const spans: [number, number][] = [], hits: number[] = [];
  for (let c = 0; c < nc; c++) {
    first[c] = strips.n; const cx0 = colX[c] * S, cz0 = colZ[c] * S, cx1 = cx0 + S, cz1 = cz0 + S;
    for (let i = start[c]; i < start[c + 1];) {
      const p = of[RT[order[i]]]; let j = i; while (j < start[c + 1] && of[RT[order[j]]] === p) j++;
      if (p < 0) { i = j; continue; }
      spans.length = 0; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, area = 0, flat = -1, most = 0;
      const mx = (P.box[p * 6] + P.box[p * 6 + 3]) / 2, mz = (P.box[p * 6 + 2] + P.box[p * 6 + 5]) / 2;
      for (let k = i; k < j; k++) {
        const r = order[k] * REF, a0 = Math.max(R[r], cx0), a1 = Math.min(R[r + 3], cx1), b0 = Math.max(R[r + 2], cz0), b1 = Math.min(R[r + 5], cz1);
        if (a1 < a0 || b1 < b0) continue;
        // a face that lies in the wall between two columns belongs to the side its piece is on
        if (a1 - a0 < 0.002 && ((a1 < cx0 + 0.002 && mx < cx0) || (a0 > cx1 - 0.002 && mx > cx1))) continue;
        if (b1 - b0 < 0.002 && ((b1 < cz0 + 0.002 && mz < cz0) || (b0 > cz1 - 0.002 && mz > cz1))) continue;
        if (a0 < x0) x0 = a0; if (a1 > x1) x1 = a1; if (b0 < z0) z0 = b0; if (b1 > z1) z1 = b1;
        spans.push([R[r + 1], R[r + 4]]); area += R[r + 7];
        const plan = (a1 - a0) * (b1 - b0) * (R[r + 4] - R[r + 1] < 0.5 * Math.hypot(a1 - a0, b1 - b0) ? 1 : 0.1); if (plan > most) { most = plan; flat = r; }
      }
      if (spans.length) {
        // inside a closed skin it is solid: a line straight down through it goes in and out by turns, whichever way its faces look
        if (P.closed[p] && flat >= 0) {
          hits.length = 0; const x = (Math.max(R[flat], cx0) + Math.min(R[flat + 3], cx1)) / 2 + 0.00137, z = (Math.max(R[flat + 2], cz0) + Math.min(R[flat + 5], cz1)) / 2 + 0.00091;
          let was = -1; for (let k = i; k < j; k++) { const t = RT[order[k]]; if (t === was) continue; was = t; const y = under(tri, t, x, z); if (y !== null) hits.push(y); if (hits.length > 40) break; }
          hits.sort((a, b) => a - b); if (hits.length % 2 === 0) for (let k = 0; k < hits.length; k += 2) spans.push([hits[k], hits[k + 1]]);
        }
        spans.sort((a, b) => a[0] - b[0]); let [y0, y1] = spans[0]; const from = strips.n, put = (): void => { const o = strips.row(), a = strips.a; a[o] = p; a[o + 1] = c; a[o + 2] = y0; a[o + 3] = y1; a[o + 4] = (x0 + x1) / 2; a[o + 5] = (z0 + z1) / 2; a[o + 6] = area; a[o + 7] = x1 - x0; a[o + 8] = z1 - z0; };
        for (const [a, b] of spans) { if (a > y1 + 0.02) { put(); y0 = a; y1 = b; } else if (b > y1) y1 = b; }
        put(); for (let k = from; k < strips.n; k++) strips.a[k * N + 6] /= strips.n - from;
      }
      i = j;
    }
  }
  first[nc] = strips.n;
  const ns = strips.n, T = strips.a, near8 = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  /** the strip of piece p in column c that is nearest to height y, or -1 */
  const strip = (c: number, p: number, y: number): number => {
    let lo = first[c], hi = first[c + 1]; while (lo < hi) { const m = (lo + hi) >> 1; if (T[m * N] < p) lo = m + 1; else hi = m; }
    let best = -1, bd = 0.05; for (; lo < first[c + 1] && T[lo * N] === p; lo++) { const d = Math.max(T[lo * N + 2] - y, y - T[lo * N + 3], 0); if (d < bd) { bd = d; best = lo; } } return best;
  };
  const stripNear = (c: number, p: number, y: number): number => { for (const [dx, dz] of near8) { const k = cols.get(key(colX[c] + dx, colZ[c] + dz)); if (k === undefined) continue; const s = strip(k, p, y); if (s >= 0) return s; } return -1; };

  // ---- links: 0, 1 the strips; 2 the kind (0: the same piece goes on, 1: they touch); 3 patch
  const links = new Grow(4, 65536), spot: number[] = [] /* by link, eight each: the middle of the seat in this column, 1 for a butt joint (side against side), and the seat's edges: x0 z0 x1 z1 */;
  for (let c = 0; c < nc; c++) for (const [dx, dz] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const d = cols.get(key(colX[c] + dx, colZ[c] + dz)); if (d === undefined) continue;
    let i = first[c], j = first[d]; while (i < first[c + 1] && j < first[d + 1]) {
      const p = T[i * N], q = T[j * N]; if (p < q) { i++; continue; } if (q < p) { j++; continue; }
      let i1 = i, j1 = j; while (i1 < first[c + 1] && T[i1 * N] === p) i1++; while (j1 < first[d + 1] && T[j1 * N] === p) j1++;
      for (let a = i; a < i1; a++) for (let b = j; b < j1; b++) if (T[a * N + 2] <= T[b * N + 3] + 0.01 && T[b * N + 2] <= T[a * N + 3] + 0.01) { const o = links.row(); links.a[o] = a; links.a[o + 1] = b; links.a[o + 2] = 0; links.a[o + 3] = -1; }
      i = i1; j = j1;
    }
  }

  // ---- which pieces touch, and over what patch: piece, piece, least x y z, most x y z, flat area, column, height
  const patches = new Grow(11, 16384), corners: (number[] | null)[] = [], a0 = new Float64Array(64), b0 = new Float64Array(64);
  const small = (p: number): boolean => P.long[p] < 1, epsOf = (p: number, q: number): number => (small(p) || small(q) ? E : joint);
  /** how far past the edge of a skin still counts as on it */
  const EDGE = 0.002;
  /** the part of triangle t within `e` of triangle u. Leaves its corners in a0 */
  const plane = new Float64Array(4);
  const planeOf = (u: number): boolean => { const o = u * 9, ax = tri[o + 3] - tri[o], ay = tri[o + 4] - tri[o + 1], az = tri[o + 5] - tri[o + 2], bx = tri[o + 6] - tri[o], by = tri[o + 7] - tri[o + 1], bz = tri[o + 8] - tri[o + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z); if (l < 1e-9) return false; x /= l; y /= l; z /= l; plane[0] = x; plane[1] = y; plane[2] = z; plane[3] = x * tri[o] + y * tri[o + 1] + z * tri[o + 2]; return true; };
  const meet = (t: number, u: number, e: number): number => {
    if (!planeOf(u)) return 0; const [x, y, z, d] = plane; let n = 3, lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 3; i++) { const o = t * 9 + i * 3, v = tri[o] * x + tri[o + 1] * y + tri[o + 2] * z - d; if (v < lo) lo = v; if (v > hi) hi = v; }
    if (lo > e || hi < -e) return 0;
    for (let k = 0; k < 9; k++) a0[k] = tri[t * 9 + k];
    if (hi > e || lo < -e) { n = trim(a0, n, x, y, z, d + e, b0); n = trim(b0, n, -x, -y, -z, e - d, a0); if (n < 3) return 0; }
    const o = u * 9; for (let i = 0; i < 3; i++) {
      const p = o + i * 3, q = o + ((i + 1) % 3) * 3, ex = tri[q] - tri[p], ey = tri[q + 1] - tri[p + 1], ez = tri[q + 2] - tri[p + 2]; let nx = ey * z - ez * y, ny = ez * x - ex * z, nz = ex * y - ey * x; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      n = trim(a0, n, nx, ny, nz, nx * tri[p] + ny * tri[p + 1] + nz * tri[p + 2] + EDGE, b0); if (n < 3) return 0; for (let k = 0; k < n * 3; k++) a0[k] = b0[k];
    }
    return n;
  };
  const touchCell = (list: Int32Array, c: number): void => {
    // the pieces in this cell, each with the corners of its part of it
    const g: { p: number; from: number; to: number; b: number[] }[] = [];
    for (let i = 0; i < list.length;) { const p = of[RT[list[i]]]; let j = i; const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (; j < list.length && of[RT[list[j]]] === p; j++) { const r = list[j] * REF; for (let k = 0; k < 3; k++) { if (R[r + k] < b[k]) b[k] = R[r + k]; if (R[r + 3 + k] > b[k + 3]) b[k + 3] = R[r + 3 + k]; } } g.push({ p, from: i, to: j, b }); i = j; }
    if (g.length < 2) return;
    g.sort((a, b) => a.b[0] - b.b[0]);
    for (let i = 0; i < g.length; i++) { const A = g[i]; for (let j = i + 1; j < g.length; j++) {
      const B = g[j]; if (B.b[0] > A.b[3] + E) break;
      if (B.b[1] > A.b[4] + E || A.b[1] > B.b[4] + E || B.b[2] > A.b[5] + E || A.b[2] > B.b[5] + E) continue;
      if (A.p < 0 || B.p < 0) { touchLand(list, A.p < 0 ? B : A, A.p < 0 ? A : B, c); continue; }
      const e = epsOf(A.p, B.p); pair(list, A, B, e, c);
    } }
  };
  type G = { p: number; from: number; to: number; b: number[] };
  const x0c = (c: number): number => colX[c] * S, z0c = (c: number): number => colZ[c] * S, pick: number[] = [], pick2: number[] = [];
  const pair = (list: Int32Array, A: G, B: G, e: number, c: number, into: 'pieces' | 'land' = 'pieces'): void => {
    const o = [0, 1, 2].map((k) => Math.max(A.b[k], B.b[k]) - e), h = [3, 4, 5].map((k) => Math.min(A.b[k], B.b[k]) + e); if (o[0] > h[0] || o[1] > h[1] || o[2] > h[2]) return;
    const gather = (g: G, out: number[]): void => { out.length = 0; for (let i = g.from; i < g.to; i++) { const r = list[i] * REF; if (R[r] <= h[0] && R[r + 3] >= o[0] && R[r + 1] <= h[1] && R[r + 4] >= o[1] && R[r + 2] <= h[2] && R[r + 5] >= o[2]) out.push(list[i]); } };
    gather(A, pick); if (!pick.length) return; gather(B, pick2); if (!pick2.length) return;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], pts: number[] = []; let area = 0, tests = 0; const plenty = small(A.p) || (B.p >= 0 && small(B.p)) ? 200 : 2000;
    outer: for (const i of pick) for (const j of pick2) {
      const q = i * REF, r = j * REF; if (R[q] > R[r + 3] + e || R[r] > R[q + 3] + e || R[q + 1] > R[r + 4] + e || R[r + 1] > R[q + 4] + e || R[q + 2] > R[r + 5] + e || R[r + 2] > R[q + 5] + e) continue;
      // (dressing is made of thousands of slivers: once they plainly touch, enough)
      if (++tests > plenty && hi[0] > -Infinity) break outer;
      const t = RT[i], u = RT[j], n = meet(t, u, e); if (!n) continue;
      let mx = 0, my = 0, mz = 0; for (let k = 0; k < n; k++) { mx += a0[k * 3]; my += a0[k * 3 + 1]; mz += a0[k * 3 + 2]; } mx /= n; my /= n; mz /= n;
      const face = areaOf(a0, n), o1 = t * 9, d = Math.abs((tri[o1 + 3] - tri[o1]) * plane[0] + (tri[o1 + 4] - tri[o1 + 1]) * plane[1] + (tri[o1 + 5] - tri[o1 + 2]) * plane[2]) + Math.abs((tri[o1 + 6] - tri[o1]) * plane[0] + (tri[o1 + 7] - tri[o1 + 1]) * plane[1] + (tri[o1 + 8] - tri[o1 + 2]) * plane[2]);
      const cx = Math.floor(mx / S) === colX[c] && Math.floor(mz / S) === colZ[c] && Math.floor(my / S) === R[q + 6];
      if (d <= 2 * e && cx) area += face;
      // the two skins cross, or lie on each other, in the plane of the second: a corner is moved into that plane, so that the
      // reach of the search does not count as breadth of the seat
      for (let k = 0; k < n; k++) { const v = a0[k * 3] * plane[0] + a0[k * 3 + 1] * plane[1] + a0[k * 3 + 2] * plane[2] - plane[3]; for (let a = 0; a < 3; a++) { const w = a0[k * 3 + a] - v * plane[a]; if (pts.length < 1200) pts.push(w); if (w < lo[a]) lo[a] = w; if (w > hi[a]) hi[a] = w; } }
    }
    if (hi[0] === -Infinity) return;
    seat(A.p, into === 'land' ? -1 : B.p, lo, hi, area, c, pts);
  };
  const seat = (p: number, q: number, lo: number[], hi: number[], area: number, c: number, pts: number[]): void => {
    corners.push(pts.length > 180 ? outermost(pts) : pts); const o = patches.row(), a = patches.a; a[o] = p; a[o + 1] = q; for (let k = 0; k < 3; k++) { a[o + 2 + k] = lo[k]; a[o + 5 + k] = hi[k]; } a[o + 8] = area; a[o + 9] = c; a[o + 10] = 0;
  };
  const touchLand = (list: Int32Array, A: G, L: G, c: number): void => pair(list, A, L, RULES.near, c, 'land');
  for (let c = 0; c < nc; c++) {
    const list = order.slice(start[c], start[c + 1]); if (list.length < 2) continue;
    list.sort((a, b) => R[a * REF + 6] - R[b * REF + 6] || of[RT[a]] - of[RT[b]]);
    for (let i = 0; i < list.length;) { const y = R[list[i] * REF + 6]; let j = i; while (j < list.length && R[list[j] * REF + 6] === y) j++; if (j - i > 1 && of[RT[list[i]]] !== of[RT[list[j - 1]]]) touchCell(list.subarray(i, j), c); i = j; }
  }
  // One seat may lie across many cells: judge the whole of it. A hair's breadth of overlap is no seat
  const whole = new Map<number, number[]>(), np = P.n, PA = patches.a;
  for (let i = 0; i < patches.n; i++) { const o = i * 11, k = (Math.min(PA[o], PA[o + 1]) + 1) * (np + 2) + Math.max(PA[o], PA[o + 1]), w = whole.get(k); if (w) w.push(i); else whole.set(k, [i]); }
  const good: { p: number; q: number; b: number[]; area: number; pts: number[] }[] = [], graze = new Set<number>(), accepted = new Map<number, number>();
  for (const [k, list] of whole) {
    const o0 = list[0] * 11, p = Math.min(PA[o0], PA[o0 + 1]), q = Math.max(PA[o0], PA[o0 + 1]), b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], pts = list.length === 1 ? corners[list[0]]! : list.flatMap((i) => corners[i]!); let flat = 0;
    for (const i of list) { for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], PA[i * 11 + 2 + a]); b[a + 3] = Math.max(b[a + 3], PA[i * 11 + 5 + a]); } flat += PA[i * 11 + 8]; corners[i] = null; }
    const ext = breadths(pts).map((v) => Math.max(0, v - 2 * EDGE)), thin = p < 0 ? P.thin[q] : Math.min(P.thin[p], P.thin[q]), wide = p < 0 ? P.wide[q] : Math.min(P.wide[p], P.wide[q]);
    if (ext[1] < Math.min(RULES.seat, thin / 2) || ext[0] < Math.min(RULES.seat, wide / 4)) { graze.add(q); if (p >= 0) graze.add(p); continue; }
    // (a sheet is as thick as a sheet: 2 cm)
    const all = ext[0] * Math.max(ext[1], Math.min(0.02, ext[0])), area = Math.max(1e-5, flat > 1e-6 && ext[2] < 0.02 ? Math.min(flat, all) : all);
    accepted.set(k, good.length); good.push({ p, q, b, area, pts: pts.length > 180 ? outermost(pts) : pts });
  }

  // ---- the ground
  const lowest = ask.floor === 'lowest' ? lowestOf(P) : ask.floor, held = new Uint8Array(ns), rooted = new Uint8Array(np); let buried = 0;
  for (let i = 0; i < patches.n; i++) {
    const o = i * 11, p = Math.min(PA[o], PA[o + 1]), q = Math.max(PA[o], PA[o + 1]), g = accepted.get((p + 1) * (np + 2) + q); if (g === undefined) continue; const y = (PA[o + 3] + PA[o + 6]) / 2, c = PA[o + 9];
    if (p < 0) {
      // it stands on the land, or goes into it. What only touches the land from beneath, as a roof in the rock does, does not hang from its skin
      const s = stripNear(c, q, y); if (s >= 0 && T[s * N + 3] > landAt(T[s * N + 1], T[s * N + 4], T[s * N + 5]) + 0.02) held[s] = rooted[q] = 1; continue;
    }
    const a = stripNear(c, p, y), b = stripNear(c, q, y); if (a < 0 || b < 0) continue; const l = links.row(); links.a[l] = a; links.a[l + 1] = b; links.a[l + 2] = 1; links.a[l + 3] = g;
    // where the two share ground in this column. One lies on the other if that is as much as a quarter of the smaller one's breadth; or it only leans on its side
    const lo = [0, 1].map((k) => Math.max(T[a * N + 4 + k] - T[a * N + 7 + k] / 2, T[b * N + 4 + k] - T[b * N + 7 + k] / 2)), hi = [0, 1].map((k) => Math.min(T[a * N + 4 + k] + T[a * N + 7 + k] / 2, T[b * N + 4 + k] + T[b * N + 7 + k] / 2)), lies = [0, 1].every((k) => hi[k] - lo[k] > 0.05 || hi[k] - lo[k] > 0.25 * Math.min(T[a * N + 7 + k], T[b * N + 7 + k]));
    const e0 = [0, 1].map((k) => Math.min(Math.max(PA[o + 2 + k * 2], lo[k]), hi[k])), e1 = [0, 1].map((k) => Math.max(Math.min(PA[o + 5 + k * 2], hi[k]), lo[k])), at = l * 2;
    spot[at] = (e0[0] + e1[0]) / 2; spot[at + 1] = y; spot[at + 2] = (e0[1] + e1[1]) / 2; spot[at + 3] = lies && PA[o + 6] - PA[o + 3] < 0.5 * Math.max(PA[o + 5] - PA[o + 2], PA[o + 7] - PA[o + 4]) ? 0 : 1; spot[at + 4] = e0[0]; spot[at + 5] = e0[1]; spot[at + 6] = e1[0]; spot[at + 7] = e1[1];
  }
  // (land that runs level through the inside of a thing touches none of its skin, and holds it all the same)
  if (land) for (let c = 0; c < nc; c++) { if (!top.has(c)) continue; for (let s = first[c]; s < first[c + 1]; s++) { const o = s * N; if (held[s] || !P.closed[T[o]]) continue; const y = landAt(c, T[o + 4], T[o + 5]); if (T[o + 2] < y - 0.02 && T[o + 3] > y + 0.02) held[s] = 1; } }
  // (a guessed floor is the undersides nearest the bottom: within half a metre of the lowest thing, with nothing beneath)
  if (lowest !== undefined) for (let c = 0; c < nc; c++) for (let s = first[c]; s < first[c + 1]; s++) {
    const y = T[s * N + 2]; if (y <= lowest + RULES.touch) { held[s] = 1; continue; } if (ask.floor !== 'lowest' || y > lowest + 0.5) continue;
    let clear = true; for (let u = first[c]; u < first[c + 1] && clear; u++) if (T[u * N + 2] < y - 0.001) clear = false; if (clear) held[s] = 1;
  }
  // wholly under the land: in the rock, if there is no room drawn beneath it and no air there
  const airy = !land ? () => false : ask.caves ? caved(ask.caves) : air();
  if (land) for (let c = 0; c < nc; c++) { if (!top.has(c)) continue; for (let s = first[c]; s < first[c + 1]; s++) {
    if (held[s]) continue; const o = s * N, y = landAt(c, T[o + 4], T[o + 5]); if (T[o + 3] > y + 0.02) continue;
    let clear = true; if (!ask.caves) for (let u = first[c]; u < first[c + 1] && clear; u++) if (u !== s && T[u * N + 2] < T[o + 2] - 0.001) clear = false;
    if (clear && !airy(T[o + 4], T[o + 2] - 0.01, T[o + 5])) { held[s] = 1; buried++; }
  } }

  // ---- things sunk whole into something solid: no skin touches, and yet it is held
  const up = new Int32Array(ns); for (let i = 0; i < ns; i++) up[i] = i; const find = (i: number): number => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  const join = (): void => { for (let i = 0; i < links.n; i++) { const a = find(links.a[i * 4]), b = find(links.a[i * 4 + 1]); if (a !== b) up[a] = b; } };
  join();
  const reach = new Uint8Array(ns); for (let s = 0; s < ns; s++) if (held[s]) reach[find(s)] = 1;
  const tried = new Set<number>();
  for (let c = 0; c < nc; c++) for (let i = start[c]; i < start[c + 1]; i++) {
    // one true corner of each piece that is not held: is it inside something closed, and is the piece no larger than that?
    const p = of[RT[order[i]]]; if (p < 0 || tried.has(p)) continue; const t = RT[order[i]] * 9, x = tri[t], y = tri[t + 1], z = tri[t + 2]; if (Math.floor(x / S) !== colX[c] || Math.floor(z / S) !== colZ[c]) continue;
    tried.add(p); const s = strip(c, p, y); if (s < 0 || reach[find(s)]) continue;
    for (let j = start[c]; j < start[c + 1];) {
      const q = of[RT[order[j]]]; let n = 0, was = -1; for (; j < start[c + 1] && of[RT[order[j]]] === q; j++) { const u = RT[order[j]]; if (u === was) continue; was = u; if (q < 0 || q === p) continue; const h = under(tri, u, x + 0.00013, z + 0.00007); if (h !== null && h > y) n++; }
      if (n % 2 === 0 || !P.closed[q]) continue; let within = true; for (let k = 0; k < 3; k++) if (P.box[p * 6 + k] < P.box[q * 6 + k] - 0.01 || P.box[p * 6 + 3 + k] > P.box[q * 6 + 3 + k] + 0.01) within = false;
      const u = within ? strip(c, q, y) : -1; if (u >= 0) { const l = links.row(); links.a[l] = s; links.a[l + 1] = u; links.a[l + 2] = 2; links.a[l + 3] = -1; }
    }
  }
  join(); reach.fill(0); for (let s = 0; s < ns; s++) if (held[s]) reach[find(s)] = 1;

  const weak: Weak[] = [], findings: Finding[] = [], L = links.a, nl = links.n;
  floaters();
  // ---- stacks, and the way out from the ground
  const stackUp = new Int32Array(ns); for (let i = 0; i < ns; i++) stackUp[i] = i; const stack = (i: number): number => { while (stackUp[i] !== i) { stackUp[i] = stackUp[stackUp[i]]; i = stackUp[i]; } return i; };
  for (let i = 0; i < nl; i++) if (L[i * 4 + 2] && T[L[i * 4] * N + 1] === T[L[i * 4 + 1] * N + 1]) { const a = stack(L[i * 4]), b = stack(L[i * 4 + 1]); if (a !== b) stackUp[a] = b; }
  const low = new Float64Array(ns).fill(Infinity), high = new Float64Array(ns).fill(-Infinity); for (let s = 0; s < ns; s++) { const r = stack(s); low[r] = Math.min(low[r], T[s * N + 2]); high[r] = Math.max(high[r], T[s * N + 3]); }
  const ropey = (p: number): boolean => P.wide[p] < 0.35 && P.long[p] > 6 * P.wide[p], deep = (s: number): number => { const r = stack(s); return Math.max(0.1, high[r] - low[r]); };
  const deg = new Int32Array(ns + 1); for (let i = 0; i < nl; i++) { deg[L[i * 4] + 1]++; deg[L[i * 4 + 1] + 1]++; } for (let s = 0; s < ns; s++) deg[s + 1] += deg[s];
  const nb = new Int32Array(nl * 2); { const at = deg.slice(); for (let i = 0; i < nl; i++) { nb[at[L[i * 4]]++] = i; nb[at[L[i * 4 + 1]]++] = i; } }
  const step = (l: number): number => { const a = L[l * 4] * N, b = L[l * 4 + 1] * N; return Math.hypot(T[a + 4] - T[b + 4], T[a + 5] - T[b + 5]); };
  const other = new Int32Array(nl * 2); for (let s = 0; s < ns; s++) for (let e = deg[s]; e < deg[s + 1]; e++) { const l = nb[e]; other[e] = L[l * 4] === s ? L[l * 4 + 1] : L[l * 4]; }
  const heap = new Int32Array(nl * 2 + ns + 1), hk = new Float64Array(nl * 2 + ns + 1), out = new Int32Array(ns), shut = new Uint8Array(ns);
  /** the cheapest way from the strips `from` to all `into` lets it. `price` is by link; it is the same both ways. Returns how many it reached, nearest first in `out` */
  const walk = (cost: Float64Array, from: ArrayLike<number>, price: Float64Array | ((l: number, s: number, t: number) => number), into: (s: number) => boolean, took?: (l: number, s: number, t: number) => void): number => {
    let n = 0, size = 0; shut.fill(0);
    const push = (s: number, k: number): void => { let i = size++; while (i) { const u = (i - 1) >> 1; if (hk[u] <= k) break; heap[i] = heap[u]; hk[i] = hk[u]; i = u; } heap[i] = s; hk[i] = k; };
    for (let i = 0; i < from.length; i++) push(from[i], cost[from[i]]);
    while (size) {
      const s: number = heap[0], t = heap[--size], tk = hk[size]; if (size) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= size) break; if (c + 1 < size && hk[c + 1] < hk[c]) c++; if (hk[c] >= tk) break; heap[i] = heap[c]; hk[i] = hk[c]; i = c; } heap[i] = t; hk[i] = tk; }
      if (shut[s]) continue; shut[s] = 1; out[n++] = s; const base = cost[s];
      for (let e = deg[s], end = deg[s + 1]; e < end; e++) { const u = other[e]; if (shut[u]) continue; const c = base + (typeof price === 'function' ? price(nb[e], s, u) : price[nb[e]]); if (c < cost[u] - 1e-9 && into(u)) { cost[u] = c; if (took) took(nb[e], s, u); push(u, c); } }
    }
    return n;
  };
  const cost = new Float64Array(ns).fill(Infinity), away = new Float64Array(ns), by = new Int32Array(ns).fill(-1), feet: number[] = []; for (let s = 0; s < ns; s++) if (held[s]) { cost[s] = 0; feet.push(s); }
  // The weight goes from seat to seat. So the way through a piece is measured from where it came in to where it goes out, and a
  // street of a hundred short pieces, end to end, is as long as one long piece. Straight up from what stands is free
  const inX = new Float64Array(ns), inY = new Float64Array(ns), inZ = new Float64Array(ns), bore = new Float64Array(ns); for (const s of feet) { inX[s] = T[s * N + 4]; inY[s] = T[s * N + 2]; inZ[s] = T[s * N + 5]; }
  /** metres sideways from where the way came into strip s to where it leaves by link l for strip t */
  const aside = (l: number, s: number, t: number): number => {
    const o = l * 4, q = l * 8; if (!L[o + 2]) return Math.hypot(inX[s] - T[t * N + 4], inZ[s] - T[t * N + 5]); if (L[o + 2] === 2) return 0;
    return spot[q + 3] || away[s] >= 1 || T[t * N + 3] < T[s * N + 3] - 0.01 ? Math.hypot(inX[s] - spot[q], inZ[s] - spot[q + 2]) : 0;
  };

  const fare = (l: number, s: number, t: number): number => {
    const o = l * 4, g = L[o + 3], p = T[s * N], d = aside(l, s, t), seat = L[o + 2] ? 0.0005 + (g >= 0 ? 0.0002 / Math.min(1, good[g].area + 0.001) : 0) : 0.0005;     const h = L[o + 2] ? deep(s) : Math.min(deep(s), deep(t)), rise = L[o + 2] === 2 ? 0 : Math.abs((L[o + 2] ? spot[l * 8 + 1] : (T[t * N + 2] + T[t * N + 3]) / 2) - inY[s]), slope = d > 0.5 ? rise / d : 0;
    // along a leg or an arch the weight goes down the length of it; along a rope it is pulled; along a beam it bends. (Of two ways as good, the one through the thicker thing)
    // Down a long stick is a way too, but the poorer one, or a drainpipe would carry the tower it is nailed to
    return seat + Math.min(0.02, 0.0005 / Math.max(1e-3, P.wide[p] * P.thin[p])) * (P.wide[p] < 1 ? rise : 0) + (ropey(p) ? d * 0.06 : (d / Math.sqrt(h)) * (P.thin[p] > 0.6 ? Math.max(0.05, 1 - slope / 0.35) : 1) + (d * 0.001) / Math.sqrt(P.thin[p] + 0.01));
  };
  const nd = walk(cost, feet, fare, () => true, (l, s, t) => { const o = l * 4, d = aside(l, s, t); bore[t] = d; away[t] = away[s] + d; by[t] = l; if (L[o + 2] === 1) { inX[t] = spot[l * 8]; inY[t] = spot[l * 8 + 1]; inZ[t] = spot[l * 8 + 2]; } else { inX[t] = T[t * N + 4]; inY[t] = (T[t * N + 2] + T[t * N + 3]) / 2; inZ[t] = T[t * N + 5]; } }), done = out.slice(0, nd);
  reaches();
  weights();
  const thin = worst(weak);
  if (!ask.later) for (const w of thin) if (!findings.some((f) => f.why === 'its support is too thin' && f.pieces.some((p) => w.pieces.includes(p)))) findings.push({ why: 'its support is too thin', say: `a deck of ${deck(w)}`, at: w.at, box: w.box, size: Math.hypot(w.box[3] - w.box[0], w.box[4] - w.box[1], w.box[5] - w.box[2]), pieces: w.pieces });
  findings.sort((a, b) => (a.why === 'floats' ? 0 : 1) - (b.why === 'floats' ? 0 : 1) || b.size - a.size);
  if (P.broken || faraway) findings.unshift({ why: 'floats', say: `${P.broken + faraway} triangles have a corner that is not a place (${P.broken} no number, ${faraway} further than ${Math.round((MOST * S) / 1e6)} thousand km)`, at: [0, 0, 0], box: [0, 0, 0, 0, 0, 0], size: 0, pieces: [] });
  let inverted = 0; for (let p = 0; p < P.n; p++) inverted += P.inverted[p];
  return {
    ok: !findings.length, findings, weak: thin, pieces: P, buried, counts: { triangles: nt, pieces: P.n, strips: ns, touching: good.length, inverted, broken: P.broken + faraway },
    ground: [land ? 'the land' : '', lowest !== undefined ? `${ask.floor === 'lowest' ? `the undersides at ${lowest.toFixed(2)} m, the lowest there are (a guess: no land is drawn)` : `a flat bottom at ${lowest.toFixed(2)} m`}` : ''].filter(Boolean).join(', and ') || 'none: no land is drawn, so nothing here can stand', ms: performance.now() - began,
  };

  /** is this place in one of the rooms cut in the rock? */
  function caved(caves: readonly (readonly number[])[]): (x: number, y: number, z: number) => boolean {
    return (x, y, z) => caves.some((h) => { const u = x - h[0], w = z - h[2]; return Math.abs(y - h[1]) < h[4] && Math.abs(u * h[6] - w * h[7]) < h[3] && Math.abs(u * h[7] + w * h[6]) < h[5]; });
  }

  /** where the air gets to under the land, in cubes of 2 m. A gap less than about 2 m wide does not let it through */
  function air(): (x: number, y: number, z: number) => boolean {
    const D = 2, b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = 0; i < nr; i++) if (RT[i] < land) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], R[i * REF + k]); b[k + 3] = Math.max(b[k + 3], R[i * REF + 3 + k]); }
    // down to 8 m under the lowest thing beneath the land, or the lowest open place
    for (let i = 0; i < nr; i++) { const r = i * REF; if (R[r] >= b[0] && R[r + 3] <= b[3] && R[r + 2] >= b[2] && R[r + 5] <= b[5] && R[r + 1] > b[1] - 1000) b[1] = Math.min(b[1], R[r + 1]); }
    for (const p of ask.open ?? []) if (p[0] > b[0] && p[0] < b[3] && p[2] > b[2] && p[2] < b[5]) b[1] = Math.min(b[1], p[1]);
    const x0 = Math.floor(b[0] / D), y0 = Math.floor(b[1] / D) - 4, z0 = Math.floor(b[2] / D), nx = Math.ceil(b[3] / D) - x0 + 1, ny = Math.ceil(b[4] / D) - y0 + 3, nz = Math.ceil(b[5] / D) - z0 + 1, total = nx * ny * nz; if (!(total < 1.2e8)) return () => false;
    const v = new Uint8Array(total), at = (i: number, j: number, k: number): number => (i * nz + k) * ny + j; // 1: something is there, 2: air
    for (let i = 0; i < nr; i++) {
      const r = i * REF, c = (k: number, o: number, n: number): [number, number] => [Math.max(0, Math.floor(R[r + k] / D) - o), Math.min(n - 1, Math.floor(R[r + 3 + k] / D) - o)], [i0, i1] = c(0, x0, nx), [j0, j1] = c(1, y0, ny), [k0, k1] = c(2, z0, nz);
      for (let a = i0; a <= i1; a++) for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) v[at(a, j, k)] = 1;
    }
    // (where there is no land there is no under the land: the air does not run round its edge)
    const over = new Uint8Array(nx * nz); for (let i = 0; i < nr; i++) if (RT[i] < land) { const r = i * REF; for (let a = Math.floor(R[r] / D) - x0; a <= Math.floor(R[r + 3] / D) - x0; a++) for (let k = Math.floor(R[r + 2] / D) - z0; k <= Math.floor(R[r + 5] / D) - z0; k++) if (a >= 0 && k >= 0 && a < nx && k < nz) over[a * nz + k] = 1; }
    for (let q = 0; q < nx * nz; q++) if (!over[q]) v.fill(1, q * ny, (q + 1) * ny);
    let todo = new Int32Array(65536), n = 0; const put = (o: number): void => { if (v[o]) return; v[o] = 2; if (n === todo.length) { const t = new Int32Array(n * 2); t.set(todo); todo = t; } todo[n++] = o; };
    for (let a = 0; a < nx; a++) for (let k = 0; k < nz; k++) put(at(a, ny - 1, k));
    for (const p of ask.open ?? []) { const a = Math.floor(p[0] / D) - x0, j = Math.floor(p[1] / D) - y0, k = Math.floor(p[2] / D) - z0; if (a < 0 || k < 0 || a >= nx || k >= nz) continue; for (let u = 0; u < 4; u++) if (j + u >= 0 && j + u < ny && !v[at(a, j + u, k)]) { put(at(a, j + u, k)); break; } }
    while (n) { const o = todo[--n], j = o % ny, q = (o - j) / ny, k = q % nz, a = (q - k) / nz; if (a > 0) put(o - ny * nz); if (a < nx - 1) put(o + ny * nz); if (k > 0) put(o - ny); if (k < nz - 1) put(o + ny); if (j > 0) put(o - 1); if (j < ny - 1) put(o + 1); }
    // (the first cube below that nothing is drawn in)
    return (x, y, z) => { const a = Math.floor(x / D) - x0, k = Math.floor(z / D) - z0; let j = Math.floor(y / D) - y0; if (a < 0 || k < 0 || a >= nx || k >= nz || j >= ny) return false; while (j > 0 && v[at(a, j, k)] === 1) j--; return j >= 0 && v[at(a, j, k)] === 2; };
  }

  /** what no way leads to from the ground, thing by thing */
  function floaters(): void {
    const groups = new Map<number, Set<number>>(); for (let s = 0; s < ns; s++) { const r = find(s); if (reach[r]) continue; let g = groups.get(r); if (!g) groups.set(r, (g = new Set())); g.add(T[s * N]); }
    const loose = new Set<number>(); for (const g of groups.values()) for (const p of g) loose.add(p);
    if (!loose.size) return;
    // the nearest other thing to each, a cell either side. For the largest few hundred: nobody reads more
    const spread = (g: Set<number>): number => { const b = bounds([...g]); return Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]); };
    const largest = new Set(groups.size > 300 ? [...groups].map(([r, g]): [number, number] => [r, spread(g)]).sort((a, b) => b[1] - a[1]).slice(0, 300).map((x) => x[0]) : groups.keys()), gap = new Map<number, [number, string]>();
    for (let s = 0; s < ns; s++) {
      const p = T[s * N]; if (!loose.has(p)) continue; const r = find(s); if (!largest.has(r)) continue; const o = s * N, c = T[o + 1];
      for (const [dx, dz] of near8) { const k = cols.get(key(colX[c] + dx, colZ[c] + dz)); if (k === undefined) continue; for (let u = first[k]; u < first[k + 1]; u++) {
        if (find(u) === r) continue; const w = u * N, gx = Math.max(0, Math.abs(T[o + 4] - T[w + 4]) - (T[o + 7] + T[w + 7]) / 2), gz = Math.max(0, Math.abs(T[o + 5] - T[w + 5]) - (T[o + 8] + T[w + 8]) / 2), gy = Math.max(0, T[w + 2] - T[o + 3], T[o + 2] - T[w + 3]), d = Math.hypot(gx, gy, gz), was = gap.get(r);
        if (!was || d < was[0]) gap.set(r, [d, gy > Math.max(gx, gz) ? (T[w + 2] > T[o + 3] ? 'above it' : 'below it') : 'beside it']);
      } const y = landAt(k, T[o + 4], T[o + 5]); if (dx === 0 && dz === 0 && y > -Infinity && T[o + 2] > y) { const was = gap.get(r); if (!was || T[o + 2] - y < was[0]) gap.set(r, [T[o + 2] - y, 'below it, the land']); } }
    }
    for (const [r, g] of groups) {
      const list = [...g], b = bounds(list), size = Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]), n = gap.get(r), grazes = list.some((p) => graze.has(p));
      const what = !largest.has(r) ? 'one of many' : n ? (n[0] < 0.001 || (grazes && n[0] < 0.05) ? 'it only grazes the thing beside it' : `the nearest thing is ${metres(n[0])} ${n[1]}`) : grazes ? 'it only grazes the edge of the land' : 'nothing is within 4 m of it';
      findings.push({ why: 'floats', say: `${list.length > 1 ? `${list.length} pieces together` : 'a piece'}, ${dims(b)}, touching nothing that stands; ${what}`, at: mid(b), box: b, size, pieces: list });
    }
  }

  /** what is reached, but only by going too far sideways through too little */
  function reaches(): void {
    // Is there support on every side? Looking each of eight ways: how far does it stick out past the furthest thing that stands
    // and that it hangs together with? A far support counts for less the longer and thinner the way to it is.
    const NEAR = 3, WAYS = 8, v = new Float64Array(ns); let any = false, slung = false;
    for (let s = 0; s < ns; s++) if (cost[s] < Infinity && away[s] >= NEAR) { any = true; break; }
    if (!any) return;
    const levers = (rope: number, firm: (s: number) => boolean): Float64Array => {
      const lever = new Float64Array(ns).fill(-Infinity), far = 1e7, dear = new Float64Array(nl), seeds: number[] = []; // (far: so that no cost is below 0)
      for (let l = 0; l < nl; l++) { const s = L[l * 4], t = L[l * 4 + 1]; dear[l] = L[l * 4 + 2] && !spot[l * 8 + 3] ? 0.001 : step(l) * (ropey(T[s * N]) ? rope : Math.min(1, 0.15 / Math.sqrt(Math.min(deep(s), deep(t))))); }
      // (only the last standing strips count: those beside one that does not stand)
      for (let s = 0; s < ns; s++) if (cost[s] < Infinity && firm(s)) for (let e = deg[s]; e < deg[s + 1]; e++) if (!firm(other[e])) { seeds.push(s); break; }
      const loose = (s: number): boolean => !firm(s);
      for (let w = 0; w < WAYS; w++) {
        const cx = Math.cos((w / WAYS) * 2 * Math.PI), cz = Math.sin((w / WAYS) * 2 * Math.PI);
        v.fill(Infinity); for (const s of seeds) v[s] = far - T[s * N + 4] * cx - T[s * N + 5] * cz;
        const n = walk(v, seeds, dear, loose); for (let i = 0; i < n; i++) { const s = out[i], d = T[s * N + 4] * cx + T[s * N + 5] * cz + v[s] - far; if (d > lever[s]) lever[s] = d; }
      }
      return lever;
    };
    // what hangs on a rope goes by that rope: which must be held at both ends, and then counts as standing
    const from = new Int32Array(ns).fill(-1); for (const t of done) { const l = by[t]; if (l < 0) continue; const s = L[l * 4] === t ? L[l * 4 + 1] : L[l * 4]; from[t] = ropey(T[s * N]) ? s : from[s]; if (from[t] >= 0) slung = true; }
    // (a rope is no prop: anything else that leans on one far away gets nothing from it)
    const stands = (s: number): boolean => away[s] < NEAR, lever = levers(3, stands), roped = slung ? levers(0.15, stands) : lever, slings = slung ? levers(3, (s) => stands(s) || (ropey(T[s * N]) && roped[s] <= RULES.out)) : lever;
    const bad = new Map<number, [Why, number]>(), half = Math.sqrt(RULES.span) / 2;
    for (let s = 0; s < ns; s++) {
      if (!(cost[s] < Infinity) || away[s] < NEAR || ropey(T[s * N])) continue; const out = from[s] < 0 ? lever[s] : slings[s];
      if (out > RULES.out) bad.set(s, ['too far out', out]);
      else if (cost[s] > (out > away[s] * 0.35 ? half / 2 : half)) bad.set(s, ['too thin for its span', away[s]]);
    }
    // neighbours in the same trouble are one finding
    const seen = new Set<number>();
    for (const s of bad.keys()) {
      if (seen.has(s)) continue; const [why] = bad.get(s)!, pieces = new Set<number>(), todo = [s]; seen.add(s); let worst = s, count = 0; const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      while (todo.length) { const u = todo.pop()!, o = u * N; count++; pieces.add(T[o]); if (bad.get(u)![1] > bad.get(worst)![1]) worst = u; b[0] = Math.min(b[0], T[o + 4] - T[o + 7] / 2); b[3] = Math.max(b[3], T[o + 4] + T[o + 7] / 2); b[1] = Math.min(b[1], T[o + 2]); b[4] = Math.max(b[4], T[o + 3]); b[2] = Math.min(b[2], T[o + 5] - T[o + 8] / 2); b[5] = Math.max(b[5], T[o + 5] + T[o + 8] / 2);
        for (let e = deg[u]; e < deg[u + 1]; e++) { const l = nb[e], t = L[l * 4] === u ? L[l * 4 + 1] : L[l * 4]; if (!seen.has(t) && bad.get(t)?.[0] === why) { seen.add(t); todo.push(t); } } }
      const o = worst * N, at: [number, number, number] = [T[o + 4], T[o + 2], T[o + 5]], m = bad.get(worst)![1], h = deep(worst), c = T[o + 1];
      let next = landAt(c, at[0], at[2]); for (let u = first[c]; u < first[c + 1]; u++) if (T[u * N + 3] < at[1] - 0.001 && stack(u) !== stack(worst)) next = Math.max(next, T[u * N + 3]); const below = next > -Infinity && next < at[1] ? `; the next thing under it is ${metres(at[1] - next)} down` : '; nothing at all is under it';
      findings.push({ why, at, box: b as Finding['box'], size: Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]), pieces: [...pieces],
        say: why === 'too far out' ? `${dims(b)}, hanging out ${metres(m)} past the last thing that holds it, with nothing on the other side${below}` : `${dims(b)}, ${metres(h)} deep, and ${metres(m)} from the nearest thing that stands${below}` });
    }
  }

  /** does strip s lie wholly inside one other solid thing? Of two alike the later does */
  function within(s: number): boolean {
    const o = s * N, c = T[o + 1]; if (!P.closed[T[o]]) return false;
    for (let u = first[c]; u < first[c + 1]; u++) { const q = u * N; if (T[q] === T[o] || !P.closed[T[q]] || T[q + 2] > T[o + 2] + 0.001 || T[q + 3] < T[o + 3] - 0.001) continue; if ([4, 5].every((k) => Math.abs(T[o + k] - T[q + k]) <= (T[q + k + 3] - T[o + k + 3]) / 2 + 0.001) && (u < s || T[q + 3] - T[q + 2] > T[o + 3] - T[o + 2] + 0.002 || T[q + 7] * T[q + 8] > T[o + 7] * T[o + 8] + 0.001)) return true; }
    return false;
  }

  /** how many times as deep as strip s is what it is one body with: things that begin where it does, go on past its top, and lie over nearly all of it, as the steps of a solid stair do. What holds it (`holder`) is no part of it */
  function full(s: number, holder = -1): number {
    const o = s * N, c = T[o + 1], h = T[o + 3] - T[o + 2]; let hi = T[o + 3];
    for (let u = first[c]; u < first[c + 1]; u++) { const q = u * N; if (u === s || T[q] === holder || T[q + 3] <= hi || T[q + 2] > T[o + 2] + h / 2 || !P.closed[T[q]]) continue; let part = 1; for (const k of [0, 1]) part *= Math.max(0, Math.min(T[o + 4 + k] + T[o + 7 + k] / 2, T[q + 4 + k] + T[q + 7 + k] / 2) - Math.max(T[o + 4 + k] - T[o + 7 + k] / 2, T[q + 4 + k] - T[q + 7 + k] / 2)) / Math.max(1e-6, T[o + 7 + k]); if (part > 0.8) hi = T[q + 3]; }
    return (hi - T[o + 2]) / h;
  }

  /** what carries much must be thick: every deck under the weight that goes sideways through it to get to the ground */
  function slabs(load: Float64Array): void {
    /** the open metres between two seats, seen from above: between their edges in this column, or between the whole outlines */
    const rings = new Map<number, number[]>(), ring = (g: number): number[] => { let r = rings.get(g); if (!r) rings.set(g, (r = hull(good[g].pts))); return r; };
    const between = (l: number, m: number): number => {
      const a = l * 8, b = m * 8, g = L[l * 4 + 3], k = L[m * 4 + 3]; let gap = Math.hypot(Math.max(0, spot[a + 4] - spot[b + 6], spot[b + 4] - spot[a + 6]), Math.max(0, spot[a + 5] - spot[b + 7], spot[b + 5] - spot[a + 7])); if (g < 0 || k < 0 || gap > 0.1) return gap;
      const A = ring(g), B = ring(k); for (const [p, q] of [[A, B], [B, A]]) for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], n = Math.hypot(dx, dz); if (n < 1e-4) continue; for (const s of [1, -1]) { let far = -Infinity, near = Infinity; for (let u = 0; u < p.length; u += 2) far = Math.max(far, (s * (p[u] * dz - p[u + 1] * dx)) / n); for (let u = 0; u < q.length; u += 2) near = Math.min(near, (s * (q[u] * dz - q[u + 1] * dx)) / n); gap = Math.max(gap, near - far); } }
      return gap;
    };
    // bending, in newton metres: gathered along the way as far as it goes sideways, through however many pieces. Going down on to
    // something that stands under it ends it
    const bend = new Float64Array(ns), over = new Float64Array(ns), side = new Float64Array(ns), under = new Float64Array(ns).fill(Infinity), bad = new Map<number, number>();
    for (let i = nd - 1; i >= 0; i--) {
      const s = done[i], l = by[s]; if (l < 0) continue; const t = L[l * 4] === s ? L[l * 4 + 1] : L[l * 4], on = L[l * 4 + 2] === 1 && !spot[l * 8 + 3] && T[s * N + 3] >= T[t * N + 3] - 0.01; let far = bore[s];
      // within one column: s stands on t beside what t stands on, with a gap between the two. The nearest of the things under t counts
      if (on && !far) {
        let least = Infinity, to = 0; for (let e = deg[t]; e < deg[t + 1] && least > 0.1; e++) { const u = nb[e], b = u * 8, r = other[e]; if (L[u * 4 + 2] !== 1 || spot[b + 3] || r === s || T[r * N + 2] > T[t * N + 2] - 0.001) continue; const d = between(l, u); if (d < least) { least = d; to = b; } }
        if (least > 0.1 && least < Infinity) far = Math.max(least, Math.hypot(spot[l * 8] - spot[to], spot[l * 8 + 2] - spot[to + 2]));
      }
      bend[t] += load[s] * far + (on ? 0 : bend[s]); over[t] = Math.max(over[t], far + (on ? 0 : over[s])); side[t] += far ? load[s] : on ? 0 : side[s];
    }
    // (a truss or a beam under the deck helps it. A lamp does not, nor the wall at its end)
    for (let s = 0; s < ns; s++) { const b = T[s * N] * 6, r = stack(s), run = Math.hypot(P.box[b + 3] - P.box[b], P.box[b + 5] - P.box[b + 2]); if (!held[s] && run >= S && run > 2 * (P.box[b + 4] - P.box[b + 1])) under[r] = Math.min(under[r], T[s * N + 2]); }
    const able = (s: number): number => { const h = T[s * N + 3] - Math.min(T[s * N + 2], under[stack(s)]); return (RULES.bears * Math.min(2 * S, Math.max(P.wide[T[s * N]], T[s * N + 7], T[s * N + 8])) * h * h) / 6; };
    const one = new Int32Array(np).fill(-1); for (let t = 0; t < nt; t++) if (P.of[t] >= 0 && one[P.of[t]] < 0) one[P.of[t]] = t;
    const soft = new Map<number, [number, Made, boolean]>();
    for (let i = 0; i < nd; i++) { const s = done[i], p = T[s * N]; if (!bend[s]) continue; if (!P.closed[p] || P.thin[p] > 1.5 || P.wide[p] < 4 * P.thin[p] || T[s * N + 3] - T[s * N + 2] > 2 * P.thin[p]) continue; const m = bend[s] / able(s); if (m > 1) bad.set(s, m);
      const said = shapes.made?.(one[p], [T[s * N + 4], (T[s * N + 2] + T[s * N + 3]) / 2, T[s * N + 5]]), of = said ?? 'rc', w = (m * RULES.bears) / BEARS[of] / full(s) ** 2; if (w > 1) soft.set(s, [w, of, !said]); }
    const met = new Set<number>();
    for (const s of soft.keys()) {
      if (met.has(s)) continue; met.add(s); const todo = [s], pieces = new Set<number>(), of = soft.get(s)![1]; let worst = s, far = 0;
      while (todo.length) { const u = todo.pop()!; pieces.add(T[u * N]); far = Math.max(far, over[u]); if (soft.get(u)![0] > soft.get(worst)![0]) worst = u; for (let e = deg[u]; e < deg[u + 1]; e++) if (soft.get(other[e])?.[1] === of && !met.has(other[e])) { met.add(other[e]); todo.push(other[e]); } }
      const list = [...pieces], o = worst * N, thick = P.thin[T[o]], [w, , guessed] = soft.get(worst)!; weak.push({ of, guessed, at: [T[o + 4], T[o + 2], T[o + 5]], box: bounds(list) as Weak['box'], over: over[worst] || far, thick, need: thick * Math.sqrt(w), load: side[worst] / 9810, pieces: list });
    }
    const seen = new Set<number>();
    for (const s of bad.keys()) {
      if (seen.has(s)) continue; seen.add(s); const todo = [s], pieces = new Set<number>(); let worst = s;
      while (todo.length) { const u = todo.pop()!; pieces.add(T[u * N]); if (bad.get(u)! > bad.get(worst)!) worst = u; for (let e = deg[u]; e < deg[u + 1]; e++) if (bad.has(other[e]) && !seen.has(other[e])) { seen.add(other[e]); todo.push(other[e]); } }
      const list = [...pieces], b = bounds(list), o = worst * N, m = bad.get(worst)!;
      findings.push({ why: 'its support is too thin', say: `a deck ${metres(P.thin[T[o]])} thick, ${dims(b)}, carries ${tonnes(load[worst])} sideways over nothing; it would have to be ${metres(P.thin[T[o]] * Math.sqrt(m))} thick, even of steel`, at: [T[o + 4], T[o + 2], T[o + 5]], box: b, size: Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]), pieces: list });
    }
  }

  /** can the seats bear what is on them? Hand sums with the kindest numbers */
  function weights(): void {
    let mineOf: number[][] | null = null; const strips_ = (p: number): number[] => { if (!mineOf) { mineOf = Array.from({ length: np }, () => []); for (let s = 0; s < ns; s++) mineOf[T[s * N]].push(s); } return mineOf[p]; };
    /** how deep strip s is together with whatever long things (`run` metres and more, lying) are in one stack with it */
    const tied = (s: number, run: number): number => { let lo = T[s * N + 2], hi = T[s * N + 3]; const c = T[s * N + 1], r = stack(s); for (let u = first[c]; u < first[c + 1]; u++) { if (stack(u) !== r) continue; const b = T[u * N] * 6, long = Math.hypot(P.box[b + 3] - P.box[b], P.box[b + 5] - P.box[b + 2]); if (long < run || long < 2 * (P.box[b + 4] - P.box[b + 1])) continue; lo = Math.min(lo, T[u * N + 2]); hi = Math.max(hi, T[u * N + 3]); } return hi - lo; };
    const own = new Float64Array(np), load = new Float64Array(ns); for (let p = 0; p < np; p++) own[p] = P.closed[p] ? P.volume[p] * (P.thin[p] > 1.5 ? RULES.light : RULES.heavy) : P.skin[p] * RULES.sheet;
    for (let s = 0; s < ns; s++) load[s] = (own[T[s * N]] * T[s * N + 6]) / Math.max(1e-9, P.skin[T[s * N]]);
    // what lies inside something else is there once, and weighs nothing of its own: a stair of boxes one in the other is one stair
    for (let s = 0; s < ns; s++) if (within(s)) { own[T[s * N]] = Math.max(0, own[T[s * N]] - load[s]); load[s] = 0; }
    // each strip hands its weight to the one the way came from
    for (let i = nd - 1; i >= 0; i--) { const s = done[i], l = by[s]; if (l >= 0) load[L[l * 4] === s ? L[l * 4 + 1] : L[l * 4]] += load[s]; }
    slabs(load);
    const one = new Int32Array(np).fill(-1); for (let t = 0; t < nt; t++) if (P.of[t] >= 0 && one[P.of[t]] < 0) one[P.of[t]] = t;
    const slab = (p: number): boolean => P.closed[p] === 1 && P.thin[p] <= 1.5 && P.wide[p] >= 4 * P.thin[p] && P.box[p * 6 + 4] - P.box[p * 6 + 1] <= 2 * P.thin[p];
    /** a deck that only `u` holds: all that is on it, `w` newtons with their middle at x, z, pulls it down past the edge of its seats */
    const lone = (p: number, u: number, w: number, x: number, z: number): void => {
      const pts: number[] = []; for (const i of all[p]) { const g = good[i]; if ((g.p === p ? g.q : g.p) === u) for (const v of g.pts) pts.push(v); } if (pts.length < 4) return;
      const ring = hull(pts), b = bounds([p]); let far = 0, broad = 0;
      const look = (nx: number, nz: number): void => { let hi = -Infinity, l0 = Infinity, l1 = -Infinity; for (let k = 0; k < ring.length; k += 2) { hi = Math.max(hi, ring[k] * nx + ring[k + 1] * nz); const e = ring[k + 1] * nx - ring[k] * nz; l0 = Math.min(l0, e); l1 = Math.max(l1, e); } const d = x * nx + z * nz - hi; if (d > far) { far = d; broad = l1 - l0; } };
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) look(a, c); for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length, dx = ring[j] - ring[i], dz = ring[j + 1] - ring[i + 1], l = Math.hypot(dx, dz); if (l > 1e-4) { look(dz / l, -dx / l); look(-dz / l, dx / l); } }
      if (far < 0.1) return; const as = strips_(p).map((s) => full(s, u)).sort((m, n) => m - n), thick = P.thin[p] * (as[as.length >> 1] ?? 1), at: [number, number, number] = [P.middle[p * 3], P.middle[p * 3 + 1], P.middle[p * 3 + 2]], said = shapes.made?.(one[p], at), of = said ?? 'rc', times = (6 * w * far) / (Math.max(broad, thick) * thick * thick * BEARS[of]);
      if (times > 1) weak.push({ of, guessed: !said, at, box: b as Weak['box'], over: far, thick, need: thick * Math.sqrt(times), load: w / 9810, pieces: [p] });
    };
    // the seats of each piece, and those whose other side does not itself get to the ground through this piece
    const all: number[][] = Array.from({ length: np }, () => []), mine: number[][] = Array.from({ length: np }, () => []), onto = new Set<number>(), sunk = new Uint8Array(np);
    const past = (s: number, p: number): boolean => { for (let i = 0; i < 4000; i++) { if (T[s * N] === p) return true; const l = by[s]; if (l < 0) return false; s = L[l * 4] === s ? L[l * 4 + 1] : L[l * 4]; } return false; };
    const rests = (s: number, t: number, g: number): void => { const p = T[s * N], k = g * 2 + (good[g].p === p ? 0 : 1); if (onto.has(k) || !Number.isFinite(cost[t]) || past(t, p)) return; onto.add(k); mine[p].push(g); };
    for (let i = 0; i < nl; i++) { const g = L[i * 4 + 3], a = L[i * 4], b = L[i * 4 + 1]; if (g < 0) { if (L[i * 4 + 2] === 2) sunk[T[a * N]] = 1; continue; } rests(a, b, g); rests(b, a, g); }
    // 1: on the flat bottom of the world, or in the rock, where it has all the seat it wants. 2: on the land
    const stands = new Uint8Array(np), heavy = new Float64Array(np), reached = new Uint8Array(np); for (let s = 0; s < ns; s++) { const p = T[s * N]; if (held[s]) stands[p] = 1; if (cost[s] < Infinity) reached[p] = 1; if (cost[s] < Infinity) { const l = by[s], t = l < 0 ? -1 : L[l * 4] === s ? L[l * 4 + 1] : L[l * 4]; if (t < 0 || T[t * N] !== p) heavy[p] += load[s]; } }
    good.forEach((g, i) => { all[g.q].push(i); if (g.p >= 0) all[g.p].push(i); else if (rooted[g.q]) { mine[g.q].push(i); stands[g.q] = 2; } });
    /** how many times what it could bear is on these seats? `w` newtons with their middle at x, y, z, on a thing this broad */
    const strain = (w: number, x: number, y: number, z: number, broad: number, list: readonly number[]): { times: number; area: number; wide: number; at: [number, number, number] } => {
      let area = 0; const u = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], pts: number[] = [];
      for (const g of list) { area += good[g].area; for (const v of good[g].pts) pts.push(v); for (let k = 0; k < 3; k++) { u[k] = Math.min(u[k], good[g].b[k]); u[k + 3] = Math.max(u[k + 3], good[g].b[k + 3]); } }
      const seatY = u[4] - u[1], ring = hull(pts), hung = (u[1] + u[4]) / 2 > y; let turn = 0, wide = seatY;
      // Looking square to each side of the seats' outline: its weight pulls it over their edge, or at the least a twentieth of its
      // breadth off their middle. What hangs swings under its seat instead, and only its true lean counts.
      const look = (nx: number, nz: number): void => { let lo = Infinity, hi = -Infinity; for (let k = 0; k < ring.length; k += 2) { const d = ring[k] * nx + ring[k + 1] * nz; lo = Math.min(lo, d); hi = Math.max(hi, d); } wide = Math.max(wide, hi - lo); const c = x * nx + z * nz, off = Math.max(0, lo - c, c - hi); turn = Math.max(turn, (2 * w * (off > broad / 50 ? off + (hi - lo) / 2 : hung ? 0 : broad / 20)) / (Math.max(hi - lo, seatY, 0.01) * area)); };
      look(1, 0); look(0, 1); for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length, dx = ring[j] - ring[i], dz = ring[j + 1] - ring[i + 1], l = Math.hypot(dx, dz); if (l > 1e-4) { look(dz / l, -dx / l); look(dx / l, dz / l); } }
      return { times: (w / area + turn) / (hung ? RULES.rope : RULES.bears), area, wide, at: [(u[0] + u[3]) / 2, (u[1] + u[4]) / 2, (u[2] + u[5]) / 2] };
    };
    const seatsSay = (list: readonly number[], s: ReturnType<typeof strain>): string => `on ${list.length > 1 ? `${list.length} seats` : 'one seat'} ${metres(s.wide)} across, ${(s.area * 1e4).toFixed(s.area < 0.01 ? 1 : 0)} cm² in all: ${s.times.toFixed(1)} times what steel bears`;
    const told = new Uint8Array(np);
    // Whatever hangs together with the ground through one single thing: all its weight is on that. Found by walking the pieces
    // once, deepest first, and seeing which parts have no way back but the way in
    const parts = (): void => {
      const seen = new Int32Array(np), back = new Int32Array(np), sum = [0, 1, 2, 3].map(() => new Float64Array(np)), size = new Int32Array(np), rock = new Uint8Array(np), entry = new Int32Array(np).fill(-1), list: number[] = []; let clock = 1;
      const enter = (p: number, from: number): void => { seen[p] = back[p] = ++clock; entry[p] = from; list.push(p); sum[0][p] = own[p]; for (let k = 0; k < 3; k++) sum[k + 1][p] = own[p] * P.middle[p * 3 + k]; size[p] = 1; rock[p] = stands[p] === 1 || sunk[p] ? 1 : 0; if (stands[p]) back[p] = 1; };
      for (let r = 0; r < np; r++) {
        if (!reached[r] || !stands[r] || seen[r]) continue; const path = [r], next = [0], from = list.length; enter(r, -1);
        while (path.length) {
          const p = path[path.length - 1], i = next[next.length - 1]++;
          if (i < all[p].length) { const g = good[all[p][i]], q = g.p === p ? g.q : g.p; if (q < 0 || q === entry[p]) continue; if (seen[q]) back[p] = Math.min(back[p], seen[q]); else { path.push(q); next.push(0); enter(q, p); } continue; }
          path.pop(); next.pop(); const u = path[path.length - 1]; const cut = u === undefined ? true : back[p] >= seen[u];
          if (u !== undefined) { back[u] = Math.min(back[u], back[p]); for (let k = 0; k < 4; k++) sum[k][u] += sum[k][p]; size[u] += size[p]; rock[u] |= rock[p]; }
          if (cut && u !== undefined && !rock[p] && slab(p)) lone(p, u, sum[0][p], sum[1][p] / sum[0][p], sum[3][p] / sum[0][p]);
          if (!cut || rock[p] || size[p] < 2 || told[p]) continue;
          // all that was walked since p, and its seats on the one thing (or on the land)
          const all0 = list.slice(list.indexOf(p, from)), inside = new Set(all0), seats: number[] = []; if (all0.length !== size[p]) continue;
          if (u === undefined) { for (const q of all0) for (const g of all[q]) if (good[g].p < 0) seats.push(g); } else for (const g of all[u]) { const q = good[g].p === u ? good[g].q : good[g].p; if (inside.has(q)) seats.push(g); }
          if (!seats.length) continue; const w = sum[0][p], b = bounds(all0), s = strain(w, sum[1][p] / w, sum[2][p] / w, sum[3][p] / w, Math.min(b[3] - b[0], b[5] - b[2]), seats);
          if (s.times > 1 && Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) > 0.5) { for (const q of all0) told[q] = 1; findings.push({ why: 'balances', say: `${all0.length} pieces, ${dims(b)}, about ${tonnes(w)}, all ${seatsSay(seats, s)}`, at: s.at, box: b, size: Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]), pieces: all0 }); }
        }
      }
    };
    parts();
    for (let p = 0; p < np; p++) {
      if (!reached[p] || !mine[p].length || told[p] || P.long[p] < 0.5 || stands[p] === 1) continue; const b = Array.from(P.box.subarray(p * 6, p * 6 + 6)) as Finding['box'], at = mid(b), size = P.long[p], sheet = !P.closed[p], thin = sheet ? 0.02 : P.thin[p];
      if (!sheet) {
        const s = strain(own[p], P.middle[p * 3], P.middle[p * 3 + 1], P.middle[p * 3 + 2], Math.min(P.long[p], b[3] - b[0], b[5] - b[2]), mine[p]);
        if (s.times > 1) { findings.push({ why: 'balances', say: `${dims(b)}, about ${tonnes(own[p])}, ${seatsSay(mine[p], s)}`, at: s.at, box: b, size, pieces: [p] }); continue; }
      }
      let lo = Infinity, hi = -Infinity; for (const g of mine[p]) { lo = Math.min(lo, good[g].b[1]); hi = Math.max(hi, good[g].b[4]); }
      const q = heavy[p], hung = (lo + hi) / 2 > at[1], run = Math.hypot(b[3] - b[0], b[5] - b[2]), rise = b[4] - b[1];
      // a stick, a board or a cloth under more than it bears, or so slender that it folds between one thing that holds it and the next
      if (sheet ? P.flat[p] : (P.wide[p] < 0.6 && P.long[p] > 4 * P.wide[p]) || (P.thin[p] < 0.15 && P.wide[p] > 4 * P.thin[p])) {
        const upright = rise > run, wide = upright ? (sheet || P.wide[p] > 4 * thin ? run : P.wide[p]) : P.wide[p], face = wide * thin; let free = 0;
        if (upright) { const ends = all[p].map((g) => [good[g].b[1], good[g].b[4]]).sort((x, y) => x[0] - y[0]); let end = ends[0][1]; for (const [x0, x1] of ends) { free = Math.max(free, x0 - end); end = Math.max(end, x1); } }
        const fold = free > 0.5 ? (Math.PI ** 2 * RULES.stiff * wide * thin ** 3) / 12 / free ** 2 : Infinity, limit = Math.min(face * (hung ? RULES.rope : RULES.bears), hung ? Infinity : fold);
        // drawn taut from side to side: a straight wire has to pull a dozen times what lies on it
        const pull = !upright && !sheet && ropey(p) && run > 4 ? 12.5 * q : q;
        if (upright || pull > q ? pull > (pull > q ? face * RULES.rope : limit) : false) { findings.push({ why: 'its support is too thin', say: `${sheet ? 'a sheet' : P.wide[p] > 4 * thin ? 'a board' : 'a stick'} ${metres(P.long[p])} long and ${metres(thin)} thick carries about ${tonnes(q)}; it could carry ${tonnes(pull > q ? (face * RULES.rope) / 12.5 : limit)}`, at, box: b, size, pieces: [p] }); continue; }
      }
      // one straight slab or beam with a long stretch over nothing
      if (P.closed[p] && !ropey(p) && P.thin[p] < 1.5 && run > 8) {
        const dx = b[3] - b[0] >= b[5] - b[2] ? 0 : 2, l0 = b[dx], l1 = b[dx + 3], k = run / (l1 - l0), holds = mine[p].map((g) => [good[g].b[dx], good[g].b[dx + 3]]).sort((x, y) => x[0] - y[0]); if (Math.min(b[3] - b[0], b[5] - b[2]) > 0.5 * Math.max(b[3] - b[0], b[5] - b[2])) continue;
        let end = holds[0][1], worst = 2 * (holds[0][0] - l0), w0 = l0, w1 = holds[0][0], out = true; for (const [x0, x1] of holds) { if (x0 - end > worst) { worst = x0 - end; w0 = end; w1 = x0; out = false; } end = Math.max(end, x1); } if (2 * (l1 - end) > worst) { worst = 2 * (l1 - end); w0 = end; w1 = l1; out = true; }
        const span = worst * k; let h = rise > 2 * P.thin[p] ? P.thin[p] : rise;
        // the chord of a truss is as deep as the truss: with it, all along the open stretch, goes another long thing it is tied to, in every sixth of it but one
        if ((span * span) / Math.max(h, 0.02) > RULES.span) { const sixths = new Map<number, number>(); for (const s of strips_(p)) { const m = T[s * N + (dx ? 5 : 4)], k = Math.floor((6 * (m - w0)) / (w1 - w0)); if (m > w0 && m < w1) sixths.set(k, Math.max(sixths.get(k) ?? 0, tied(s, (w1 - w0) / 3))); } const deeps = [...sixths.values()].sort((x, y) => x - y); if (deeps.length) h = Math.max(h, deeps[deeps.length >> 2]); }
        if ((span * span) / Math.max(h, 0.02) > RULES.span) { const c = mid(b); c[dx] = (w0 + w1) / 2; findings.push({ why: out ? 'too far out' : 'too thin for its span', say: `a slab ${dims(b)}, ${metres(h)} deep, runs ${metres((w1 - w0) * k)} ${out ? 'out over nothing' : 'with nothing under it'}`, at: c, box: b, size, pieces: [p] }); }
      }
    }
  }
  /** the worst first, and each deck once, by its worst */
  function worst(list: Weak[]): Weak[] { const met = new Set<number>(); return list.sort((a, b) => b.need / b.thick - a.need / a.thick).filter((w) => { const fresh = w.pieces.some((p) => !met.has(p)); for (const p of w.pieces) met.add(p); return fresh; }); }
  function bounds(list: readonly number[]): Finding['box'] { const b: Finding['box'] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (const p of list) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], P.box[p * 6 + k]); b[k + 3] = Math.max(b[k + 3], P.box[p * 6 + 3 + k]); } return b; }
}
const mid = (b: readonly number[]): [number, number, number] => [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2];
const metres = (v: number): string => (v < 0.095 ? `${(v * 100).toFixed(1)} cm` : v < 10 ? `${v.toFixed(1)} m` : `${Math.round(v)} m`);
const tonnes = (n: number): string => (n < 1e4 ? `${Math.round(n / 10)} kg` : `${Math.round(n / 1e4)} t`);
const dims = (b: readonly number[]): string => `${[0, 1, 2].map((k) => +(b[k + 3] - b[k]).toFixed(b[k + 3] - b[k] < 1 ? 2 : 1)).join(' x ')} m`;
const lowestOf = (P: Pieces): number => { let y = Infinity; for (let p = 0; p < P.n; p++) if (P.box[p * 6 + 1] < y) y = P.box[p * 6 + 1]; return y; };
/** the height at which triangle t passes over or under a point, or null */
function under(tri: Float32Array, t: number, x: number, z: number): number | null {
  const o = t * 9, ax = tri[o] - x, az = tri[o + 2] - z, bx = tri[o + 3] - x, bz = tri[o + 5] - z, cx = tri[o + 6] - x, cz = tri[o + 8] - z, u = bx * cz - bz * cx, v = cx * az - cz * ax, w = ax * bz - az * bx;
  if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) return null; const s = u + v + w; if (Math.abs(s) < 1e-12) return null;
  return (u * tri[o + 1] + v * tri[o + 4] + w * tri[o + 7]) / s;
}
/** how long, broad and thick a cloud of corners is, longest first */
function breadths(p: readonly number[]): [number, number, number] {
  const n = p.length / 3, m = [0, 0, 0], c = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) m[k] += p[i * 3 + k] / n;
  for (let i = 0; i < n; i++) { const x = p[i * 3] - m[0], y = p[i * 3 + 1] - m[1], z = p[i * 3 + 2] - m[2]; c[0] += x * x; c[1] += y * y; c[2] += z * z; c[3] += x * y; c[4] += y * z; c[5] += z * x; }
  const times = (v: number[]): number[] => [c[0] * v[0] + c[3] * v[1] + c[5] * v[2], c[3] * v[0] + c[1] * v[1] + c[4] * v[2], c[5] * v[0] + c[4] * v[1] + c[2] * v[2]], unit = (v: number[]): number[] => { const l = Math.hypot(v[0], v[1], v[2]); return l > 1e-30 ? v.map((x) => x / l) : v; }, dot = (a: number[], b: number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let a = [0.61, 0.53, 0.59]; for (let i = 0; i < 24; i++) { const v = times(a); if (Math.hypot(v[0], v[1], v[2]) < 1e-30) break; a = unit(v); }
  let b = Math.abs(a[1]) < 0.9 ? [a[2], 0, -a[0]] : [0, -a[2], a[1]]; b = unit(b); const off = (v: number[]): number[] => { const d = dot(v, a); return [v[0] - d * a[0], v[1] - d * a[1], v[2] - d * a[2]]; };
  { const d = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; b = unit([b[0] + 0.37 * d[0], b[1] + 0.37 * d[1], b[2] + 0.37 * d[2]]); }
  for (let i = 0; i < 24; i++) { const v = off(times(b)); if (Math.hypot(v[0], v[1], v[2]) < 1e-12) break; b = unit(v); }
  const d = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], out = [a, b, d].map((v) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { const q = p[i * 3] * v[0] + p[i * 3 + 1] * v[1] + p[i * 3 + 2] * v[2]; if (q < lo) lo = q; if (q > hi) hi = q; } return hi - lo; });
  return out.sort((x, y) => y - x) as [number, number, number];
}
/** the outline round corners seen from above: x, z, x, z ... */
function hull(p: readonly number[]): number[] {
  const q: [number, number][] = []; for (let i = 0; i < p.length; i += 3) q.push([p[i], p[i + 2]]); q.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: [number, number][]): [number, number][] => { const h: [number, number][] = []; for (const r of list) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (r[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (r[0] - h[h.length - 2][0]) <= 1e-9) h.pop(); h.push(r); } h.pop(); return h; };
  const out = [...half(q), ...half([...q].reverse())]; return (out.length ? out : q.slice(0, 1)).flat();
}
/** the corners that stick out furthest, looking 26 ways: enough to know the outline by */
function outermost(p: readonly number[]): number[] {
  const out: number[] = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { if (!x && !y && !z) continue; let best = 0, most = -Infinity; for (let i = 0; i < p.length; i += 3) { const d = p[i] * x + p[i + 1] * y + p[i + 2] * z + (x + 2 * z) * 1e-6; if (d > most) { most = d; best = i; } } out.push(p[best], p[best + 1], p[best + 2]); }
  return out;
}

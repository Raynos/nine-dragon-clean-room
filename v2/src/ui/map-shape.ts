// What the map is drawn from: the outlines of every floor a body can walk on, traced from the same file the way-finder
// walks by (ground/flat-nav.ts). Nothing of it is drawn by hand: a street that moves in a layout moves here. Level ground
// is one piece; a stair or a ramp is cut in steps a metre high, each a piece of its own, so that it is seen to go down.
import { PITCH, sides, type FlatData } from '../ground/flat-nav';

/** `rings`: x, z, x, z…, the outline first and then the holes in it; `y`: how high it lies */
export interface Piece { /** whose it is, as `zone` says */ readonly zone: number; readonly y: number; readonly step: boolean; readonly area: number; readonly rings: readonly Float32Array[]; readonly box: readonly [x0: number, z0: number, x1: number, z1: number] }

/** floors that differ by less than this from one step to the next are level (m): a road that climbs one in twenty is not, or a whole ramp and what it leads to would be one floor */
const LEVEL = 0.012;
/** a level piece smaller than this belongs to the slope round it; and what is smaller still is a shelf, not a floor (m²) */
const FLOOR = 14, SCRAP = 3;
/** a hole smaller than this is a table or a post (m²) */
const HOLE = 16;

const area = (r: ArrayLike<number>): number => { let a = 0; for (let i = 0, n = r.length; i < n; i += 2) { const j = (i + 2) % n; a += r[i] * r[j + 1] - r[j] * r[i + 1]; } return a / 2; };

/** the corners of a ring that matter: a wall of half-metre steps at a slant becomes one line */
function plain(r: number[], off = 0.36): Float32Array {
  const n = r.length / 2;
  if (n < 5) return Float32Array.from(r);
  let far = 0, fd = -1;
  for (let i = 1; i < n; i++) { const d = (r[i * 2] - r[0]) ** 2 + (r[i * 2 + 1] - r[1]) ** 2; if (d > fd) { fd = d; far = i; } }
  const keep = new Uint8Array(n + 1), todo: [number, number][] = [[0, far], [far, n]];
  keep[0] = keep[far] = 1;
  while (todo.length) {
    const [a, b] = todo.pop()!, ax = r[a * 2], az = r[a * 2 + 1], bx = r[(b % n) * 2], bz = r[(b % n) * 2 + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
    let at = -1, most = off;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((r[i * 2] - ax) * dz - (r[i * 2 + 1] - az) * dx) / l; if (d > most) { most = d; at = i; } }
    if (at >= 0) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(r[i * 2], r[i * 2 + 1]);
  return Float32Array.from(out);
}

/** `zone`: a floor of one is never in one piece with a floor of another (the Districts) */
export function pieces(d: FlatData, zone: (x: number, y: number, z: number) => number = () => 0): Piece[] {
  const n = d.y.length, col = new Uint32Array(n), own = new Int16Array(n);
  for (let c = 0; c < d.nx * d.nz; c++) for (let i = d.first[c]; i < d.first[c + 1]; i++) col[i] = c;
  for (let i = 0; i < n; i++) own[i] = zone(d.min.x + (col[i] % d.nx) * PITCH, d.y[i], d.min.z + Math.floor(col[i] / d.nx) * PITCH);
  const side = sides(d, col), of = new Int32Array(n).fill(-1), queue = new Int32Array(n);
  let ids = 0;
  /** gathers what hangs together with `s`, and says how many floors that is */
  const flood = (s: number, id: number, same: (a: number, b: number) => boolean): number => {
    of[s] = id; queue[0] = s;
    let b = 1;
    for (let a = 0; a < b; a++) for (let k = 0; k < 4; k++) { const t = side[queue[a] * 8 + k]; if (t >= 0 && of[t] < 0 && own[t] === own[s] && same(queue[a], t)) { of[t] = id; queue[b++] = t; } }
    return b;
  };
  const size: number[] = [], level: boolean[] = [], whose: number[] = [], cell = PITCH * PITCH;
  for (let s = 0; s < n; s++) if (of[s] < 0) { size[ids] = flood(s, ids, (a, b) => Math.abs(d.y[a] - d.y[b]) < LEVEL); level[ids] = size[ids] * cell >= FLOOR; whose[ids++] = own[s]; }
  for (let s = 0; s < n; s++) if (!level[of[s]]) of[s] = -1;
  const step = (i: number): number => Math.round(d.y[i]);
  for (let s = 0; s < n; s++) if (of[s] < 0) { size[ids] = flood(s, ids, (_, b) => step(b) === step(s)); level[ids] = false; whose[ids++] = own[s]; }

  // every side of a floor that looks on no floor of its own piece is a bit of outline: from corner to corner, the piece on its right
  const next: Map<number, number[]>[] = [], w = d.nx + 1, low: number[] = new Array(ids).fill(0);
  for (let i = 0; i < n; i++) {
    const p = of[i];
    low[p] += d.y[i];
    if (size[p] * cell < SCRAP) continue;
    const c = col[i], x = c % d.nx, z = Math.floor(c / d.nx), a = z * w + x, corners = [a, a + 1, a + w + 1, a + w];
    for (const [k, from, to] of [[3, 0, 1], [0, 1, 2], [1, 2, 3], [2, 3, 0]]) {
      const t = side[i * 8 + k];
      // A ledge can be a step down with no step back up. Removing an edge
      // in just one direction leaves an open polygon on overlapping floors.
      if (t >= 0 && of[t] === p && side[t * 8 + ((k + 2) % 4)] === i) continue;
      const m = (next[p] ??= new Map()), was = m.get(corners[from]);
      if (was) was.push(corners[to]); else m.set(corners[from], [corners[to]]);
    }
  }
  const out: Piece[] = [];
  next.forEach((m, p) => {
    const rings: number[][] = [];
    for (const [start, ends] of m) while (ends.length) {
      const ring: number[] = [];
      let at = start, came = 0;
      do {
        const on = m.get(at)!;
        // (where two corners of the piece touch, it turns to its own side)
        let pick = 0;
        if (on.length > 1) { const right = came === 1 ? w : came === w ? -1 : came === -1 ? -w : 1; pick = Math.max(0, on.findIndex((e) => e - at === right)); }
        const to = on.splice(pick, 1)[0];
        if (to - at !== came) ring.push(d.min.x + ((at % w) - 0.5) * PITCH, d.min.z + (Math.floor(at / w) - 0.5) * PITCH);
        came = to - at; at = to;
      } while (at !== start);
      rings.push(ring);
    }
    const big = rings.map(area), outer = big.reduce((a, v, i) => (v > big[a] ? i : a), 0);
    const kept = [plain(rings[outer]), ...rings.filter((_, i) => i !== outer && Math.abs(big[i]) >= HOLE).map((r) => plain(r))], r = kept[0];
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); }
    out.push({ zone: whose[p], y: low[p] / size[p], step: !level[p], area: size[p] * cell, rings: kept, box: [x0, z0, x1, z1] });
  });
  // what is higher is drawn over what is lower
  return out.sort((a, b) => a.y - b.y);
}

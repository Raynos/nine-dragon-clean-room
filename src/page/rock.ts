// The planned city's ground as its designer defines it (tools/city/ground.py), not as heights on a grid: walls of cliffs, each a line
// along the foot and how far behind it every street begins, a river, a buried gorge, a shaft, and rooms cut in the rock. A cliff
// climbs many metres for each one in, so any grid makes teeth of it. Here the 2 m squares are split exactly on the lip and the foot of
// every cliff and on every quay, so those lines are edges of the mesh. Drawn and solid are the same triangles.
//
// Cost: the whole 500 m city is made once, when it is loaded.
import { M } from '../metrics';
import type { Land } from './ground';
import type { Tri } from './land';

type P2 = readonly [x: number, z: number];
/** One wall of cliffs. `foot`: its line, about a metre from point to point. `lips[i]`: how far behind point i the rock reaches each of `tops` (m) */
export interface Bank { foot: readonly P2[]; tops: readonly number[]; lips: readonly (readonly number[])[] }
export interface Room { /** its middle, and half its size: along, up, across */ c: readonly [number, number, number]; half: readonly [number, number, number]; /** degrees, as a piece's */ yaw: number;
  /** only a hole: no walls, floor or ceiling of rock round it. For where the rock is no more than a skin over something that has its own */ hole?: true }
export interface Rock {
  /** the valley's floor, and how far a cliff leans back for each metre up */ floor: number; lean: number; banks: readonly Bank[];
  river: { line: readonly P2[]; half: number; bed: number; /** only north of this */ north: number };
  gorge: { line: readonly P2[]; half: number; bed: number; /** only south of this */ south: number; /** a stair cut in its left side: from here to there along the line it goes down */ stair: { wide: number; long: number; from: number; to: number } };
  shaft: { x: number; z: number; r: number; bed: number };
}
const STEP = 2, BUCKET = 16;

interface Near { d: number; lips: number[] }
/** The nearest point of a line. Squares of 16 m know which pieces of it can be nearest to a point in them, and squares of 4 m choose from those: about 3 millionths of a second a point, against 40 through the whole line */
class Line {
  private readonly by = [new Map<number, number[]>(), new Map<number, number[]>()];
  private readonly along: number[] = [0];
  private readonly all: number[];
  constructor(private readonly p: readonly P2[]) { for (let i = 1; i < p.length; i++) this.along.push(this.along[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.all = p.slice(1).map((_, i) => i); }
  /** how far on a piece the nearest point is, 0 to 1 */
  private on(i: number, x: number, z: number): number { const a = this.p[i], b = this.p[i + 1], ux = b[0] - a[0], uz = b[1] - a[1], t = ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1); return t < 0 ? 0 : t > 1 ? 1 : t; }
  private far(i: number, t: number, x: number, z: number): number { const a = this.p[i], b = this.p[i + 1], dx = a[0] + (b[0] - a[0]) * t - x, dz = a[1] + (b[1] - a[1]) * t - z; return Math.sqrt(dx * dx + dz * dz); }
  private near(level: 0 | 1, x: number, z: number): number[] {
    const size = level ? BUCKET / 4 : BUCKET, a = Math.floor(x / size), b = Math.floor(z / size), key = a * 65536 + b, had = this.by[level].get(key); if (had) return had;
    const cx = (a + 0.5) * size, cz = (b + 0.5) * size, from = level ? this.near(0, x, z) : this.all, r = from.map((i) => this.far(i, this.on(i, cx, cz), cx, cz)); let least = Infinity; for (const v of r) if (v < least) least = v;
    const list = from.filter((_, n) => r[n] <= least + size * Math.SQRT2 + 1e-6); this.by[level].set(key, list); return list;
  }
  /** r: how far; side: the same, below 0 on the right of the line; u: how far along; i and t: which piece, and how far on it */
  at(x: number, z: number): { r: number; side: number; u: number; i: number; t: number } {
    let r = Infinity, i = 0, t = 0; for (const n of this.near(1, x, z)) { const v = this.on(n, x, z), q = this.far(n, v, x, z); if (q < r) { r = q; i = n; t = v; } }
    const [ax, az] = this.p[i], [bx, bz] = this.p[i + 1]; return { r, side: (z - az) * (bx - ax) - (x - ax) * (bz - az) < 0 ? -r : r, u: this.along[i] + (this.along[i + 1] - this.along[i]) * t, i, t };
  }
}

/** What is known of a point on the plan, all in one list, so that a point between two others is the list between theirs */
const X = 0, Z = 1, RIVER = 2, GORGE = 3, SIDE = 4, ALONG = 5, SHAFT = 6, BANKS = 7;
type Row = number[];
const between = (a: Row, b: Row, t: number): Row => a.map((v, i) => v + (b[i] - v) * t);
/** a polygon cut where f is 0 */
function split<T>(poly: readonly T[], f: (p: T) => number, mix: (a: T, b: T, t: number) => T): [under: T[], over: T[]] {
  const v = poly.map((p) => { const q = f(p); return Math.abs(q) < 1e-3 ? 0 : q; }); // (a cut within a millimetre of a corner goes through it: no slivers)
  if (v.every((q) => q >= 0)) return [[], [...poly]]; if (v.every((q) => q <= 0)) return [[...poly], []];
  const under: T[] = [], over: T[] = [];
  for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length, a = v[i], b = v[j]; if (a <= 0) under.push(poly[i]); if (a >= 0) over.push(poly[i]); if (a * b < 0) { const m = mix(poly[i], poly[j], a / (a - b)); under.push(m); over.push(m); } }
  return [under, over];
}
const mix3 = (a: number[], b: number[], t: number): number[] => a.map((v, i) => v + (b[i] - v) * t);

export class RockLand implements Land {
  readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number;
  told?: (n: number, a: number[], b: number[]) => void;
  private readonly banks: Line[];
  private readonly river: Line;
  private readonly gorge: Line;
  /** where each bank's numbers begin in a row: its distance, then its lips */
  private readonly first: number[] = [];
  /** `half`: so far from its middle to its sides (a test's is smaller) */
  constructor(readonly rock: Rock, readonly rooms: readonly Room[] = [], half = M.cubeSize / 2) {
    this.x0 = this.z0 = -half; this.x1 = this.z1 = half;
    this.banks = rock.banks.map((b) => new Line(b.foot)); this.river = new Line(rock.river.line); this.gorge = new Line(rock.gorge.line);
    let n = BANKS; for (const b of rock.banks) { this.first.push(n); n += 1 + b.tops.length; }
  }
  private behind(k: number, x: number, z: number): Near { const b = this.rock.banks[k], n = this.banks[k].at(x, z), p = b.lips[n.i], q = b.lips[n.i + 1]; return { d: n.side, lips: p.map((v, i) => v + (q[i] - v) * n.t) }; }
  private row(x: number, z: number): Row {
    const g = this.gorge.at(x, z), out = [x, z, this.river.at(x, z).r, g.r, g.side, g.u, Math.hypot(x - this.rock.shaft.x, z - this.rock.shaft.z)];
    for (let k = 0; k < this.banks.length; k++) { const n = this.behind(k, x, z); out.push(n.d, ...n.lips); } return out;
  }
  private bankOf(p: Row): number { let k = 0; for (let i = 1; i < this.first.length; i++) if (Math.abs(p[this.first[i]]) < Math.abs(p[this.first[k]])) k = i; return k; }
  /** what the ground is about a point: the height it has there, for any point of the same piece */
  private piece(p: Row): (q: Row) => number {
    const { floor, lean, river, gorge, shaft } = this.rock;
    if (p[SHAFT] < shaft.r) return () => shaft.bed; if (p[Z] >= gorge.south && p[GORGE] < gorge.half) return () => gorge.bed;
    const k = this.bankOf(p), at = this.first[k], tops = this.rock.banks[k].tops; let low = floor, on = -1;
    // (the lowest cliff is cut off upright along the foot itself, as its designer has it)
    if (p[at] > 0) for (let j = 0; j < tops.length; j++) {
      const e = p[at + 1 + j], from = low; if (p[at] >= e) { low = tops[j]; on = j; continue; }
      if (p[at] > e - (tops[j] - from) * lean) return (q) => Math.max(from, Math.min(tops[j], tops[j] - (q[at + 1 + j] - q[at]) / lean));
      break;
    }
    if (on >= 0) return () => low;
    if (p[Z] < river.north && p[RIVER] < river.half) return () => river.bed;
    const s = gorge.stair, steep = (floor - gorge.bed) / (s.to - s.from);
    if (p[Z] >= gorge.south && p[SIDE] >= gorge.half && p[SIDE] < gorge.half + s.wide && p[ALONG] < s.long) return (q) => Math.max(gorge.bed, Math.min(floor, floor - (q[ALONG] - s.from) * steep));
    return () => floor;
  }
  height(x: number, z: number): number { const p = this.row(x, z); return this.piece(p)(p); }

  /** every triangle of it, seen from above in the usual turn, and the upright faces */
  mesh(put: (t: Tri) => void): void {
    const n = Math.round((this.x1 - this.x0) / STEP), rows: Row[] = [], { floor, lean, river, gorge, shaft } = this.rock, stair = gorge.stair;
    for (let i = 0; i <= n; i++) for (let k = 0; k <= n; k++) rows.push(this.row(this.x0 + i * STEP, this.z0 + k * STEP));
    const by = rows.map((p) => this.bankOf(p));
    const quays: ((p: Row) => number)[] = [(p) => p[RIVER] - river.half, (p) => p[Z] - river.north, (p) => p[GORGE] - gorge.half, (p) => p[SIDE] - gorge.half, (p) => p[SIDE] - gorge.half - stair.wide, (p) => p[Z] - gorge.south, (p) => p[ALONG] - stair.long, (p) => p[ALONG] - stair.from, (p) => p[ALONG] - stair.to, (p) => p[SHAFT] - shaft.r];
    const cliffs = this.rock.banks.map((b, k) => [(p: Row) => p[this.first[k]], ...b.tops.flatMap((t, j) => { const f = this.first[k], low = j ? b.tops[j - 1] : floor; return [(p: Row) => p[f] - p[f + 1 + j], (p: Row) => p[f] - p[f + 1 + j] + (t - low) * lean]; })]);
    // near a quay, or where one wall ends and the next begins, two pieces may meet at different heights: there every edge is remembered
    const edges = new Map<string, { a: number[]; b: number[] }[]>(), key = (p: readonly number[]): string => `${Math.round(p[0] * 500)},${Math.round(p[2] * 500)}`;
    const out = this.cutRooms(put);
    const lay = (poly: Row[], watch: boolean): void => {
      if (poly.length < 3) return; const mid = poly[0].map((_, i) => poly.reduce((s, p) => s + p[i], 0) / poly.length), h = this.piece(mid), pts = poly.map((p) => [p[X], h(p), p[Z]]);
      for (let i = 2; i < pts.length; i++) out([pts[0], pts[i - 1], pts[i]]);
      if (watch) for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], ka = key(a), kb = key(b); if (ka === kb) continue; const id = ka < kb ? `${ka} ${kb}` : `${kb} ${ka}`, e = { a, b }, list = edges.get(id); if (list) list.push(e); else edges.set(id, [e]); }
    };
    const tri = (ids: number[]): void => {
      const banks = [...new Set(ids.map((i) => by[i]))], t = ids.map((i) => rows[i]), z = t[0][Z], [r, g, s] = [t[0][RIVER], t[0][GORGE], t[0][SHAFT]], wet = r < river.half + 6 || (g < gorge.half + stair.wide + 6 && z > gorge.south - 6) || Math.abs(s - shaft.r) < 6, foot = banks.some((k) => Math.abs(t[0][this.first[k]]) < 4);
      // most squares: one wall, and no line through them
      if (banks.length === 1 && !wet && !foot && cliffs[banks[0]].every((f) => { const a = f(t[0]), b = f(t[1]), c = f(t[2]); return (a > 1e-5 && b > 1e-5 && c > 1e-5) || (a < -1e-5 && b < -1e-5 && c < -1e-5); })) { const h = this.piece(t[0]); out(t.map((p) => [p[X], h(p), p[Z]])); return; }
      let parts: Row[][] = [t]; const cut = (f: (p: Row) => number): void => { parts = parts.flatMap((p) => split(p, f, between).filter((q) => q.length > 2)); };
      for (let a = 0; a < banks.length; a++) for (let b = a + 1; b < banks.length; b++) cut((p) => Math.abs(p[this.first[banks[a]]]) - Math.abs(p[this.first[banks[b]]]));
      if (wet) for (const f of quays) cut(f);
      for (const part of parts) {
        const mid = part[0].map((_, i) => part.reduce((v, p) => v + p[i], 0) / part.length); let own: Row[][] = [part];
        for (const f of cliffs[this.bankOf(mid)]) own = own.flatMap((p) => split(p, f, between).filter((q) => q.length > 2));
        for (const p of own) lay(p, wet || foot || banks.length > 1);
      }
    };
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const id = (a: number, b: number): number => a * (n + 1) + b; tri([id(i, k), id(i, k + 1), id(i + 1, k)]); tri([id(i + 1, k), id(i, k + 1), id(i + 1, k + 1)]); }
    for (const [id, all] of edges) {
      // those that run one way against those that run the other. Two of a height need nothing between them
      const start = id.slice(0, id.indexOf(' ')), one = all.filter((e) => key(e.a) === start), two = all.filter((e) => key(e.a) !== start), level = (e: { a: number[]; b: number[] }, f: { a: number[]; b: number[] }): boolean => Math.abs(e.a[1] - f.b[1]) < 0.002 && Math.abs(e.b[1] - f.a[1]) < 0.002;
      for (let i = one.length - 1; i >= 0; i--) { const m = two.findIndex((f) => level(one[i], f)); if (m >= 0) { one.splice(i, 1); two.splice(m, 1); } }
      for (let i = 0; i < Math.min(one.length, two.length); i++) { const { a, b } = one[i], { a: d, b: c } = two[i]; if (Math.abs(a[1] - c[1]) > 1e-6) out([a, c, b]); if (Math.abs(b[1] - d[1]) > 1e-6) out([b, c, d]); }
      if (one.length !== two.length && this.told) this.told(one.length + two.length * 10, all[0].a, all[0].b);
    }
    this.roomFaces(put);
  }

  // ---------------------------------------------------------------- rooms in the rock
  /** the six planes of a room: over 0 outside it. `less`: so much smaller, so that a floor level with the street outside is left alone */
  private planes(r: Room, less: number): ((p: number[]) => number)[] {
    const a = (r.yaw * Math.PI) / 180, ux = Math.cos(a), uz = -Math.sin(a), wx = Math.sin(a), wz = Math.cos(a), [hx, hy, hz] = r.half.map((h) => h - less);
    const x = (p: number[]): number => (p[0] - r.c[0]) * ux + (p[2] - r.c[2]) * uz, z = (p: number[]): number => (p[0] - r.c[0]) * wx + (p[2] - r.c[2]) * wz, y = (p: number[]): number => p[1] - r.c[1];
    return [(p) => x(p) - hx, (p) => -x(p) - hx, (p) => y(p) - hy, (p) => -y(p) - hy, (p) => z(p) - hz, (p) => -z(p) - hz];
  }
  /** The planes of a room, for the wall of another one that looks `out` this way: a room that begins right behind that wall takes it away, or a skin of rock
   *  would stand between two rooms that only touch. Floors and ceilings (null) stay: there may be a storey under them */
  private joined(r: Room, out: readonly number[] | null): ((p: number[]) => number)[] {
    const planes = this.planes(r, 0.004), a = (r.yaw * Math.PI) / 180; if (!out) return planes; const x = out[0] * Math.cos(a) - out[2] * Math.sin(a), z = out[0] * Math.sin(a) + out[2] * Math.cos(a), at = x < -0.999 ? 0 : x > 0.999 ? 1 : z < -0.999 ? 4 : z > 0.999 ? 5 : -1;
    return planes.map((f, i) => (i === at ? (p) => f(p) - 0.012 : f));
  }
  /** what of a polygon is outside a room */
  private outside(poly: number[][], planes: ((p: number[]) => number)[]): number[][][] {
    if (planes.some((f) => poly.every((p) => f(p) >= 0))) return [poly];
    const out: number[][][] = []; let left = poly; for (const f of planes) { const [under, over] = split(left, f, mix3); if (over.length > 2) out.push(over); left = under; if (left.length < 3) break; } return out;
  }
  private cutRooms(put: (t: Tri) => void): (t: number[][]) => void {
    const all = this.rooms.map((r) => ({ planes: this.planes(r, 0.004), r: Math.hypot(...r.half) + 3, c: r.c }));
    return (t) => {
      let polys = [t]; for (const m of all) if (t.some((p) => Math.hypot(p[0] - m.c[0], p[2] - m.c[2]) < m.r)) polys = polys.flatMap((p) => this.outside(p, m.planes));
      for (const p of polys) for (let i = 2; i < p.length; i++) { const [a, b, c] = [p[0], p[i - 1], p[i]], u = mix3(a, b, 1).map((v, j) => v - a[j]), w = c.map((v, j) => v - a[j]); if (Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) > 1e-7) put([a, b, c]); }
    };
  }
  /** Where there is no rock about a room, as regions: a point is in one when every number of it is under 0. None grows faster than 1.2 a metre */
  private airs(k: number): ((p: number[], q: Row) => number)[][] {
    const { floor, lean, river, gorge, shaft } = this.rock, f = this.first[k], tops = this.rock.banks[k].tops, s = gorge.stair, steep = (floor - gorge.bed) / (s.to - s.from), up = (y: number) => (p: number[]): number => y - 0.001 - p[1]; // (a floor level with the street is the street's)
    const out: ((p: number[], q: Row) => number)[][] = [[up(tops[tops.length - 1])], [up(shaft.bed), (_, q) => q[SHAFT] - shaft.r], [up(river.bed), (_, q) => q[RIVER] - river.half, (_, q) => q[Z] - river.north], [up(gorge.bed), (_, q) => q[GORGE] - gorge.half, (_, q) => gorge.south - q[Z]],
      [up(gorge.bed), (p, q) => (floor - (q[ALONG] - s.from) * steep - p[1]) / 1.4, (_, q) => gorge.half - q[SIDE], (_, q) => q[SIDE] - gorge.half - s.wide, (_, q) => q[ALONG] - s.long, (_, q) => gorge.south - q[Z]], [up(floor), (p) => p[1] - tops[0], (_, q) => q[f]]];
    tops.forEach((t, j) => { const low = j ? tops[j - 1] : floor; out.push([up(low), (p) => p[1] - t, (p, q) => q[f] - q[f + 1 + j] + (t - p[1]) * lean]); }); return out;
  }
  /** The walls, floor and ceiling of each room, where they are in the rock and not in the next room: in one piece where all of it is rock, in pieces of a metre where it comes out */
  private roomFaces(put: (t: Tri) => void): void {
    for (const r of this.rooms) {
      if (r.hole) continue; const a = (r.yaw * Math.PI) / 180, axes = [[Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]], others = this.rooms.filter((o) => o !== r), airs = this.airs(this.bankOf(this.row(r.c[0], r.c[2])));
      type At = { p: number[]; q: Row }; const mix = (m: At, n: At, t: number): At => ({ p: mix3(m.p, n.p, t), q: between(m.q, n.q, t) });
      for (let ax = 0; ax < 3; ax++) for (const sign of [-1, 1]) {
        const u = (ax + 1) % 3, v = (ax + 2) % 3, open = others.map((o) => this.joined(o, ax === 1 ? null : axes[ax].map((n) => n * sign))), point = (s: number, t: number): At => { const p = [0, 1, 2].map((i) => r.c[i] + axes[ax][i] * sign * r.half[ax] + axes[u][i] * s + axes[v][i] * t); return { p, q: this.row(p[0], p[2]) }; };
        const lay = (s0: number, s1: number, t0: number, t1: number): void => {
          const quad = [point(s0, t0), point(s1, t0), point(s1, t1), point(s0, t1)], reach = Math.hypot(s1 - s0, t1 - t0) * 0.6, near = airs.filter((fs) => !fs.some((f) => quad.every((c) => f(c.p, c.q) >= reach)));
          if (near.length && Math.max(s1 - s0, t1 - t0) > 1) { if (s1 - s0 > t1 - t0) { const m = (s0 + s1) / 2; lay(s0, m, t0, t1); lay(m, s1, t0, t1); } else { const m = (t0 + t1) / 2; lay(s0, s1, t0, m); lay(s0, s1, m, t1); } return; }
          if (sign > 0) quad.reverse(); // (seen from inside)
          let polys = [quad]; for (const fs of near) polys = polys.flatMap((poly) => { const keep: At[][] = []; let left = poly; for (const f of fs) { const [under, over] = split(left, (c) => f(c.p, c.q), mix); if (over.length > 2) keep.push(over); left = under; if (left.length < 3) break; } return left.length < 3 && keep.length < 2 ? [poly] : keep; });
          let bare = polys.map((poly) => poly.map((c) => c.p)); for (const o of open) bare = bare.flatMap((p) => this.outside(p, o));
          for (const p of bare) for (let i = 2; i < p.length; i++) put([p[0], p[i - 1], p[i]]);
        };
        lay(-r.half[u], r.half[u], -r.half[v], r.half[v]);
      }
    }
  }
}

// Two faces that lie in one plane and look the same way flicker: the depth buffer cannot say which is in front, and says
// another thing for every pixel. In a place built of boxes that happens wherever a sheet lies flush on a roof or a block
// ends where its neighbour does. So before a place is painted its parts are moved a hair apart, by one rule: what is laid
// on comes to the front, what it is laid on stays. It is for the eye only: the colliders are taken before it.
import type { Quat } from '../core/physics';
import type { Part } from './build';

/** so far one face is put before the next (m), near and, for the large ones that are seen across the city, far */
const HAIR = 0.02, WIDE = 0.04;
/** a face of this much is seen across the city (m²) */
const LARGE = 8;
/** nearer than this is one plane (m); less of an overlap than this each way is an edge (m) */
export const SAME = 0.006, EDGE = 0.05;
/** a part thinner than this is moved as a whole, and keeps its measure: a sheet, a board, a line of paint (m) */
const THIN = 0.4;

type V = [number, number, number];
export interface Face { p: Part; axis: 0 | 1 | 2; sign: 1 | -1; /** out of it, along it, up it */ n: V; u: V; v: V; /** its middle, and half its size */ o: V; hu: number; hv: number }
const H = ['hx', 'hy', 'hz'] as const;
const AXES: readonly V[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const turned = ({ x, y, z, w }: Quat, v: V): V => {
  const a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a];
};

/** every face of these parts that is more than an edge */
export function facesOf(parts: Iterable<Part>): Face[] {
  const out: Face[] = [];
  for (const p of parts) if (!p.ghost) {
    const ax = p.rot ? AXES.map((a) => turned(p.rot!, a)) : AXES;
    for (const k of [0, 1, 2] as const) {
      // (a drum has a head and a foot, and its side lies in no plane)
      if (p.drum && k !== 1) continue;
      const i = (k + 1) % 3, j = (k + 2) % 3, hu = p[H[i]], hv = p[H[j]];
      if (hu < EDGE || hv < EDGE) continue;
      for (const sign of [1, -1] as const) { const n = ax[k].map((x) => x * sign) as V; out.push({ p, axis: k, sign, n, u: ax[i], v: ax[j], o: [p.x + n[0] * p[H[k]], p.y + n[1] * p[H[k]], p.z + n[2] * p[H[k]]], hu, hv }); }
    }
  }
  return out;
}
/** do two faces of one plane lie over one another? */
export function over(a: Face, b: Face): boolean {
  const d: V = [b.o[0] - a.o[0], b.o[1] - a.o[1], b.o[2] - a.o[2]], apart = (f: Face, w: V, h: number): boolean => Math.abs(dot(d, w)) > h - EDGE + Math.abs(dot(f.u, w)) * f.hu + Math.abs(dot(f.v, w)) * f.hv;
  return !apart(b, a.u, a.hu) && !apart(b, a.v, a.hv) && !apart(a, b.u, b.hu) && !apart(a, b.v, b.hv);
}


/** faces by the way they look and how far out they lie, so that those near one plane are found at once */
export class Planes {
  private readonly at = new Map<string, Map<number, { f: Face; d: number }[]>>();
  private list(f: Face): Map<number, { f: Face; d: number }[]> { const k = f.n.map((x) => Math.round(x * 300) + 0).join(); let l = this.at.get(k); if (!l) this.at.set(k, (l = new Map())); return l; }
  static out(f: Face): number { return dot(f.n, f.o); }
  add(f: Face, d = Planes.out(f)): void { const l = this.list(f), k = Math.floor(d), b = l.get(k); if (b) b.push({ f, d }); else l.set(k, [{ f, d }]); }
  /** those that lie over this face and no further before or behind it than `reach` (under a metre) */
  near(f: Face, reach: number, d = Planes.out(f)): { f: Face; d: number }[] {
    const l = this.list(f), out: { f: Face; d: number }[] = [];
    for (let k = Math.floor(d - reach); k <= Math.floor(d + reach); k++) for (const g of l.get(k) ?? []) if (Math.abs(g.d - d) <= reach && g.f.p !== f.p && over(g.f, f)) out.push(g);
    return out;
  }
}
/** what stands where, to tell whether a face can be seen at all */
export class Inside {
  private readonly at = new Map<number, Part[]>();
  private readonly ax = new Map<Part, readonly V[]>();
  private static readonly G = 4;
  constructor(parts: Iterable<Part>) {
    const { G } = Inside;
    for (const p of parts) if (!p.ghost && p.shade !== 'bars' && p.shade !== 'folk') {
      const ax = p.rot ? AXES.map((a) => turned(p.rot!, a)) : AXES, r = (k: number): number => Math.abs(ax[0][k]) * p.hx + Math.abs(ax[1][k]) * p.hy + Math.abs(ax[2][k]) * p.hz;
      if (p.rot) this.ax.set(p, ax);
      for (let i = Math.floor((p.x - r(0)) / G); i <= (p.x + r(0)) / G; i++) for (let k = Math.floor((p.z - r(2)) / G); k <= (p.z + r(2)) / G; k++) { const l = this.at.get(i * 4096 + k); if (l) l.push(p); else this.at.set(i * 4096 + k, [p]); }
    }
  }
  has(x: number, y: number, z: number): boolean {
    const { G } = Inside;
    return (this.at.get(Math.floor(x / G) * 4096 + Math.floor(z / G)) ?? []).some((p) => {
      const d: V = [x - p.x, y - p.y, z - p.z], ax = this.ax.get(p) ?? AXES, a = dot(d, ax[0]), b = dot(d, ax[1]), c = dot(d, ax[2]);
      return Math.abs(b) < p.hy - 1e-3 && (p.drum ? Math.hypot(a, c) < p.hx - 1e-3 : Math.abs(a) < p.hx - 1e-3 && Math.abs(c) < p.hz - 1e-3);
    });
  }
  /** can any of this face be seen? (felt for every half metre, just before it) */
  sees(f: Face, most = 12): boolean {
    const nu = Math.min(most, Math.max(1, Math.round(f.hu * 4))), nv = Math.min(most, Math.max(1, Math.round(f.hv * 4)));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = (((i + 0.5) / nu) * 2 - 1) * f.hu, b = (((j + 0.5) / nv) * 2 - 1) * f.hv;
      if (!this.has(f.o[0] + f.u[0] * a + f.v[0] * b + f.n[0] * 0.02, f.o[1] + f.u[1] * a + f.v[1] * b + f.n[1] * 0.02, f.o[2] + f.u[2] * a + f.v[2] * b + f.n[2] * 0.02)) return true;
    }
    return false;
  }
}
/** `i`: which part, of all the parts of all the places in a row; which face of it, and how far out that comes (m) */
export interface Move { i: number; axis: 0 | 1 | 2; sign: 1 | -1; by: number }

/** Where the parts of all places together have to go so that no two faces share a plane. Homes stay: they are painted from
 *  their own list. It takes a second, so it is done when the site is built (ground/shade.ts) */
export function apart(parts: readonly Part[]): Move[] {
  const now = parts.map((p) => ({ ...p })), all: Move[] = [];
  // (a part that went clear with one face may have come to another with the next)
  for (let n = 0; n < 5; n++) { const more = once(now); if (!more.length) break; putApart(now, more); all.push(...more); }
  return all;
}
function once(parts: readonly Part[]): Move[] {
  const which = new Map(parts.map((p, i) => [p, i])), all = new Planes(), done = new Planes(), moves: Move[] = [], stands = new Inside(parts), list = facesOf(parts);
  // what is only seen is laid on what stands; and of two alike the smaller on the larger
  const rank = (f: Face): number => (f.p.home !== undefined ? -2e9 : f.p.soft ? 1e9 : 0) - f.hu * f.hv;
  for (const f of list) all.add(f);
  // (first all that lies free already, or a floor would be lifted into the line that is painted on it)
  const twins = list.filter((f) => { const free = f.p.home !== undefined || !all.near(f, SAME).length || !stands.sees(f); if (free) done.add(f); return !free; });
  for (const f of twins.sort((a, b) => rank(a) - rank(b))) {
    const d = Planes.out(f), on = done.near(f, 0.5, d), same = on.filter((g) => Math.abs(g.d - d) < SAME), far = (g: Face): boolean => Math.min(f.hu, g.hu) * Math.min(f.hv, g.hv) * 4 > LARGE && f.n[1] < 0.7;
    const fits = (by: number, part: number): boolean => on.every((g) => { const was = d - g.d, is = was + by, one = Math.abs(was) < SAME; return Math.abs(is) > (one ? (far(g.f) ? WIDE : HAIR) : Math.min(Math.abs(was), HAIR)) * part && (one || Math.sign(is) === Math.sign(was)); });
    // (a wall of homes has its windows at its face: a block flush with it goes back, and does not come over them. And what is
    // of one kind with all it lies on is better gone than seen to stand out)
    const back = !f.p.soft && f.axis !== 1 && same.some((g) => g.f.p.home !== undefined), alike = same.every((g) => g.f.p.shade === f.p.shade), ways = back ? [-1] : alike ? [-1, 1] : [1, -1];
    let by = 0;
    if (same.length) find: for (const part of [0.95, 0.45]) for (const way of ways) for (let k = 1; k <= 16; k++) if (fits((way * k * HAIR) / 2, part)) { by = (way * k * HAIR) / 2; break find; }
    // (a thin part goes whole: flush on both sides, it goes one way now, and is asked again)
    const i = which.get(f.p)!;
    if (by && f.p[H[f.axis]] * 2 < THIN && moves.some((m) => m.i === i && m.axis === f.axis)) by = 0;
    if (by) moves.push({ i, axis: f.axis, sign: f.sign, by: Math.round(by * 1e4) / 1e4 });
    done.add(f, d + by);
  }
  return moves;
}
/** does it: to parts as they were when apart() was asked */
export function putApart(parts: readonly Part[], moves: readonly Move[]): void {
  for (const { i, axis, sign, by } of moves) {
    const p = parts[i], n = p.rot ? turned(p.rot, AXES[axis] as V) : AXES[axis], whole = p[H[axis]] * 2 < THIN, k = (whole ? by : by / 2) * sign;
    if (!whole) p[H[axis]] += by / 2;
    p.x += n[0] * k; p.y += n[1] * k; p.z += n[2] * k;
  }
}

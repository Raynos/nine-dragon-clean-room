/**
 * The pieces hung in the open: bridges, balconies and pipes over the canyons, the steps of every climb, and
 * the steps that make each ledge of the Mass reachable. Each piece to stand on has the anchor that puts you
 * there, and each anchor the spot it is thrown from.
 */
import { crossings } from '../city/crossings';
import { CityQuery } from '../city/query';
import type { CityPlan, Condition, Vec3 } from '../city/types';
import { hash2 } from '../core/rng';
import { cellOf, type CellId } from '../core/space';
import { M } from '../metrics';
import { clash, fits, spoils, type Climb } from './climb';
import { COL, Columns, colOf, mid, STOREY, type Floor } from './columns';
import type { Hand } from './hand';
import { climbs, type Climbs } from './rungs';

export interface Piece {
  readonly id: string;
  readonly kind: 'bridge' | 'balcony' | 'pipe' | 'rest' | 'step';
  /** Middle of its top face. */
  readonly x: number; readonly y: number; readonly z: number;
  /** Unit vector in plan along its length. */
  readonly ax: number; readonly az: number;
  readonly length: number; readonly width: number; readonly thick: number;
}
export interface KitAnchor {
  readonly id: string;
  readonly x: number; readonly y: number; readonly z: number;
  readonly land: Vec3;
  /** Where a hero stands to throw at it. */
  readonly from: Vec3;
  /** The Piece it lands on, if not the city's own floor. */
  readonly on?: string;
  /** The Piece it is thrown from. */
  readonly off?: string;
  /** The net it is thrown from: only while that hangs. */
  readonly net?: string;
  readonly needs: readonly Condition[];
}
export interface Kit { pieces: Piece[]; anchors: KitAnchor[] }

/** The anchor hangs this far out from the lip and over it, as on the test course. */
const ARM = 0.6, OVER = 0.2;
/** Highest ledge the generator asks a double jump for: one storey. */
export const JUMP = M.designLedgeDoubleJump;
/** Steps to a ledge, in height. */
const STEP = 10;
/** One way up to a ledge in every so many columns of its edge. */
const REACH = 4;
/** Where to stand for the first throw: this far out from the wall, left or right of the step. Tried in turn. */
const STANDS = [[1.2, 1], [1.2, -1], [2.9, 1], [2.9, -1]] as const;
/** Ledges with more air than this below them are left to glide and drop from. */
const TALLEST = 90;

export class KitMaker {
  readonly climbs: Climbs;
  readonly columns: Columns;
  private readonly fixed = new Map<CellId, Kit>();
  private readonly edges = new Map<number, Edge[]>();
  private readonly dropped: ReadonlySet<string>;
  /** the crossings and ladders, each with its throw, by 16 m squares */
  private readonly set = new Map<string, Climb[]>();

  constructor(readonly plan: CityPlan, readonly hand: Hand) {
    this.climbs = climbs(plan);
    this.columns = new Columns(plan, hand, this.climbs);
    this.dropped = new Set(hand.drop);
    const own: { p: Piece | null; a: KitAnchor | null; must: boolean }[] = [];
    let must = false;
    const put = (p: Piece | null, a: KitAnchor | null): void => { own.push({ p: p && !this.dropped.has(p.id) ? p : null, a: a && !this.dropped.has(a.id) ? a : null, must }); };
    // ---- over the canyons
    const stood = new Map<string, string>();
    for (const c of crossings(new CityQuery(plan))) {
      const [ax, az] = c.across;
      const piece: Piece = { id: c.id, kind: c.kind, x: c.at[0], y: c.at[1], z: c.at[2], ax, az, length: c.length, width: c.width, thick: c.kind === 'pipe' ? c.width : 0.35 };
      if (!c.from) { put(piece, null); continue; }
      // a bridge is boarded over its side; a balcony over its front, out towards the middle of the street
      const toMid: [number, number] = [c.from[0] - c.at[0], c.from[2] - c.at[2]];
      const along = toMid[0] * ax + toMid[1] * az;
      const out: [number, number] = c.kind === 'bridge' ? [-az, ax] : along >= 0 ? [ax, az] : [-ax, -az];
      const lip = c.kind === 'bridge' ? c.width / 2 : c.length / 2;
      const key = c.from.join();
      put(piece, {
        id: `${c.id}/hook`, x: c.at[0] + out[0] * (lip + ARM), y: c.at[1] + OVER, z: c.at[2] + out[1] * (lip + ARM),
        land: [c.at[0] + out[0] * (lip - 1.4), c.at[1], c.at[2] + out[1] * (lip - 1.4)], from: c.from, on: c.id, off: stood.get(key), needs: [],
      });
      stood.set(c.at.join(), c.id);
    }
    // ---- ladders and hook climbs
    must = true;
    const rests = new Map<string, string>();
    for (const r of this.climbs.rungs) {
      const [ox, oz] = r.out, off = rests.get(`${r.link} ${r.from.join()}`);
      if (r.last) {
        // the lip is where the paving starts, going in from the hatch
        let t = 0;
        while (t < 6 && !this.paved(r.land[0] - ox * t, r.land[1], r.land[2] - oz * t)) t += 0.1;
        const at = (d: number): Vec3 => [r.land[0] - ox * d, r.land[1], r.land[2] - oz * d];
        const land = at(t + 1.4), hold = at(t - ARM), f = this.columns.floorUnder(colOf(land[0]), colOf(land[2]), r.land[1] + 1.5);
        const lip = this.columns.floorUnder(colOf(at(t + 0.05)[0]), colOf(at(t + 0.05)[2]), r.land[1] + 1.5);
        put(null, { id: r.id, x: hold[0], y: Math.max(f?.y ?? 0, lip?.y ?? r.land[1]) + OVER + 0.1, z: hold[2], land: [land[0], f?.y ?? r.land[1], land[2]], from: r.from, off, needs: r.needs, ...(r.net ? { net: r.net } : {}) });
      } else {
        rests.set(`${r.link} ${r.land.join()}`, r.id);
        put({ id: r.id, kind: 'rest', x: r.land[0], y: r.land[1], z: r.land[2], ax: ox, az: oz, length: 2.6, width: 3, thick: 0.3 }, {
          id: `${r.id}/hook`, x: r.land[0] + ox * (1.3 + ARM), y: r.land[1] + OVER, z: r.land[2] + oz * (1.3 + ARM), land: r.land, from: r.from, on: r.id, off, needs: r.needs, ...(r.net ? { net: r.net } : {}),
        });
      }
    }
    for (const a of hand.anchors) put(null, { id: a.id, x: a.at[0], y: a.at[1], z: a.at[2], land: a.land, from: a.from, needs: [] });
    // a crossing whose throw cannot be played keeps its bridge and loses its hook
    for (const o of own) if (o.p) this.near({ pieces: [o.p], anchors: [] }, true);
    for (const o of [...own].sort((x, y) => Number(y.must) - Number(x.must))) {
      if (!o.a) continue;
      if (!o.must && !o.a.off) {
        const foot = this.columns.footing(o.a.from);
        if (!foot) { o.a = null; continue; }
        o.a = { ...o.a, from: foot };
      }
      const c: Climb = { pieces: [], anchors: [o.a] };
      if (!o.must && (!fits(c, this.columns) || this.near(c).some((n) => clash(n, c)))) { o.a = null; continue; }
      this.near(c, true);
    }
    for (const { p, a } of own) {
      if (p) this.cell(p.x, p.y, p.z).pieces.push(p);
      if (a) this.cell(a.x, a.y, a.z).anchors.push(a);
    }
  }

  /** The crossings and ladders round a climb; `keep` puts it among them. */
  private near(c: Climb, keep = false): Climb[] {
    const at = [...c.pieces, ...c.anchors], xs = at.map((p) => p.x), ys = at.map((p) => p.y), zs = at.map((p) => p.z), out = new Set<Climb>();
    const r = keep ? Math.max(0, ...c.pieces.map((p) => p.length / 2)) : 15, sq = (v: number): number => Math.floor(v / 16);
    for (let i = sq(Math.min(...xs) - r); i <= sq(Math.max(...xs) + r); i++) for (let k = sq(Math.min(...zs) - r); k <= sq(Math.max(...zs) + r); k++) for (let j = sq(Math.min(...ys) - (keep ? 0 : 15)); j <= sq(Math.max(...ys) + (keep ? 0 : 15)); j++) {
      const key = `${i},${j},${k}`, list = this.set.get(key);
      if (keep) { if (list) list.push(c); else this.set.set(key, [c]); } else for (const o of list ?? []) out.add(o);
    }
    return [...out];
  }
  private cell(x: number, y: number, z: number): Kit {
    const id = cellOf(x, y, z);
    let k = this.fixed.get(id);
    if (!k) this.fixed.set(id, (k = { pieces: [], anchors: [] }));
    return k;
  }
  private paved(x: number, y: number, z: number): boolean {
    return this.columns.at(colOf(x), colOf(z)).floors.some((f) => Math.abs(f.y - y) < 1.6);
  }

  /** The kit of one cell: all that hangs in it, though the ledge a climb leads to may be a cell or two further up. */
  of(id: CellId, i0: number, j0: number, y0: number, y1: number, n: number): Kit {
    const own = this.fixed.get(id), out: Kit = { pieces: [...(own?.pieces ?? [])], anchors: [...(own?.anchors ?? [])] };
    const inside = (p: { x: number; y: number; z: number }): boolean => cellOf(p.x, p.y, p.z) === id;
    // (a step hangs up to three columns out from its ledge)
    for (let i = i0 - 3; i < i0 + n + 3; i++) for (let j = j0 - 3; j < j0 + n + 3; j++) for (const e of this.edgesOf(i, j)) {
      if (e.y < y0 - 1 || e.y - e.h >= y1 || !this.kept(i, j, e)) continue;
      out.pieces.push(...e.climb.pieces.filter(inside)); out.anchors.push(...e.climb.anchors.filter(inside));
    }
    return out;
  }

  // ---------------------------------------------------------------- ways up to a ledge
  /** The edges of the ledges in a column that need a way up: over a drop too high to jump. */
  private edgesOf(i: number, j: number): Edge[] {
    const key = i * 1024 + j;
    let list = this.edges.get(key);
    if (list) return list;
    list = [];
    for (const f of this.columns.at(i, j).floors) {
      if (f.kind !== 'ledge') continue;
      const ways: Omit<Edge, 'climb'>[] = [];
      for (const [di, dj] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
        const under = this.drop(i, j, di, dj, f);
        if (under === null) continue;
        const h = f.y - under;
        if (h > JUMP + 0.05 && h <= TALLEST) ways.push({ y: f.y, di, dj, h, hash: hash2(i, j, Math.round(f.y * 4)) });
      }
      for (const e of ways.sort((p, q) => p.h - q.h)) {
        const climb = STANDS.map(([out, hand]) => this.steps(i, j, e, out, hand)).find((c) => c && !spoils(c, c) && fits(c, this.columns) && !this.near(c).some((o) => clash(o, c)));
        if (climb) { list.push({ ...e, climb }); break; }
      }
    }
    this.edges.set(key, list);
    return list;
  }
  /** Height of the floor a step off this edge meets, if its steps would hang on solid wall and in free air. */
  private drop(i: number, j: number, di: number, dj: number, f: Floor): number | null {
    const c = this.columns, oi = i + di, oj = j + dj, k = Math.floor(f.y / STOREY + 1e-6);
    if (!c.openAt(oi, oj, k)) return null;
    const under = c.floorUnder(oi, oj, f.y + 0.3);
    if (!under || under.kind === 'slot') return null;
    for (let y = f.y; y > under.y; y -= 4) if (c.ridden(mid(oi), y, mid(oj), 4.5)) return null;
    for (let s = 1; s * STEP < f.y - under.y - 3; s++) {
      const ks = Math.floor((f.y - s * STEP) / STOREY);
      if (c.openAt(i, j, ks) || !c.openAt(oi + di, oj + dj, ks)) return null;
    }
    return under.y;
  }
  /** This edge's number is the lowest of its ledge for REACH columns round. */
  private first(i: number, j: number, e: Edge): boolean {
    for (let a = -REACH; a <= REACH; a++) for (let b = -REACH; b <= REACH; b++) {
      if (a || b) for (const o of this.edgesOf(i + a, j + b)) if (Math.abs(o.y - e.y) < 0.1 && (o.hash < e.hash || (o.hash === e.hash && (a < 0 || (a === 0 && b < 0))))) return false;
    }
    return true;
  }
  private readonly keeps = new Map<Edge, boolean>();
  /** The first of its ledge hereabouts, and no climb that counts before it is in its way. */
  private kept(i: number, j: number, e: Edge): boolean {
    let k = this.keeps.get(e);
    if (k !== undefined) return k;
    k = this.first(i, j, e);
    for (let a = -REACH; k && a <= REACH; a++) for (let b = -REACH; k && b <= REACH; b++) for (const o of this.edgesOf(i + a, j + b)) {
      if (o === e || o.hash > e.hash || (o.hash === e.hash && o.y >= e.y) || o.y - o.h > e.y + 16 || e.y - e.h > o.y + 16) continue;
      if (clash(o.climb, e.climb) && this.kept(i + a, j + b, o)) { k = false; break; }
    }
    this.keeps.set(e, k);
    return k;
  }
  private steps(i: number, j: number, e: Omit<Edge, 'climb'>, stand: number, hand: 1 | -1): Climb | null {
    const id = `ledge ${i},${j},${Math.round(e.y)}`;
    if (this.dropped.has(id)) return null;
    const out: Kit = { pieces: [], anchors: [] };
    const n = Math.max(0, Math.ceil((e.h - STEP - 0.6) / STEP));
    // the wall's face, at the edge between the two columns
    const fx = mid(i) + (e.di * COL) / 2, fz = mid(j) + (e.dj * COL) / 2, tx = -e.dj, tz = e.di;
    const base = e.y - e.h;
    const first = (n % 2 ? -1 : 1) * 1.1 * hand;
    let from: Vec3 = [fx + e.di * stand + tx * first, base, fz + e.dj * stand + tz * first], off: string | undefined;
    const under = this.columns.floorUnder(colOf(from[0]), colOf(from[2]), base + 1.5);
    from = [from[0], under ? under.y : base, from[2]];
    if (!under || Math.abs(under.y - base) > 2) from = [mid(i + e.di), base, mid(j + e.dj)];
    const foot = this.columns.footing(from);
    if (!foot) return null;
    from = foot;
    for (let s = n; s >= 1; s--) {
      const side = (s % 2 ? 1.5 : -1.5) * hand, y = e.y - (s * (e.h - 0)) / (n + 1);
      const at: Vec3 = [fx + e.di * 0.9 + tx * side, y, fz + e.dj * 0.9 + tz * side], pid = `${id}/step-${s}`;
      out.pieces.push({ id: pid, kind: 'step', x: at[0], y, z: at[2], ax: e.di, az: e.dj, length: 2.2, width: 2.6, thick: 0.3 });
      out.anchors.push({ id: `${pid}/hook`, x: at[0] + e.di * (1.1 + ARM), y: y + OVER, z: at[2] + e.dj * (1.1 + ARM), land: at, from, on: pid, off, needs: [] });
      from = at; off = pid;
    }
    out.anchors.push({ id: `${id}/hook`, x: fx + e.di * ARM, y: e.y + OVER, z: fz + e.dj * ARM, land: [mid(i), e.y, mid(j)], from, off, needs: [] });
    return out;
  }
}
interface Edge { y: number; di: number; dj: number; h: number; hash: number; climb: Climb }

export const eyeOf = (p: Vec3): Vec3 => [p[0], p[1] + M.grappleFrom, p[2]];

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
/** Ledges with more air than this below them are left to glide and drop from. */
const TALLEST = 90;

export class KitMaker {
  readonly climbs: Climbs;
  readonly columns: Columns;
  private readonly fixed = new Map<CellId, Kit>();
  private readonly edges = new Map<number, Edge[]>();
  private readonly dropped: ReadonlySet<string>;

  constructor(readonly plan: CityPlan, readonly hand: Hand) {
    this.climbs = climbs(plan);
    this.columns = new Columns(plan, hand, this.climbs);
    this.dropped = new Set(hand.drop);
    const put = (p: Piece | null, a: KitAnchor | null): void => {
      if (p && !this.dropped.has(p.id)) this.cell(p.x, p.y, p.z).pieces.push(p);
      if (a && !this.dropped.has(a.id)) this.cell(a.x, a.y, a.z).anchors.push(a);
    };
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
        put(null, { id: r.id, x: hold[0], y: Math.max(f?.y ?? 0, lip?.y ?? r.land[1]) + OVER + 0.1, z: hold[2], land: [land[0], f?.y ?? r.land[1], land[2]], from: r.from, off, needs: r.needs });
      } else {
        rests.set(`${r.link} ${r.land.join()}`, r.id);
        put({ id: r.id, kind: 'rest', x: r.land[0], y: r.land[1], z: r.land[2], ax: ox, az: oz, length: 2.6, width: 3, thick: 0.3 }, {
          id: `${r.id}/hook`, x: r.land[0] + ox * (1.3 + ARM), y: r.land[1] + OVER, z: r.land[2] + oz * (1.3 + ARM), land: r.land, from: r.from, on: r.id, off, needs: r.needs,
        });
      }
    }
    for (const a of hand.anchors) put(null, { id: a.id, x: a.at[0], y: a.at[1], z: a.at[2], land: a.land, from: a.from, needs: [] });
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

  /** The kit of one cell, and the ledge steps whose ledge stands in column range i0..i1, j0..j1, k0..k1. */
  of(id: CellId, i0: number, j0: number, y0: number, y1: number, n: number): Kit {
    const own = this.fixed.get(id), out: Kit = { pieces: [...(own?.pieces ?? [])], anchors: [...(own?.anchors ?? [])] };
    for (let i = i0; i < i0 + n; i++) for (let j = j0; j < j0 + n; j++) {
      for (const e of this.edgesOf(i, j)) if (e.y >= y0 && e.y < y1 && this.first(i, j, e)) this.steps(i, j, e, out);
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
      let best: Edge | null = null;
      for (const [di, dj] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
        const under = this.drop(i, j, di, dj, f);
        if (under === null) continue;
        const h = f.y - under;
        if (h > JUMP + 0.05 && h <= TALLEST && (!best || h < best.h)) best = { y: f.y, di, dj, h, hash: hash2(i, j, Math.round(f.y * 4)) };
      }
      if (best) list.push(best);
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
  private steps(i: number, j: number, e: Edge, out: Kit): void {
    const id = `ledge ${i},${j},${Math.round(e.y)}`;
    if (this.dropped.has(id)) return;
    const n = Math.max(0, Math.ceil((e.h - STEP - 0.6) / STEP));
    // the wall's face, at the edge between the two columns
    const fx = mid(i) + (e.di * COL) / 2, fz = mid(j) + (e.dj * COL) / 2, tx = -e.dj, tz = e.di;
    const base = e.y - e.h;
    let from: Vec3 = [fx + e.di * 1.2 + tx * (n % 2 ? -1 : 1) * 1.1, base, fz + e.dj * 1.2 + tz * (n % 2 ? -1 : 1) * 1.1], off: string | undefined;
    const under = this.columns.floorUnder(colOf(from[0]), colOf(from[2]), base + 1.5);
    from = [from[0], under ? under.y : base, from[2]];
    if (!under || Math.abs(under.y - base) > 2) from = [mid(i + e.di), base, mid(j + e.dj)];
    for (let s = n; s >= 1; s--) {
      const side = s % 2 ? 1.5 : -1.5, y = e.y - (s * (e.h - 0)) / (n + 1);
      const at: Vec3 = [fx + e.di * 0.9 + tx * side, y, fz + e.dj * 0.9 + tz * side], pid = `${id}/step-${s}`;
      out.pieces.push({ id: pid, kind: 'step', x: at[0], y, z: at[2], ax: e.di, az: e.dj, length: 2.2, width: 2.6, thick: 0.3 });
      out.anchors.push({ id: `${pid}/hook`, x: at[0] + e.di * (1.1 + ARM), y: y + OVER, z: at[2] + e.dj * (1.1 + ARM), land: at, from, on: pid, off, needs: [] });
      from = at; off = pid;
    }
    out.anchors.push({ id: `${id}/hook`, x: fx + e.di * ARM, y: e.y + OVER, z: fz + e.dj * ARM, land: [mid(i), e.y, mid(j)], from, off, needs: [] });
  }
}
interface Edge { y: number; di: number; dj: number; h: number; hash: number }

export const eyeOf = (p: Vec3): Vec3 => [p[0], p[1] + M.grappleFrom, p[2]];

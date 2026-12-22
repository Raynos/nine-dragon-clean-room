// The slow check: what falls after a blast, worked out from the rules as they are written down and from nothing else. It takes nothing
// from src, not even a number, and asks everything again each time. It knows houses on houses and bridges from wall to wall, and
// makes the whole town itself from the same short list that the plan for the game is made from.
//
// The rules. A bay is a room of 5 by 5 m and one storey. It stands
//   on the ground; or on standing bays under at least a quarter of it, when what of it lies past them is within its reach;
//   between two bays that stand like that, in a straight row of its own storey, no further apart than its material spans. A second
//     row may lie across the first;
//   or out past one that stands on its feet, within its reach. Reach is added up from the ground, as shares of what each material has.
// A bay is crushed by more than twice what it carried on the first day. Then what is joined together goes over, storey by storey,
// when the storm and its own weight turn it over the edge of what it really touches.
export interface H { id: string; x: number; z: number; /** bays along x and z */ ni: number; nk: number; storeys: number; mat: 'concrete' | 'steel' | 'brick'; on?: string; /** a hole: these bays, up to this storey */ hole?: [number, number, number, number, number] }
/** a steel bridge 4 m wide from the east wall of one house to the west wall of another, on the line of the middles of row `k` */
export interface B { id: string; from: string; to: string; storey: number; z: number }
interface Cell { id: string; h: string; mat: H['mat'] | 'bridge'; s: number; i: number; k: number; x: number; z: number; y: number; hx: number; hz: number; hy: number; dead: number; live: number; ground: boolean; under: { c: Cell; box: [number, number, number, number]; all: boolean }[]; next: (Cell | null)[] }
const HAND = { concrete: { dead: .85, live: .25, span: 15, reach: 2.5 }, steel: { dead: .5, live: .2, span: 30, reach: 5 }, brick: { dead: 1.05, live: .25, span: 5, reach: 0 }, bridge: { dead: .5, live: .5, span: 30, reach: 5 } }, STOREY = 3.5, STORM = .48, HAIR = 1e-4;
type P = [number, number];

export class ByHand {
  readonly cells: Cell[] = []; private readonly rows: Cell[][] = []; private readonly first = new Map<Cell, number>(); /** the closest any answer came to going the other way, as a part of the whole */ close = Infinity;
  constructor(houses: H[], bridges: B[]) {
    const done = new Map<string, { h: H; base: number; at: Map<string, Cell> }>();
    for (const h of houses) {
      const low = h.on ? done.get(h.on)! : null, base = low ? low.base + low.h.storeys * STOREY : 0, at = new Map<string, Cell>(), m = HAND[h.mat]; done.set(h.id, { h, base, at });
      for (let s = 0; s < h.storeys; s++) { const row: Cell[] = []; for (let k = 0; k < h.nk; k++) for (let i = 0; i < h.ni; i++) {
        if (h.hole && i >= h.hole[0] && i < h.hole[2] && k >= h.hole[1] && k < h.hole[3] && s < h.hole[4]) continue;
        const c: Cell = { id: `${h.id}/${s}/${i},${k}`, h: h.id, mat: h.mat, s, i, k, x: h.x + 5 * i + 2.5, z: h.z + 5 * k + 2.5, y: base + (s + .5) * STOREY, hx: 2.5, hz: 2.5, hy: STOREY / 2, dead: 25 * m.dead, live: 25 * m.live, ground: s === 0 && !low, under: [], next: [null, null, null, null] };
        const feet = s ? [at.get(`${i},${k},${s - 1}`)] : low ? [...low.at.values()].filter((q) => q.s === low.h.storeys - 1) : []; for (const q of feet) if (q) { const box: [number, number, number, number] = [Math.max(c.x, q.x) - 2.5, Math.max(c.z, q.z) - 2.5, Math.min(c.x, q.x) + 2.5, Math.min(c.z, q.z) + 2.5], w = box[2] - box[0], d = box[3] - box[1]; if (w > 1e-9 && d > 1e-9 && w * d > .05) c.under.push({ c: q, box, all: w * d > 25 - 1e-4 }); }
        at.set(`${i},${k},${s}`, c); row.push(c); this.cells.push(c);
      } for (const c of row) c.next = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => at.get(`${c.i + a},${c.k + b},${s}`) ?? null); this.rows.push(row); }
    }
    for (const b of bridges) {
      const p = done.get(b.from)!, q = done.get(b.to)!, wall = (o: typeof p, i: number): Cell => o.at.get(`${i},${Math.floor((b.z - o.h.z) / 5)},${b.storey - 1}`)!, a = wall(p, p.h.ni - 1), e = wall(q, 0), x0 = a.x + 2.5, x1 = e.x - 2.5, n = Math.ceil((x1 - x0) / 5 - .01), step = (x1 - x0) / n, row: Cell[] = [];
      for (let i = 0; i < n; i++) row.push({ id: `${b.id}/${i}`, h: b.id, mat: 'bridge', s: 0, i, k: 0, x: x0 + (i + .5) * step, z: b.z, y: a.y + 1.25, hx: step / 2, hz: 2, hy: .5, dead: .5 * step * 4, live: .5 * step * 4, ground: false, under: [], next: [null, null, null, null] });
      row.forEach((c, i) => { c.next = [row[i + 1] ?? e, null, row[i - 1] ?? a, null]; }); this.cells.push(...row); this.rows.push(row);
    }
    for (const [c, l] of this.carry(new Set()).load) this.first.set(c, l);
  }
  private near(a: number, b: number): void { const d = Math.abs(a - b) / Math.max(1, Math.abs(a), Math.abs(b)); if (d > 1e-7) this.close = Math.min(this.close, d); }

  /** who stands, how, on whom, and what each carries */
  private carry(gone: ReadonlySet<Cell>): { how: Map<Cell, 'feet' | 'between' | 'across' | 'out'>; load: Map<Cell, number>; side: Map<Cell, [Cell, number][]> } {
    const how = new Map<Cell, 'feet' | 'between' | 'across' | 'out'>(), spent = new Map<Cell, number>(), side = new Map<Cell, [Cell, number][]>(), load = new Map<Cell, number>();
    for (const row of [...this.rows.filter((r) => r[0].mat !== 'bridge').sort((a, b) => a[0].y - b[0].y), ...this.rows.filter((r) => r[0].mat === 'bridge')]) {
      const live = row.filter((c) => !gone.has(c));
      for (const c of live) {
        if (c.ground) { how.set(c, 'feet'); spent.set(c, 0); continue; } const on = c.under.filter((u) => how.has(u.c)); if (!on.length) continue; let u = Math.max(...on.map((q) => spent.get(q.c)!));
        if (!on.some((q) => q.all)) { let area = 0; for (const { box: b } of on) area += (b[2] - b[0]) * (b[3] - b[1]); this.near(area, 6.25); if (area < 6.25) continue; let past = 0; for (const x of [-2.5, 2.5]) for (const z of [-2.5, 2.5]) past = Math.max(past, Math.min(...on.map(({ box: b }) => Math.hypot(Math.max(b[0] - c.x - x, 0, c.x + x - b[2]), Math.max(b[1] - c.z - z, 0, c.z + z - b[3]))))); u += past / Math.max(.15, HAND[c.mat].reach); }
        this.near(u, 1 + HAIR); if (u <= 1 + HAIR) { how.set(c, 'feet'); spent.set(c, u); }
      }
      /** along a row from a bay, over whatever is still there, to the first that stands well enough */
      const seek = (c: Cell, dir: number, well: (q: Cell) => boolean, far: number): { q: Cell; d: number } | null => { const half = (q: Cell): number => dir % 2 ? q.hz : q.hx; let d = half(c), q = c; for (;;) { const r = q.next[dir]; if (!r || gone.has(r)) return null; if (r.h !== c.h) return how.has(r) ? { q: r, d } : null; if (well(r)) return { q: r, d }; d += 2 * half(r); if (d > far) return null; q = r; } };
      for (const [good, name] of [[['feet'], 'between'], [['feet', 'between'], 'across']] as const) { const was = new Map(how), found: [Cell, [Cell, number][], number][] = []; for (const c of live) if (!was.has(c)) { const got: { a: { q: Cell; d: number }; b: { q: Cell; d: number } }[] = []; for (const ax of [0, 1]) { const well = (q: Cell): boolean => (good as readonly string[]).includes(was.get(q) ?? ''), a = seek(c, ax, well, HAND[c.mat].span), b = a && seek(c, ax + 2, well, HAND[c.mat].span); if (a && b && a.d + b.d <= HAND[c.mat].span + HAIR) got.push({ a, b }); } if (got.length) found.push([c, got.flatMap(({ a, b }): [Cell, number][] => [[a.q, b.d / (a.d + b.d) / got.length], [b.q, a.d / (a.d + b.d) / got.length]]), Math.max(...got.flatMap(({ a, b }) => [spent.get(a.q)!, spent.get(b.q)!]))]); } for (const [c, by, u] of found) { how.set(c, name); side.set(c, by); spent.set(c, u); } }
      const was = new Map(how); for (const c of live) if (!was.has(c) && HAND[c.mat].reach) { let best: { q: Cell; u: number } | null = null; for (let dir = 0; dir < 4; dir++) { const r = seek(c, dir, (q) => was.get(q) === 'feet', HAND[c.mat].reach); if (!r) continue; const u = spent.get(r.q)! + (r.d + (dir % 2 ? c.hz : c.hx)) / HAND[c.mat].reach; this.near(u, 1 + HAIR); if (u <= 1 + HAIR && (!best || u <= best.u)) best = { q: r.q, u }; } if (best) { how.set(c, 'out'); side.set(c, [[best.q, 1]]); spent.set(c, best.u); } }
    }
    for (const c of this.cells) if (how.has(c)) load.set(c, c.dead + c.live);
    const down = (row: Cell[]): void => { for (const w of ['out', 'across', 'between']) for (const c of row) if (how.get(c) === w) for (const [q, part] of side.get(c)!) load.set(q, load.get(q)! + load.get(c)! * part); for (const c of row) if (how.get(c) === 'feet') { const on = c.under.filter((u) => how.has(u.c)), areas = on.map(({ box: b }) => (b[2] - b[0]) * (b[3] - b[1])), sum = areas.reduce((a, b) => a + b, 0); on.forEach((u, n) => load.set(u.c, load.get(u.c)! + load.get(c)! * areas[n] / sum)); } };
    for (const row of this.rows.filter((r) => r[0].mat === 'bridge')) down(row); for (const row of this.rows.filter((r) => r[0].mat !== 'bridge').sort((a, b) => b[0].y - a[0].y)) down(row);
    return { how, load, side };
  }

  /** what is joined together above each storey, and does it go over */
  private topple({ how, load, side }: ReturnType<ByHand['carry']>): Set<Cell> {
    const go = new Set<Cell>(), hung = new Map<Cell, number>(); for (const [c, by] of side) if (c.mat === 'bridge') for (const [q, part] of by) if (q.mat !== 'bridge') hung.set(q, (hung.get(q) ?? 0) + load.get(c)! * part);
    for (const row of this.rows) {
      if (row[0].mat === 'bridge') continue; const seen = new Set<Cell>();
      for (const start of row) {
        if (!how.has(start) || seen.has(start)) continue; const lump = new Set([start]); // everything that can be reached without going below this storey
        for (const c of lump) { const beside = c.next.filter((q): q is Cell => !!q && q.h === c.h), up = this.over(c).filter((q) => how.get(q) === 'feet'), down = how.get(c) === 'feet' ? c.under.map((u) => u.c).filter((q) => q.y >= start.y - .01) : []; for (const q of [...beside, ...up, ...down]) if (how.has(q)) lump.add(q); }
        for (const c of lump) if (c.y < start.y + .01) seen.add(c);
        const feet = [...lump].filter((c) => how.get(c) === 'feet' && (c.ground || c.under.some((u) => how.has(u.c) && !lump.has(u.c)))); if (!feet.length || !feet.some((c) => row.includes(c))) continue; const earth = feet.some((c) => c.ground), seat = earth || feet.some((c) => c.under.some((u) => u.c.h !== c.h)), y0 = start.y - STOREY / 2;
        const points = feet.flatMap((c): P[] => { const on = c.under.filter((u) => how.has(u.c)), own: P[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c.x + a * 2.5, c.z + b * 2.5]); return c.ground || on.some((u) => u.all) ? own : on.flatMap(({ box: b }): P[] => [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]); });
        const levels = new Map<string, Cell[]>(); for (const c of lump) { const k = `${c.h} ${c.s}`; (levels.get(k) ?? levels.set(k, []).get(k)!).push(c); }
        for (const [nx, nz, at] of around(points)) {
          let weight = 0, sure = 0, storm = 0; for (const c of lump) { const arm = at - c.x * nx - c.z * nz, w = c.dead + (hung.get(c) ?? 0); weight += (w + c.live) * arm; sure += w * arm + Math.min(0, c.live * arm); }
          if (earth) for (const l of levels.values()) { const v = l.flatMap((c) => [[-2.5, -2.5], [2.5, -2.5], [2.5, 2.5], [-2.5, 2.5]].map(([a, b]) => (c.x + a) * nz - (c.z + b) * nx)); storm += STORM * (Math.max(...v) - Math.min(...v)) * STOREY * (l[0].y - y0); }
          this.near(seat ? sure : weight, seat ? storm : 0); if (seat ? sure < storm - 1e-6 || sure < 0 : weight < -1e-6) { for (const c of lump) go.add(c); break; }
        }
      }
    }
    return go;
  }
  private up: Map<Cell, Cell[]> | null = null;
  private over(c: Cell): Cell[] { if (!this.up) { this.up = new Map(); for (const q of this.cells) for (const u of q.under) (this.up.get(u.c) ?? this.up.set(u.c, []).get(u.c)!).push(q); } return this.up.get(c) ?? []; }

  /** the names of all that is gone or down in the end */
  after(lost: ReadonlySet<string>): Set<string> {
    const gone = new Set(this.cells.filter((c) => lost.has(c.id))); this.close = Infinity;
    for (;;) { const now = this.carry(gone), go = this.cells.filter((c) => { if (gone.has(c)) return false; if (!now.how.has(c)) return true; const most = 2 * Math.max(this.first.get(c)!, c.dead + c.live), l = now.load.get(c)!; this.near(l, most); return l > most + HAIR; }); if (!go.length) go.push(...this.topple(now)); if (!go.length) return new Set([...gone].map((c) => c.id)); for (const c of go) gone.add(c); }
  }
}
/** the sides of the outline round some points: which way each faces, and how far out it is. A side is any line through two of them with the rest behind it */
function around(points: P[]): [number, number, number][] {
  const all = [...new Map(points.map((p) => [p.map((v) => v.toFixed(6)).join(), p])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]), out: [number, number, number][] = []; let at = all[0]; const start = at;
  do { let next = all.find((p) => p !== at)!; for (const p of all) { if (p === at) continue; const t = (next[0] - at[0]) * (p[1] - at[1]) - (next[1] - at[1]) * (p[0] - at[0]); if (t < -1e-9 || Math.abs(t) <= 1e-9 && Math.hypot(p[0] - at[0], p[1] - at[1]) > Math.hypot(next[0] - at[0], next[1] - at[1])) next = p; } const l = Math.hypot(next[0] - at[0], next[1] - at[1]), nx = (next[1] - at[1]) / l, nz = -(next[0] - at[0]) / l; out.push([nx, nz, nx * at[0] + nz * at[1]]); at = next; } while (at !== start && out.length < 500);
  return out;
}

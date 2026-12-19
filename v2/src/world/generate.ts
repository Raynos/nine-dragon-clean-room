/**
 * The greybox of Nine Dragon City, one 64 m cell at a time. A cell is made from its id alone, so cells build
 * in any order and always the same. One run makes its colliders (what core/physics.ts addCell takes), the
 * patches you can stand on, anchors, updrafts, and a light mesh.
 */
import type { CityPlan, CityState, Condition, DistrictId, Link, Net, Vec3 } from '../city/types';
import { inPoly, segDist } from '../city/geom';
import { hash2 } from '../core/rng';
import { cellOf, CELLS, type CellId } from '../core/space';
import { turn, type BoxCol, type CellGeo, type TriCol } from '../core/physics';
import type { CellData, Updraft } from '../core/place';
import { M } from '../metrics';
import { COL, Columns, corner, DECK, glideOff, inCube, isPaved, LAYERS, mid, SIDE, STOREY, type Column, type Floor } from './columns';
import { floors, openings, props, walls, type CellDressing } from './dress';
import { HAND, type Hand } from './hand';
import { KitMaker, type Kit, type KitAnchor, type Piece } from './kit';
import { MeshMaker, type CellMesh } from './mesh';
import { isRail, platforms } from './rides';
import { climbs } from './rungs';

/** Ground of one street, place, Link or ledge within a cell. */
export interface Patch {
  /** Street, Place, Link, station or Piece id; 'ledge' and 'slot' for the Mass's own. */
  readonly id: string;
  readonly kind: Floor['kind'] | 'piece';
  /** Middle of each 2 m tile. */
  readonly tiles: readonly Vec3[];
}
export interface Draft extends Updraft { readonly id: string; readonly needs: readonly Condition[] }
export interface CityCell extends CellGeo {
  readonly id: CellId;
  readonly boxes: readonly BoxCol[];
  readonly tris: TriCol;
  readonly patches: readonly Patch[];
  readonly anchors: readonly KitAnchor[];
  readonly pieces: readonly Piece[];
  readonly updrafts: readonly Draft[];
  readonly districts: readonly DistrictId[];
  readonly mesh: CellMesh;
}

/** What the game loads: one cell as it stands in one state of the story. */
export interface LiveCell extends CellData { readonly mesh: CellMesh; readonly dress: CellDressing }

export interface StoryDoor extends BoxCol { readonly needs: readonly Condition[] }
/** A way the story shuts has a door near each end, wall to wall and floor to ceiling. */
function gates(l: Link): StoryDoor[] {
  return [l.path, [...l.path].reverse()].map((p): StoryDoor => {
    const dx = p[1][0] - p[0][0], dy = p[1][1] - p[0][1], dz = p[1][2] - p[0][2], run = Math.hypot(dx, dz), t = Math.min(0.4, 5 / run);
    return { needs: l.needs, x: p[0][0] + dx * t, y: p[0][1] + dy * t + 2.5, z: p[0][2] + dz * t, hx: 0.3, hy: 4, hz: l.width / 2 + 2.6, rot: turn('y', -Math.atan2(dz, dx)) };
  });
}

/** Only the city's floor map, for who walks on it: a whole City also plays through every hook climb, seconds on a phone. */
export const groundOfCity = (plan: CityPlan, hand: Hand = HAND): Columns => new Columns(plan, hand, climbs(plan));

/** columns a side of a cell */
const N = M.cellSize / COL;

export class City {
  readonly kit: KitMaker;
  private readonly lifts: readonly (readonly [Vec3, Vec3])[];
  readonly drafts: readonly Draft[];
  readonly stops: readonly BoxCol[];
  /** Doors and hatch lids, solid until the story meets their needs. */
  readonly doors: readonly StoryDoor[];

  constructor(readonly plan: CityPlan, readonly hand: Hand = HAND) {
    this.kit = new KitMaker(plan, hand);
    this.stops = platforms(plan);
    this.doors = [...plan.links.filter((l) => isPaved(l) && l.needs.length).flatMap(gates), ...this.kit.climbs.hatches.filter((h) => h.needs.length).map((h) => ({
      needs: h.needs, x: h.at[0], y: h.at[1] - 0.16, z: h.at[2], hx: h.r + 1.2, hy: 0.15, hz: h.r + 1.2,
    }))];
    this.lifts = plan.rides.filter((r) => !isRail(r)).flatMap((r) => r.path.slice(1).map((b, i) => [r.path[i], b] as const));
    this.drafts = plan.links.filter((l) => l.kind === 'updraft').map((l) => {
      const p = l.path[l.path.length - 2], q = l.path[l.path.length - 3] ?? p;
      return { id: l.id, x: (p[0] + q[0]) / 2, z: (p[2] + q[2]) / 2, r: M.updraftRadius + 0.6, y0: l.a.at[1] - 1, y1: Math.max(p[1] + 5, glideOff(l) + 1.5), lift: M.updraftLift, needs: l.needs };
    });
  }

  static ids(): CellId[] {
    const out: CellId[] = [];
    for (let i = 0; i < CELLS; i++) for (let j = 0; j < CELLS; j++) for (let k = 0; k < CELLS; k++) out.push(`${i},${j},${k}`);
    return out;
  }

  /** One cell for core/stream.ts: only the anchors, updrafts and nets this state of the story has. */
  live(id: CellId, state: CityState): LiveCell {
    const c = this.cell(id), open = (o: { readonly needs: readonly Condition[] }): boolean => o.needs.every((n) => state[n]);
    const nets = state.netsCut ? [] : this.nets(id), doors = this.doors.filter((d) => cellOf(d.x, d.y, d.z) === id && !open(d)), mesh = new MeshMaker();
    for (const b of nets) mesh.box(b, 'net');
    for (const b of doors) mesh.box(b, 'door');
    return {
      boxes: [...c.boxes, ...nets, ...doors.map(({ x, y, z, hx, hy, hz, rot }) => ({ x, y, z, hx, hy, hz, rot }))], tris: c.tris, updrafts: c.updrafts.filter(open),
      anchors: c.anchors.filter((a) => open(a) && !(a.net && state.netsCut)).map((a) => ({ id: a.id, x: a.x, y: a.y, z: a.z, land: { x: a.land[0], y: a.land[1], z: a.land[2] } })),
      mesh: join(c.mesh, mesh.done()), dress: this.dress(id, c),
    };
  }
  /** What the look kit dresses this cell with: see dress.ts. */
  dress(id: CellId, c: CityCell = this.cell(id)): CellDressing {
    const [ci, cj, ck] = id.split(',').map(Number), near: Kit = { pieces: [], anchors: [] };
    for (let a = Math.max(0, ci - 1); a <= Math.min(CELLS - 1, ci + 1); a++) for (let b = Math.max(0, cj - 1); b <= Math.min(CELLS - 1, cj + 1); b++) for (let d = Math.max(0, ck - 1); d <= Math.min(CELLS - 1, ck + 1); d++) {
      const k = this.kit.of(`${a},${b},${d}`, a * N, d * N, b * M.cellSize, (b + 1) * M.cellSize, N);
      near.pieces.push(...k.pieces); near.anchors.push(...k.anchors);
    }
    return {
      solids: c.boxes.filter((b) => !b.rot).map((b) => [b.x - b.hx, b.y - b.hy, b.z - b.hz, b.x + b.hx, b.y + b.hy, b.z + b.hz] as const),
      openings: openings(this.plan, id), walls: walls(this.plan, this.kit.columns, near, id), props: props(this.plan, id), floors: floors(c.patches),
    };
  }
  /** Does the net hang over the column with this middle? (Not where the lift goes by.) */
  netAt(n: Net, x: number, z: number): boolean { return inPoly(n.poly, x, z) && !this.lifts.some((l) => segDist([x, n.y, z], l[0], l[1]) < 3); }
  /** The Throat's nets, a strip of box for each row of columns. */
  private nets(id: CellId): BoxCol[] {
    const out: BoxCol[] = [];
    for (const n of this.plan.nets) {
      const xs = n.poly.map((p) => p[0]), zs = n.poly.map((p) => p[1]);
      for (let z = Math.floor(Math.min(...zs) / COL) * COL; z < Math.max(...zs); z += COL) {
        let from = NaN;
        for (let x = Math.floor(Math.min(...xs) / COL) * COL; x <= Math.max(...xs) + COL; x += COL) {
          const on = this.netAt(n, x + COL / 2, z + COL / 2);
          if (on && Number.isNaN(from)) from = x;
          if (!on && !Number.isNaN(from)) { out.push(...cut([from, n.y - 0.3, z], [x, n.y, z + COL], id)); from = NaN; }
        }
      }
    }
    return out;
  }

  /** The walls, paving and bridges of one cell and nothing smaller: what stands across a canyon, out of reach. */
  far(id: CellId): CellMesh { return this.build(id, true).mesh; }
  cell(id: CellId): CityCell { return this.build(id, false); }

  private build(id: CellId, far: boolean): CityCell {
    const [ci, cj, ck] = id.split(',').map(Number), cols = this.kit.columns;
    const i0 = ci * N, j0 = ck * N, y0 = cj * M.cellSize, y1 = y0 + M.cellSize;
    // a storey belongs to the cell its foot is in
    const k0 = Math.ceil(y0 / STOREY - 1e-6), k1 = Math.min(LAYERS, Math.ceil(y1 / STOREY - 1e-6));
    const kit = this.kit.of(id, i0, j0, y0, y1, N);
    const boxes: BoxCol[] = [], floor = new TriMaker(), mesh = new MeshMaker(far);

    // ---- walls, roofs and undersides: solid storeys that touch the air
    const K = k1 - k0, solid = (i: number, j: number, k: number): boolean => k < 0 || (k < LAYERS && !cols.openAt(i, j, k));
    const at = (i: number, j: number, k: number): number => ((i - i0) * N + (j - j0)) * K + (k - k0);
    const shell = new Uint8Array(N * N * K); // 1 solid, 2 solid and it shows
    for (let i = i0; i < i0 + N; i++) for (let j = j0; j < j0 + N; j++) {
      const here = cols.at(i, j), side = [cols.at(i + 1, j), cols.at(i - 1, j), cols.at(i, j + 1), cols.at(i, j - 1)];
      if (!inCube(mid(i), mid(j))) {
        // past the outer face: air to look through, and a wall nobody sees wherever the city opens onto it
        const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => inCube(mid(i + a), mid(j + b)));
        if (near.length) for (let k = k0; k < k1; k++) if (near.some(([a, b]) => cols.openAt(i + a, j + b, k))) shell[at(i, j, k)] = 2;
        continue;
      }
      for (let k = k0; k < k1; k++) {
        if (here.open[k]) continue;
        const shows = side.some((c) => c.open[k]) || (k + 1 < LAYERS && here.open[k + 1]) || (k > 0 && here.open[k - 1]);
        shell[at(i, j, k)] = shows ? 2 : 1;
      }
    }
    const has = (i: number, j: number, k: number): boolean => shell[at(i, j, k)] > 0;
    const done = new Uint8Array(N * N * K);
    for (let i = i0; i < i0 + N; i++) for (let j = j0; j < j0 + N; j++) for (let k = k0; k < k1; k++) {
      if (shell[at(i, j, k)] !== 2 || done[at(i, j, k)]) continue;
      let a = i + 1, b = j + 1, c = k + 1;
      const grows = (ia: number, ib: number, ja: number, jb: number, ka: number, kb: number): boolean => {
        let fresh = false;
        for (let x = ia; x < ib; x++) for (let z = ja; z < jb; z++) for (let y = ka; y < kb; y++) {
          if (!has(x, z, y)) return false;
          if (shell[at(x, z, y)] === 2 && !done[at(x, z, y)]) fresh = true;
        }
        return fresh;
      };
      while (c < k1 && grows(i, a, j, b, c, c + 1)) c++;
      while (a < i0 + N && grows(a, a + 1, j, b, k, c)) a++;
      while (b < j0 + N && grows(i, a, b, b + 1, k, c)) b++;
      for (let x = i; x < a; x++) for (let z = j; z < b; z++) for (let y = k; y < c; y++) done[at(x, z, y)] = 1;
      boxes.push({ x: (corner(i) + corner(a)) / 2, y: ((k + c) * STOREY) / 2, z: (corner(j) + corner(b)) / 2, hx: ((a - i) * COL) / 2, hy: ((c - k) * STOREY) / 2, hz: ((b - j) * COL) / 2 });
    }
    mesh.shell(i0, j0, k0, N, K, solid, (i, j, k) => ledgeKind(cols.at(i, j), k));

    // ---- paving: sloped tiles, their sides where the next tile is lower, and the undersides of decks
    const patches = new Map<string, { id: string; kind: Patch['kind']; tiles: Vec3[] }>();
    const note = (id: string, kind: Patch['kind'], p: Vec3): void => {
      let q = patches.get(id);
      if (!q) patches.set(id, (q = { id, kind, tiles: [] }));
      q.tiles.push(p);
    };
    const districts = new Set<DistrictId>();
    for (let i = i0; i < i0 + N; i++) for (let j = j0; j < j0 + N; j++) {
      const here = cols.at(i, j);
      for (const f of here.floors) {
        if (f.y < y0 || f.y >= y1) continue;
        note(f.id || f.kind, f.kind, [mid(i), f.y, mid(j)]);
        if (f.kind === 'ledge' || f.kind === 'slot') { if (Math.abs(f.y / STOREY - Math.round(f.y / STOREY)) > 1e-3) this.tile(floor, mesh, i, j, here, f); continue; }
        if (f.id.includes('/')) districts.add(f.id.split('/')[0] as DistrictId);
        this.tile(floor, mesh, i, j, here, f);
        this.door(mesh, i, j, f);
      }
    }
    // ---- the kit
    for (const p of kit.pieces) {
      boxes.push({ x: p.x, y: p.y - p.thick / 2, z: p.z, hx: p.length / 2, hy: p.thick / 2, hz: p.width / 2, rot: turn('y', -Math.atan2(p.az, p.ax)) });
      mesh.piece(p);
      if (p.kind !== 'pipe') note(p.id, 'piece', [p.x, p.y, p.z]);
    }
    for (const a of kit.anchors) mesh.anchor(a);
    const inside = (p: { x: number; y: number; z: number }): boolean => cellOf(p.x, p.y, p.z) === id;
    for (const b of this.stops) if (inside(b)) { boxes.push(b); mesh.box(b, 'link'); }
    for (const h of this.hand.solid) boxes.push(...cut(h.from, h.to, id));
    for (const c of this.plan.viewCuts) if (c.target !== this.plan.spireTip) for (const b of bars(c.a, c.b, c.target, c.half)) if (inside(b)) { boxes.push(b); mesh.box(b, 'deck'); }
    for (const d of this.plan.districts) for (const body of d.landmark.body) if (isBox(body.poly)) {
      const xs = body.poly.map((p) => p[0]), zs = body.poly.map((p) => p[1]);
      for (const b of cut([Math.min(...xs), body.y0, Math.min(...zs)], [Math.max(...xs), body.y1, Math.max(...zs)], id)) { boxes.push(b); mesh.box(b, 'landmark'); }
    }
    return {
      id, boxes, tris: floor.done(), patches: [...patches.values()], anchors: kit.anchors, pieces: kit.pieces,
      updrafts: this.drafts.filter((u) => touches(u, ci, cj, ck)), districts: [...districts], mesh: mesh.done(),
    };
  }

  private tile(out: TriMaker, mesh: MeshMaker, i: number, j: number, here: Column, f: Floor): void {
    const cols = this.kit.columns, x0 = corner(i), x1 = corner(i + 1), z0 = corner(j), z1 = corner(j + 1);
    const [a, b, c, d] = f.corners, pts: [number, number, number][] = [[x0, a, z0], [x1, b, z0], [x1, c, z1], [x0, d, z1]];
    const quad = (q: [number, number, number][], tone: 'floor' | 'place' | 'deck' | 'link'): void => { out.quad(q); mesh.quad(q, tone); };
    quad([pts[0], pts[3], pts[2], pts[1]], f.kind === 'place' ? 'place' : f.kind === 'street' ? 'floor' : f.kind === 'link' || f.kind === 'stop' ? 'link' : 'floor');
    const low = f.ground ? Math.floor(Math.min(...f.corners) / STOREY) * STOREY - 0.01 : -Infinity;
    if (!f.ground) quad([0, 1, 2, 3].map((n): [number, number, number] => [pts[n][0], pts[n][1] - DECK, pts[n][2]]), 'deck');
    for (const [di, dj, p, q, cp, cq] of [[0, -1, 0, 1, 3, 2], [1, 0, 1, 2, 0, 3], [0, 1, 2, 3, 1, 0], [-1, 0, 3, 0, 2, 1]] as const) {
      const next = cols.at(i + di, j + dj), y = (pts[p][1] + pts[q][1]) / 2;
      const twin = next.floors.find((g) => Math.abs((g.corners[cp] + g.corners[cq]) / 2 - y) < 0.35);
      if (twin && Math.abs(twin.corners[cp] - pts[p][1]) < 0.02 && Math.abs(twin.corners[cq] - pts[q][1]) < 0.02) continue;
      const foot = (h: number): number => (f.ground ? Math.min(low, h - 0.02) : h - DECK);
      quad([pts[p], pts[q], [pts[q][0], foot(pts[q][1]), pts[q][2]], [pts[p][0], foot(pts[p][1]), pts[p][2]]], 'deck');
      // a rail where the drop is a long one (to see only: the hero walks off any edge)
      const under = cols.floorUnder(i + di, j + dj, y + 0.6);
      if (next.open[Math.min(LAYERS - 1, Math.floor((y + 1) / STOREY))] && (!under || y - under.y > 3)) mesh.rail(pts[p], pts[q]);
    }
  }
  /** Doors and shop fronts where paving meets a wall. */
  private door(mesh: MeshMaker, i: number, j: number, f: Floor): void {
    const cols = this.kit.columns, k = Math.floor((f.y + 1.2) / STOREY);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (cols.openAt(i + di, j + dj, k) || cols.openAt(i + di, j + dj, Math.floor((f.y + 2.2) / STOREY))) continue;
      const h = hash2(i * 2 + di, j * 2 + dj, Math.round(f.y));
      if (h < 0.5) mesh.front(mid(i) + di * (COL / 2 - 0.04), f.y, mid(j) + dj * (COL / 2 - 0.04), di, dj, h < 0.16 ? 'door' : 'shop');
    }
  }
}

const ledgeKind = (c: Column, k: number): 'ledge' | 'slot' | null => {
  for (const f of c.floors) if (Math.abs(f.y - k * STOREY) < 0.01 && (f.kind === 'ledge' || f.kind === 'slot')) return f.kind;
  return null;
};

class TriMaker {
  private readonly verts: number[] = [];
  private readonly idx: number[] = [];
  /** four corners, counter-clockwise from outside */
  quad(q: readonly (readonly [number, number, number])[]): void {
    const n = this.verts.length / 3;
    for (const p of q) this.verts.push(...p);
    this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  done(): TriCol { return { verts: new Float32Array(this.verts), idx: new Uint32Array(this.idx) }; }
}

const touches = (u: Updraft, i: number, j: number, k: number): boolean => {
  const S = M.cellSize, o = (-CELLS * S) / 2;
  return u.y1 >= j * S && u.y0 < (j + 1) * S && u.x + u.r >= o + i * S && u.x - u.r < o + (i + 1) * S && u.z + u.r >= o + k * S && u.z - u.r < o + (k + 1) * S;
};
function join(a: CellMesh, b: CellMesh): CellMesh {
  if (!b.idx.length) return a;
  const n = a.pos.length / 3, put = <T extends Float32Array | Int8Array | Uint8Array>(out: T, x: T, y: T): T => { out.set(x); out.set(y, x.length); return out; };
  const idx = new Uint32Array(a.idx.length + b.idx.length);
  idx.set(a.idx); b.idx.forEach((v, m) => { idx[a.idx.length + m] = v + n; });
  return {
    pos: put(new Float32Array(a.pos.length + b.pos.length), a.pos, b.pos), normal: put(new Int8Array(a.normal.length + b.normal.length), a.normal, b.normal),
    tint: put(new Uint8Array(a.tint.length + b.tint.length), a.tint, b.tint), idx,
  };
}

/** The part of a box in one cell. */
function cut(from: Vec3, to: Vec3, id: CellId): BoxCol[] {
  const [i, j, k] = id.split(',').map(Number), S = M.cellSize, o = (-CELLS * S) / 2;
  const lo = [Math.max(from[0], o + i * S), Math.max(from[1], j * S), Math.max(from[2], o + k * S)];
  const hi = [Math.min(to[0], o + (i + 1) * S), Math.min(to[1], (j + 1) * S), Math.min(to[2], o + (k + 1) * S)];
  if (lo.some((v, n) => hi[n] - v < 0.01)) return [];
  return [{ x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, z: (lo[2] + hi[2]) / 2, hx: (hi[0] - lo[0]) / 2, hy: (hi[1] - lo[1]) / 2, hz: (hi[2] - lo[2]) / 2 }];
}
const isBox = (p: readonly (readonly [number, number])[]): boolean => p.length === 4 && new Set(p.map((v) => v[0])).size === 2 && new Set(p.map((v) => v[1])).size === 2;

/** A grille across a hole you may look through and not pass. */
function bars(a: Vec3, b: Vec3, target: Vec3, half: number): BoxCol[] {
  const m: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const dx = target[0] - m[0], dz = target[2] - m[2], l = Math.hypot(dx, dz), t = 9;
  const c: Vec3 = [m[0] + (dx / l) * t, m[1] + ((target[1] - m[1]) / l) * t, m[2] + (dz / l) * t], out: BoxCol[] = [];
  const w = Math.hypot(b[0] - a[0], b[2] - a[2]) / 2 + half + 2.5, rot = turn('y', -Math.atan2(dx / l, -dz / l));
  for (let s = -w; s <= w; s += 0.6) out.push({ x: c[0] + (-dz / l) * s, y: c[1], z: c[2] + (dx / l) * s, hx: 0.05, hy: half + 4, hz: 0.05, rot });
  return out;
}

export { SIDE };
export type { Kit };

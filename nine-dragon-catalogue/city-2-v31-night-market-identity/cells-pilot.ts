// A ground cut into its 64 m cells: what is solid in each (core/place.ts) and what is drawn of it, as one joined mesh. No
// renderer here: the arrays are plain, so a worker or a build step can make them and the tests can count them.
//
// Cost: one draw a cell a pass. Joining 1,000 boxes takes about 0.7 ms, and 1 to 3 the first time (measured on a fast Mac while others worked).
import { cutPlace, type CellData, type PlaceGeo, type Solid, type Tone } from '../core/place';
import { cellOf, type CellId } from '../core/space';
import { squeeze } from '../draw/in-cube';
import type { BoxCol, TriCol } from '../core/physics';
import { M } from '../metrics';
import type { Built, Land } from './ground';
import { landTris, type Tri } from './land';

/** a joined mesh: positions (m, from the cell's own middle, so that they stay exact far from 0), and four bytes a corner: the normal, and the tone */
export interface Mesh {
  pos: Float32Array; nrm: Int8Array; idx: Uint32Array; at: [number, number, number];
  /** only where boxes are painted (core/place.ts, Paint): three bytes a corner (and the kind's byte in `nrm` has its highest bit set, 128 and more, on the corners at the far end of their face, `farEnd`). Its colour's number; which window along the wall, 0 at its left edge and a whole number at its right; and a number of its own, 0 to 255 */ paint?: Uint8Array;
}
export interface PageCell extends CellData { mesh: Mesh }

const TONES: readonly Tone[] = ['floor', 'wall', 'pass', 'fail'];
/** the tone of the land itself */
export const LAND = 4;

/** triangles cut at the level planes between cells, so that a cliff belongs to every cell it passes */
function cutLevels(t: Tri): Tri[] {
  const s = M.cellSize, lo = Math.min(t[0][1], t[1][1], t[2][1]), hi = Math.max(t[0][1], t[1][1], t[2][1]);
  let left: number[][][] = [t]; const out: number[][][] = [];
  for (let y = (Math.floor(lo / s + 1e-6) + 1) * s; y < hi - 1e-4; y += s) {
    const above: number[][][] = [];
    for (const poly of left) {
      const a: number[][] = [], b: number[][] = [];
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i], q = poly[(i + 1) % poly.length];
        if (p[1] <= y) b.push(p); if (p[1] >= y) a.push(p);
        if ((p[1] - y) * (q[1] - y) < 0) { const k = (y - p[1]) / (q[1] - p[1]), m = [p[0] + (q[0] - p[0]) * k, y, p[2] + (q[2] - p[2]) * k]; a.push(m); b.push(m); }
      }
      if (b.length > 2) out.push(b); if (a.length > 2) above.push(a);
    }
    left = above;
  }
  out.push(...left);
  return out.flatMap((p) => p.slice(2).map((_, i): Tri => [p[0], p[i + 1], p[i + 2]]));
}

/** the land's triangles, by cell */
export function landByCell(l: Land): Map<CellId, { verts: number[]; idx: number[] }> {
  const cells = new Map<CellId, { verts: number[]; idx: number[]; seen: Map<string, number> }>();
  const put = (t: Tri): void => {
    const id = cellOf((t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3, (t[0][2] + t[1][2] + t[2][2]) / 3);
    let c = cells.get(id); if (!c) cells.set(id, (c = { verts: [], idx: [], seen: new Map() }));
    for (const p of t) { const key = `${p[0]},${p[1].toFixed(3)},${p[2]}`; let n = c.seen.get(key); if (n === undefined) { c.seen.set(key, (n = c.verts.length / 3)); c.verts.push(p[0], p[1], p[2]); } c.idx.push(n); }
  };
  const cut = (t: Tri): void => { for (const u of cutLevels(t)) put(u); }; if (l.mesh) l.mesh(cut); else landTris(l, cut);
  return new Map([...cells].map(([id, c]) => [id, { verts: c.verts, idx: c.idx }]));
}

/** the six faces of a box: which way, and its four corners in order seen from outside */
const FACES = ([[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]] as const).map(([axis, sign]) => {
  const u = (axis + 1) % 3, v = (axis + 2) % 3, corner = (a: number, b: number): number[] => { const p = [0, 0, 0]; p[axis] = sign; p[u] = a; p[v] = b; return p; };
  return { n: corner(0, 0), c: sign > 0 ? [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)] : [corner(-1, -1), corner(-1, 1), corner(1, 1), corner(1, -1)] };
});

/** the same corners in one row: the six faces, four corners each, three numbers a corner */
const CORNERS = Float64Array.from(FACES.flatMap((f) => f.c.flat()));

/** Does this corner lie at the high end of its face? Up on an upright one, along z on a level one: the way across the other one, which `paint` tells (0 to so many windows). With both a shader
 *  knows how far a dot is from each edge of its face. In the highest bit of the kind's byte: it has to be split off a corner at a time, before anything is blended across the face (pages/city/look.ts) */
const farEnd = (axis: number, y: number, z: number): number => ((axis === 1 ? z : y) > 0 ? 128 : 0);
/** a hull's corner on this side of its middle (each -1 or 1) */
const corner = (hull: readonly number[], [x, y, z]: readonly number[]): readonly number[] => { const i = ((x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 4 : 0)) * 3; return [hull[i], hull[i + 1], hull[i + 2]]; };

/** A corner of a board with words on it, or of a shop's front, as the two bytes that else are its window's and its own number: four times a number of its own (0 to 63), and four times its shape,
 *  each with 1 to 3 on top for where the corner lies from left to right and from low to high, as one sees it who stands before it. Its shape: how many sixths longer than wide, and 32 more
 *  if it is upright; 0 for its thin sides, where nothing is written */
export function onBoard(n: readonly number[], p: readonly number[], hx: number, hy: number, hz: number, own: number): [number, number] {
  const wide = (n[0] ? hz : hx) * 2, high = hy * 2, right = n[0] ? -p[2] * n[0] : p[0] * (n[2] || 1), shape = n[1] || Math.min(wide, high) < 0.3 ? 0 : Math.min(31, Math.round(Math.max(wide / high, high / wide) * 6)) + (high > wide ? 32 : 0);
  return [(own % 64) * 4 + (right > 0 ? 3 : 1), shape * 4 + (p[1] > 0 ? 3 : 1)];
}

/** Which window a corner of a wall stands at: 0 at its left end, `many` at its right. A piece of a block that rooms are cut out of (`was`) counts along the whole of it, or every window on that house would change with the shop below */
function windowAt(b: BoxCol, side: 0 | 2, high: boolean, many: number, w = b.was): number {
  if (!w) return high ? many : 0; const { x, y, z, w: q } = b.rot ?? { x: 0, y: 0, z: 0, w: 1 }, dx = b.x - w.x, dy = b.y - w.y, dz = b.z - w.z;
  const from = side ? dx * 2 * (x * z + q * y) + dy * 2 * (y * z - q * x) + dz * (1 - 2 * (x * x + y * y)) : dx * (1 - 2 * (y * y + z * z)) + dy * 2 * (x * y + q * z) + dz * 2 * (x * z - q * y), half = side ? w.hz : w.hx;
  return Math.min(many, Math.max(0, Math.round(((from + (high ? 1 : -1) * (side ? b.hz : b.hx) + half) / (2 * half)) * many)));
}

/** Whole authored front identity from its exact worker archive; never a collider field. */
type FrontIdentity = Readonly<Pick<BoxCol, 'x' | 'y' | 'z' | 'hx' | 'hy' | 'hz'> & { own: number }>;
/** boxes and land as one mesh about `at`; `fronts` changes only painted side attributes */
export function joinMesh(boxes: readonly (BoxCol & Partial<Pick<Solid, 'tone' | 'paint'>>)[], land: TriCol | undefined, at: [number, number, number], fronts?: ReadonlyMap<BoxCol, FrontIdentity>): Mesh {
  const lv = land ? land.idx.length : 0, n = boxes.length * 24 + lv, pos = new Float32Array(n * 3), nrm = new Int8Array(n * 4), idx = new Uint32Array(boxes.length * 36 + lv);
  const paint = boxes.some((b) => b.paint) ? new Uint8Array(n * 3) : undefined;
  let v = 0, t = 0;
  for (const b of boxes) {
    const kind = b.paint?.as ?? Math.max(0, TONES.indexOf(b.tone ?? 'wall')), mid = b.was ?? b, own = (Math.abs(Math.round(mid.x * 7.3 + mid.y * 13.7 + mid.z * 5.9)) * 37) % 256, { x: qx, y: qy, z: qz, w: qw } = b.rot ?? { x: 0, y: 0, z: 0, w: 1 };
    // (most stand upright and square: the same corners, without turning each one)
    if (!b.rot && !b.hull) {
      const cx = b.x - at[0], cy = b.y - at[1], cz = b.z - at[2], front = fronts?.get(b);
      for (const { n: m, c } of FACES) {
        const side = m[0] ? 2 : 0, frame = m[1] ? undefined : front, span = frame ?? mid, many = paint && b.paint ? (b.paint.pitch ? Math.min(255, Math.max(1, Math.round((2 * (side ? span.hz : span.hx)) / b.paint.pitch))) : 1) : 0;
        for (let i = 0; i < 4; i++) {
          const p = c[i], o = (v + i) * 3, q = (v + i) * 4; pos[o] = cx + p[0] * b.hx; pos[o + 1] = cy + p[1] * b.hy; pos[o + 2] = cz + p[2] * b.hz;
          nrm[q] = m[0] * 127; nrm[q + 1] = m[1] * 127; nrm[q + 2] = m[2] * 127; nrm[q + 3] = paint && b.paint ? kind + farEnd(m[1] ? 1 : 0, p[1], p[2]) : kind;
          if (paint && b.paint) { paint[o] = b.paint.tint; paint[o + 1] = frame || b.was ? windowAt(b, side, p[side] > 0, many, frame ?? b.was) : p[side] > 0 ? many : 0; paint[o + 2] = frame?.own ?? own; if (b.paint.board) [paint[o + 1], paint[o + 2]] = onBoard(m, p, b.hx, b.hy, b.hz, own); }
        }
        idx[t++] = v; idx[t++] = v + 1; idx[t++] = v + 2; idx[t++] = v; idx[t++] = v + 2; idx[t++] = v + 3; v += 4;
      }
      continue;
    }
    // the box's own axes, turned. (Nearly every box of the city comes this way, up to 5,000 in a cell: so no lists are made for them, but for a hull)
    const a0 = 1 - 2 * (qy * qy + qz * qz), a1 = 2 * (qx * qy + qw * qz), a2 = 2 * (qx * qz - qw * qy), a3 = 2 * (qx * qy - qw * qz), a4 = 1 - 2 * (qx * qx + qz * qz), a5 = 2 * (qy * qz + qw * qx), a6 = 2 * (qx * qz + qw * qy), a7 = 2 * (qy * qz - qw * qx), a8 = 1 - 2 * (qx * qx + qy * qy);
    const { x: bx, y: by, z: bz, hx, hy, hz, hull } = b, [mx, my, mz] = at, dye = paint && b.paint;
    for (let f = 0; f < 6; f++) {
      const axis = f >> 1, sign = f & 1 ? -1 : 1, first = f * 12; let n0 = axis === 0 ? sign : 0, n1 = axis === 1 ? sign : 0, n2 = axis === 2 ? sign : 0;
      if (hull) { // (its sides may lean: from three of their corners)
        const [p, q, r] = FACES[f].c.map((c) => corner(hull, c)), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(c[0], c[1], c[2]);
        if (l > 1e-9) { n0 = c[0] / l; n1 = c[1] / l; n2 = c[2] / l; }
      }
      const nx = Math.round((n0 * a0 + n1 * a3 + n2 * a6) * 127), ny = Math.round((n0 * a1 + n1 * a4 + n2 * a7) * 127), nz = Math.round((n0 * a2 + n1 * a5 + n2 * a8) * 127);
      const side = axis === 0 ? 2 : 0, many = !dye ? 0 : dye.pitch ? Math.min(255, Math.max(1, Math.round((2 * (side ? mid.hz : mid.hx)) / dye.pitch))) : 1;
      for (let i = 0; i < 4; i++) {
        const k = first + i * 3, p0 = CORNERS[k], p1 = CORNERS[k + 1], p2 = CORNERS[k + 2], o = (v + i) * 3, q = (v + i) * 4; let x = p0 * hx, y = p1 * hy, z = p2 * hz;
        if (hull) { const h = ((p0 > 0 ? 1 : 0) + (p1 > 0 ? 2 : 0) + (p2 > 0 ? 4 : 0)) * 3; x = hull[h]; y = hull[h + 1]; z = hull[h + 2]; }
        pos[o] = bx + x * a0 + y * a3 + z * a6 - mx; pos[o + 1] = by + x * a1 + y * a4 + z * a7 - my; pos[o + 2] = bz + x * a2 + y * a5 + z * a8 - mz;
        nrm[q] = nx; nrm[q + 1] = ny; nrm[q + 2] = nz; nrm[q + 3] = dye ? kind + farEnd(axis, p1, p2) : kind;
        if (dye) { paint[o] = dye.tint; paint[o + 1] = b.was ? windowAt(b, side, (side ? p2 : p0) > 0, many) : (side ? p2 : p0) > 0 ? many : 0; paint[o + 2] = own; if (dye.board) [paint[o + 1], paint[o + 2]] = onBoard(FACES[f].n, FACES[f].c[i], hx, hy, hz, own); }
      }
      idx[t++] = v; idx[t++] = v + 1; idx[t++] = v + 2; idx[t++] = v; idx[t++] = v + 2; idx[t++] = v + 3; v += 4;
    }
  }
  if (land) { const { verts, idx: of } = land; for (let i = 0; i < of.length; i += 3) {
    const a = of[i] * 3, b = of[i + 1] * 3, c = of[i + 2] * 3, ax = verts[a], ay = verts[a + 1], az = verts[a + 2], ex = verts[b] - ax, ey = verts[b + 1] - ay, ez = verts[b + 2] - az, gx = verts[c] - ax, gy = verts[c + 1] - ay, gz = verts[c + 2] - az;
    const nx = ey * gz - ez * gy, ny = ez * gx - ex * gz, nz = ex * gy - ey * gx, l = Math.hypot(nx, ny, nz) || 1;
    for (let k = 0; k < 3; k++) { const o = of[i + k] * 3, q = v * 4; pos[v * 3] = verts[o] - at[0]; pos[v * 3 + 1] = verts[o + 1] - at[1]; pos[v * 3 + 2] = verts[o + 2] - at[2]; nrm[q] = Math.round((nx / l) * 127); nrm[q + 1] = Math.round((ny / l) * 127); nrm[q + 2] = Math.round((nz / l) * 127); nrm[q + 3] = LAND; idx[t++] = v++; }
  } }
  return { pos, nrm, idx, at, ...(paint ? { paint } : {}) };
}

/** A deliberately bounded pilot based on worker archive 878defec row 6080 and original city
 * piece id 18786 (array index 18603), group 1963. Source ID + complete surveyed size and paint
 * must agree, then BOTH uncut-width cell fragments must agree. No fallback fuzzy gate, no
 * horizontal fractional byte quantisation, no modification to BoxCol.was.
 * Canonical seed is the exact archived worker value, not a float32 re-hash. */
function marketFronts(geo: PlaceGeo, data: ReadonlyMap<CellId, CellData>): ReadonlyMap<BoxCol, FrontIdentity> {
  const made = new Map<BoxCol, FrontIdentity>(), match = (b: BoxCol): boolean => {
    const s = b as Solid;
    return s.of === '1963' && s.piece === 18603 && !b.rot && !b.hull && !b.was && !b.room && !b.since && !s.near && !s.inside &&
      s.paint?.as === 68 && s.paint.tint === 224 && s.paint.pitch === 2.9 &&
      Math.abs(b.x + 162.6) < 1e-4 && Math.abs(b.z - 10.6) < 1e-4 &&
      Math.abs(b.hx - 10.4) < 1e-4 && Math.abs(b.hz - 6.3) < 1e-4;
  };
  const source = geo.solids.filter(b => match(b) && Math.abs(b.y - 215.15) < 1e-4 && Math.abs(b.hy - 34.15) < 1e-4);
  if (source.length !== 1) return made;
  const frame: FrontIdentity = Object.freeze({ x: -162.6, y: 215.15, z: 10.6, hx: 10.4, hy: 34.15, hz: 6.3, own: 123 });
  const candidates: BoxCol[] = [];
  for (const [id, y, hy] of [['1,2,4', 186.5, 5.5], ['1,3,4', 220.65, 28.65]] as const) {
    const exact = data.get(id)?.boxes.filter(b => match(b) && Math.abs(b.y - y) < 1e-4 && Math.abs(b.hy - hy) < 1e-4) ?? [];
    if (exact.length !== 1) return made; candidates.push(exact[0]!);
  }
  for (const box of candidates) made.set(box, frame);
  return made;
}

/** every cell of a ground, what is solid in it now and its mesh when it is asked for */
export class Cells {
  private readonly data: Map<CellId, CellData>;
  private readonly fronts?: ReadonlyMap<BoxCol, FrontIdentity>;
  private readonly by = new Map<string, Set<CellId>>();
  /** `land`: its triangles by cell, when somebody cut them beforehand (src/zone/city/land.ts) */
  constructor(built: Pick<Built, 'geo' | 'land'>, land: ReadonlyMap<CellId, TriCol> | null = null, identityPilot = new URLSearchParams(globalThis.location?.search ?? '').get('marketFacadeIdentity') === '1') {
    const geo: PlaceGeo = built.geo;
    this.data = cutPlace(geo);
    if (identityPilot) this.fronts = marketFronts(geo, this.data);
    for (const [id, tris] of land ?? (built.land ? landByCell(built.land) : [])) { const c = this.data.get(id); this.data.set(id, { ...(c ?? { boxes: [], anchors: [], updrafts: [] }), tris }); }
    for (const [id, c] of this.data) for (const b of c.boxes) for (const k of [b.of && `of ${b.of}`, b.room && `room ${b.room}`]) if (k) { const s = this.by.get(k); if (s) s.add(id); else this.by.set(k, new Set([id])); }
  }
  get ids(): CellId[] { return [...this.data.keys()]; }
  has(id: CellId): boolean { return this.data.has(id); }
  /** the cells a building, or a room's storey, has blocks in */
  holding(kind: 'of' | 'room', name: string): Iterable<CellId> { return this.by.get(`${kind} ${name}`) ?? []; }
  solid(id: CellId): CellData { return this.data.get(id)!; }
  /** the most that `make` can come to with those left out */
  most(id: CellId, absent: (b: BoxCol) => boolean): { vertices: number; indices: number } { const c = this.data.get(id)!, n = c.boxes.reduce((k, b) => k + (absent(b) ? 0 : 1), 0), land = c.tris?.idx.length ?? 0; return { vertices: n * 24 + land, indices: n * 36 + land }; }
  /** `absent`: blocks to leave out of the picture (Physics.absent) */
  make(id: CellId, absent?: (b: BoxCol) => boolean): PageCell {
    const c = this.data.get(id)!, [i, j, k] = id.split(',').map(Number), s = M.cellSize, half = (Math.ceil(M.cubeSize / s) * s) / 2;
    const mesh = joinMesh(absent ? c.boxes.filter((b) => !absent(b)) : c.boxes, c.tris, [(i + 0.5) * s - half, (j + 0.5) * s, (k + 0.5) * s - half], this.fronts);
    /* (only the outer ones reach a side, and their own is up to 6 m past it) */ if ([i, k].some((n) => n <= 0 || (n + 1) * s >= half * 2)) squeeze(mesh.pos, mesh.at); return { ...c, mesh };
  }
}

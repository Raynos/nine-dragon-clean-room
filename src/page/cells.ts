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
  /** only where boxes are painted (core/place.ts, Paint): three bytes a corner. Its colour's number; which window along the wall, 0 at its left edge and a whole number at its right; and a number of its own, 0 to 255 */ paint?: Uint8Array;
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

/** a hull's corner on this side of its middle (each -1 or 1) */
const corner = (hull: readonly number[], [x, y, z]: readonly number[]): readonly number[] => { const i = ((x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 4 : 0)) * 3; return [hull[i], hull[i + 1], hull[i + 2]]; };

/** A corner of a board with words on it, or of a shop's front, as the two bytes that else are its window's and its own number: four times a number of its own (0 to 63), and four times its shape,
 *  each with 1 to 3 on top for where the corner lies from left to right and from low to high, as one sees it who stands before it. Its shape: how many sixths longer than wide, and 32 more
 *  if it is upright; 0 for its thin sides, where nothing is written */
export function onBoard(n: readonly number[], p: readonly number[], hx: number, hy: number, hz: number, own: number): [number, number] {
  const wide = (n[0] ? hz : hx) * 2, high = hy * 2, right = n[0] ? -p[2] * n[0] : p[0] * (n[2] || 1), shape = n[1] || Math.min(wide, high) < 0.3 ? 0 : Math.min(31, Math.round(Math.max(wide / high, high / wide) * 6)) + (high > wide ? 32 : 0);
  return [(own % 64) * 4 + (right > 0 ? 3 : 1), shape * 4 + (p[1] > 0 ? 3 : 1)];
}

/** boxes and land as one mesh about `at` */
export function joinMesh(boxes: readonly (BoxCol & Partial<Pick<Solid, 'tone' | 'paint'>>)[], land: TriCol | undefined, at: [number, number, number]): Mesh {
  const lv = land ? land.idx.length : 0, n = boxes.length * 24 + lv, pos = new Float32Array(n * 3), nrm = new Int8Array(n * 4), idx = new Uint32Array(boxes.length * 36 + lv);
  const paint = boxes.some((b) => b.paint) ? new Uint8Array(n * 3) : undefined;
  let v = 0, t = 0;
  for (const b of boxes) {
    const kind = b.paint?.as ?? Math.max(0, TONES.indexOf(b.tone ?? 'wall')), own = (Math.abs(Math.round(b.x * 7.3 + b.y * 13.7 + b.z * 5.9)) * 37) % 256, { x: qx, y: qy, z: qz, w: qw } = b.rot ?? { x: 0, y: 0, z: 0, w: 1 };
    // (most stand upright and square: the same corners, without turning each one)
    if (!b.rot && !b.hull) {
      const cx = b.x - at[0], cy = b.y - at[1], cz = b.z - at[2];
      for (const { n: m, c } of FACES) {
        const side = m[0] ? 2 : 0, many = paint && b.paint ? (b.paint.pitch ? Math.min(255, Math.max(1, Math.round((2 * (side ? b.hz : b.hx)) / b.paint.pitch))) : 1) : 0;
        for (let i = 0; i < 4; i++) {
          const p = c[i], o = (v + i) * 3, q = (v + i) * 4; pos[o] = cx + p[0] * b.hx; pos[o + 1] = cy + p[1] * b.hy; pos[o + 2] = cz + p[2] * b.hz;
          nrm[q] = m[0] * 127; nrm[q + 1] = m[1] * 127; nrm[q + 2] = m[2] * 127; nrm[q + 3] = kind;
          if (paint && b.paint) { paint[o] = b.paint.tint; paint[o + 1] = p[side] > 0 ? many : 0; paint[o + 2] = own; if (b.paint.board) [paint[o + 1], paint[o + 2]] = onBoard(m, p, b.hx, b.hy, b.hz, own); }
        }
        idx[t++] = v; idx[t++] = v + 1; idx[t++] = v + 2; idx[t++] = v; idx[t++] = v + 2; idx[t++] = v + 3; v += 4;
      }
      continue;
    }
    // the box's own axes, turned
    const ax = [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qw * qz), 2 * (qx * qz - qw * qy), 2 * (qx * qy - qw * qz), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz + qw * qx), 2 * (qx * qz + qw * qy), 2 * (qy * qz - qw * qx), 1 - 2 * (qx * qx + qy * qy)];
    for (const f of FACES) {
      let fn = f.n;
      if (b.hull) { // (its sides may lean: from three of their corners)
        const [p, q, r] = f.c.map((c) => corner(b.hull!, c)), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(c[0], c[1], c[2]);
        if (l > 1e-9) fn = [c[0] / l, c[1] / l, c[2] / l];
      }
      const nx = fn[0] * ax[0] + fn[1] * ax[3] + fn[2] * ax[6], ny = fn[0] * ax[1] + fn[1] * ax[4] + fn[2] * ax[7], nz = fn[0] * ax[2] + fn[1] * ax[5] + fn[2] * ax[8];
      for (let i = 0; i < 4; i++) {
        const p = f.c[i], [x, y, z] = b.hull ? corner(b.hull, p) : [p[0] * b.hx, p[1] * b.hy, p[2] * b.hz], o = (v + i) * 3;
        pos[o] = b.x + x * ax[0] + y * ax[3] + z * ax[6] - at[0]; pos[o + 1] = b.y + x * ax[1] + y * ax[4] + z * ax[7] - at[1]; pos[o + 2] = b.z + x * ax[2] + y * ax[5] + z * ax[8] - at[2];
        nrm[(v + i) * 4] = Math.round(nx * 127); nrm[(v + i) * 4 + 1] = Math.round(ny * 127); nrm[(v + i) * 4 + 2] = Math.round(nz * 127); nrm[(v + i) * 4 + 3] = kind;
        if (paint && b.paint) { const o = (v + i) * 3, side = f.n[0] ? 2 : 0, many = b.paint.pitch ? Math.min(255, Math.max(1, Math.round((2 * (side ? b.hz : b.hx)) / b.paint.pitch))) : 1; paint[o] = b.paint.tint; paint[o + 1] = p[side] > 0 ? many : 0; paint[o + 2] = own; if (b.paint.board) [paint[o + 1], paint[o + 2]] = onBoard(f.n, p, b.hx, b.hy, b.hz, own); }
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

/** every cell of a ground, what is solid in it now and its mesh when it is asked for */
export class Cells {
  private readonly data: Map<CellId, CellData>;
  private readonly by = new Map<string, Set<CellId>>();
  /** `land`: its triangles by cell, when somebody cut them beforehand (src/zone/city/land.ts) */
  constructor(built: Pick<Built, 'geo' | 'land'>, land: ReadonlyMap<CellId, TriCol> | null = null) {
    const geo: PlaceGeo = built.geo;
    this.data = cutPlace(geo);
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
    const mesh = joinMesh(absent ? c.boxes.filter((b) => !absent(b)) : c.boxes, c.tris, [(i + 0.5) * s - half, (j + 0.5) * s, (k + 0.5) * s - half]);
    /* (only the outer ones reach a side, and their own is up to 6 m past it) */ if ([i, k].some((n) => n <= 0 || (n + 1) * s >= half * 2)) squeeze(mesh.pos, mesh.at); return { ...c, mesh };
  }
}

// A ground cut into its 64 m cells: what is solid in each (core/place.ts) and what is drawn of it, as one joined mesh. No
// renderer here: the arrays are plain, so a worker or a build step can make them and the tests can count them.
//
// Cost: one draw a cell a pass. Joining 1,000 boxes takes about 0.7 ms, and 1 to 3 the first time (measured on a fast Mac while others worked).
import { cutPlace, type CellData, type PlaceGeo, type Tone } from '../core/place';
import { cellOf, type CellId } from '../core/space';
import type { BoxCol, TriCol } from '../core/physics';
import { M } from '../metrics';
import type { Built, Land } from './ground';

/** a joined mesh: positions (m, from the cell's own middle, so that they stay exact far from 0), and four bytes a corner: the normal, and the tone */
export interface Mesh { pos: Float32Array; nrm: Int8Array; idx: Uint32Array; at: [number, number, number] }
export interface PageCell extends CellData { mesh: Mesh }

const TONES: readonly Tone[] = ['floor', 'wall', 'pass', 'fail'];
/** the tone of the land itself */
export const LAND = 4;
/** land is sampled this far apart (m); 64 is a whole number of them */
export const GRID = 2;

type Tri = [number[], number[], number[]];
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
  const nx = Math.round((l.x1 - l.x0) / GRID), nz = Math.round((l.z1 - l.z0) / GRID), at = (i: number, k: number): number[] => { const x = l.x0 + i * GRID, z = l.z0 + k * GRID; return [x, high[i * (nz + 1) + k], z]; };
  const high = new Float64Array((nx + 1) * (nz + 1)); for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) high[i * (nz + 1) + k] = l.height(l.x0 + i * GRID, l.z0 + k * GRID);
  const put = (t: Tri): void => {
    const id = cellOf((t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3, (t[0][2] + t[1][2] + t[2][2]) / 3);
    let c = cells.get(id); if (!c) cells.set(id, (c = { verts: [], idx: [], seen: new Map() }));
    for (const p of t) { const key = `${p[0]},${p[1].toFixed(3)},${p[2]}`; let n = c.seen.get(key); if (n === undefined) { c.seen.set(key, (n = c.verts.length / 3)); c.verts.push(p[0], p[1], p[2]); } c.idx.push(n); }
  };
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = at(i, k), b = at(i, k + 1), c = at(i + 1, k), d = at(i + 1, k + 1); for (const t of [[a, b, c], [c, b, d]] as Tri[]) for (const u of cutLevels(t)) put(u); }
  return new Map([...cells].map(([id, c]) => [id, { verts: c.verts, idx: c.idx }]));
}

/** the six faces of a box: which way, and its four corners in order seen from outside */
const FACES = ([[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]] as const).map(([axis, sign]) => {
  const u = (axis + 1) % 3, v = (axis + 2) % 3, corner = (a: number, b: number): number[] => { const p = [0, 0, 0]; p[axis] = sign; p[u] = a; p[v] = b; return p; };
  return { n: corner(0, 0), c: sign > 0 ? [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)] : [corner(-1, -1), corner(-1, 1), corner(1, 1), corner(1, -1)] };
});

/** boxes and land as one mesh about `at` */
export function joinMesh(boxes: readonly (BoxCol & { tone?: Tone })[], land: TriCol | undefined, at: [number, number, number]): Mesh {
  const lv = land ? land.idx.length : 0, n = boxes.length * 24 + lv, pos = new Float32Array(n * 3), nrm = new Int8Array(n * 4), idx = new Uint32Array(boxes.length * 36 + lv);
  let v = 0, t = 0;
  for (const b of boxes) {
    const kind = Math.max(0, TONES.indexOf(b.tone ?? 'wall')), { x: qx, y: qy, z: qz, w: qw } = b.rot ?? { x: 0, y: 0, z: 0, w: 1 };
    // the box's own axes, turned
    const ax = [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qw * qz), 2 * (qx * qz - qw * qy), 2 * (qx * qy - qw * qz), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz + qw * qx), 2 * (qx * qz + qw * qy), 2 * (qy * qz - qw * qx), 1 - 2 * (qx * qx + qy * qy)];
    for (const f of FACES) {
      const nx = f.n[0] * ax[0] + f.n[1] * ax[3] + f.n[2] * ax[6], ny = f.n[0] * ax[1] + f.n[1] * ax[4] + f.n[2] * ax[7], nz = f.n[0] * ax[2] + f.n[1] * ax[5] + f.n[2] * ax[8];
      for (let i = 0; i < 4; i++) {
        const p = f.c[i], x = p[0] * b.hx, y = p[1] * b.hy, z = p[2] * b.hz, o = (v + i) * 3;
        pos[o] = b.x + x * ax[0] + y * ax[3] + z * ax[6] - at[0]; pos[o + 1] = b.y + x * ax[1] + y * ax[4] + z * ax[7] - at[1]; pos[o + 2] = b.z + x * ax[2] + y * ax[5] + z * ax[8] - at[2];
        nrm[(v + i) * 4] = Math.round(nx * 127); nrm[(v + i) * 4 + 1] = Math.round(ny * 127); nrm[(v + i) * 4 + 2] = Math.round(nz * 127); nrm[(v + i) * 4 + 3] = kind;
      }
      idx[t++] = v; idx[t++] = v + 1; idx[t++] = v + 2; idx[t++] = v; idx[t++] = v + 2; idx[t++] = v + 3; v += 4;
    }
  }
  if (land) for (let i = 0; i < land.idx.length; i += 3) {
    const p = [0, 1, 2].map((j) => { const o = land.idx[i + j] * 3; return [land.verts[o], land.verts[o + 1], land.verts[o + 2]]; });
    const e = [0, 1, 2].map((a) => p[1][a] - p[0][a]), g = [0, 1, 2].map((a) => p[2][a] - p[0][a]), c = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], l = Math.hypot(c[0], c[1], c[2]) || 1;
    for (const q of p) { pos[v * 3] = q[0] - at[0]; pos[v * 3 + 1] = q[1] - at[1]; pos[v * 3 + 2] = q[2] - at[2]; for (let a = 0; a < 3; a++) nrm[v * 4 + a] = Math.round((c[a] / l) * 127); nrm[v * 4 + 3] = LAND; idx[t++] = v++; }
  }
  return { pos, nrm, idx, at };
}

/** every cell of a ground, what is solid in it now and its mesh when it is asked for */
export class Cells {
  private readonly data: Map<CellId, CellData>;
  private readonly by = new Map<string, Set<CellId>>();
  constructor(built: Pick<Built, 'geo' | 'land'>) {
    const geo: PlaceGeo = built.geo;
    this.data = cutPlace(geo);
    if (built.land) for (const [id, tris] of landByCell(built.land)) { const c = this.data.get(id); this.data.set(id, { ...(c ?? { boxes: [], anchors: [], updrafts: [] }), tris }); }
    for (const [id, c] of this.data) for (const b of c.boxes) for (const k of [b.of && `of ${b.of}`, b.room && `room ${b.room}`]) if (k) { const s = this.by.get(k); if (s) s.add(id); else this.by.set(k, new Set([id])); }
  }
  get ids(): CellId[] { return [...this.data.keys()]; }
  has(id: CellId): boolean { return this.data.has(id); }
  /** the cells a building, or a room's storey, has blocks in */
  holding(kind: 'of' | 'room', name: string): Iterable<CellId> { return this.by.get(`${kind} ${name}`) ?? []; }
  solid(id: CellId): CellData { return this.data.get(id)!; }
  /** `absent`: blocks to leave out of the picture (Physics.absent) */
  make(id: CellId, absent?: (b: BoxCol) => boolean): PageCell {
    const c = this.data.get(id)!, [i, j, k] = id.split(',').map(Number), s = M.cellSize, half = (Math.ceil(M.cubeSize / s) * s) / 2;
    return { ...c, mesh: joinMesh(absent ? c.boxes.filter((b) => !absent(b)) : c.boxes, c.tris, [(i + 0.5) * s - half, (j + 0.5) * s, (k + 0.5) * s - half]) };
  }
}

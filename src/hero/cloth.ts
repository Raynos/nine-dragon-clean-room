// Draws the simulated cloth. The particles go to the GPU as a small float
// texture; the mesh is far denser than the grid and is placed by the vertex
// shader, with thickness, pleats and fringe riding on the simulated sheet.
import * as THREE from 'three/webgpu';
import { attribute, floor, int, ivec2, mix, normalize, textureLoad, uniform, varying, vec3 } from 'three/tsl';
import { placed } from '../look/before';
import type { Patch } from './clothsim';

export interface SheetOpts {
  nu: number; nv: number;         // render quads across and down
  thick: number;                  // metres
  mat: number;
  /** Offset along the sheet normal at grid coordinates (pleats, rolls), metres. */
  off?: (cu: number, rv: number) => number;
  col: (cu: number, rv: number, out: number[]) => void;
  /** Tassels hanging from the last row: [count, length, width]. */
  fringe?: [number, number, number];
  uvScale?: number;
  /** Part of the panel cut away at this column, measured up from the hem. */
  cut?: (u: number) => number;
  embroidered?: boolean;
  /** Where a colour ends in a sharp line: that row and that column get two edges, a hair apart. */
  line?: { rv: number; cu: number };
}

/** Builds the render mesh of every patch of one person. */
/** how far an edge's normal leans out of the cloth, against its face's */
const OUT = 12;
export class ClothGeo {
  pos: number[] = []; aCloth: number[] = []; aSlope: number[] = []; uv: number[] = []; col: number[] = []; mat: number[] = []; idx: number[] = [];
  private panel?: number[];
  rows = 0; cols = 0;
  readonly row0: number[] = [];
  get tris() { return this.idx.length / 3; }

  /** Reserve texture rows for a patch; returns its index. */
  reserve(cols: number, rows: number): number {
    this.row0.push(this.rows);
    this.rows += rows; this.cols = Math.max(this.cols, cols + 1);
    return this.row0.length - 1;
  }

  sheet(p: Patch, slot: number, o: SheetOpts) {
    const { cols, rows, rest } = p.spec, row0 = this.row0[slot];
    const maxC = cols - 1 - 1e-3, maxR = rows - 1 - 1e-3;
    const R = (c: number, r: number, k: number) => rest[(r * cols + c) * 3 + k];
    const at = (cu: number, rv: number, out: number[]) => {
      const c0 = Math.min(cols - 2, Math.floor(cu)), r0 = Math.min(rows - 2, Math.floor(rv)), fx = cu - c0, fy = rv - r0;
      for (let k = 0; k < 3; k++) out[k] = (R(c0, r0, k) * (1 - fx) + R(c0 + 1, r0, k) * fx) * (1 - fy) + (R(c0, r0 + 1, k) * (1 - fx) + R(c0 + 1, r0 + 1, k) * fx) * fy;
    };
    const a = [0, 0, 0], b = [0, 0, 0], c4 = [1, 1, 1, 1];
    const off = o.off ?? (() => 0), us = o.uvScale ?? 1;
    const push = (cu: number, rv: number, side: number, ext = 0, du = 0) => {
      cu = Math.min(maxC, Math.max(0, cu)); rv = Math.min(maxR, Math.max(0, rv));
      const u = cu / (cols - 1), v = rv / (rows - 1);
      if (o.embroidered) (this.panel ??= []).push(u, v);
      if (o.cut) rv -= (rows - 1) * o.cut(u) * v * v * v;
      at(cu, rv, a);
      const e = 0.02;
      at(Math.min(maxC, cu + e), rv, b); const mu = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / e || 1;
      at(cu, Math.min(maxR, rv + e), b); const mv = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / e || 1;
      // (asked only inside the sheet: an offset may be a root or a power of its place, and off the edge that is not a number)
      const u0 = Math.max(0, cu - e), u1 = Math.min(maxC, cu + e), v0 = Math.max(0, rv - e), v1 = Math.min(maxR, rv + e);
      const su = (off(u1, rv) - off(u0, rv)) / ((u1 - u0) * mu || 1), sv = (off(cu, v1) - off(cu, v0)) / ((v1 - v0) * mv || 1);
      at(cu, rv, a);
      this.pos.push(a[0], a[1], a[2]);
      this.aCloth.push(cu, rv + row0, off(cu, rv) + side * o.thick * 0.5, ext);
      this.aSlope.push(su, sv, side);
      this.uv.push((cu * mu + du) * us, (rv * mv + ext) * us);
      c4[0] = c4[1] = c4[2] = c4[3] = 1; o.col(cu, rv, c4);
      this.col.push(c4[0], c4[1], c4[2], c4[3]); this.mat.push(o.mat);
      return this.pos.length / 3 - 1;
    };
    const w = o.nu + 1;
    const grid = (n: number, end: number, line?: number): number[] => {
      const all = Array.from({ length: n + 1 }, (_, i) => (i / n) * end); if (line === undefined) return all;
      const i = Math.min(n - 2, Math.max(1, Math.floor((line / end) * n))); all[i] = line - 1e-3; all[i + 1] = line + 1e-3; return all;
    };
    const down = grid(o.nv, rows - 1, o.line?.rv), across = grid(o.nu, cols - 1, o.line?.cu);
    for (const side of [1, -1]) {
      const base = this.pos.length / 3;
      for (let i = 0; i <= o.nv; i++) for (let j = 0; j <= o.nu; j++) push(across[j], down[i], side);
      for (let i = 0; i < o.nv; i++) for (let j = 0; j < o.nu; j++) {
        const p0 = base + i * w + j, p1 = p0 + 1, p2 = p0 + w + 1, p3 = p0 + w;
        if (side > 0) this.idx.push(p0, p3, p2, p0, p2, p1); else this.idx.push(p0, p2, p3, p0, p1, p2);
      }
    }
    // close the three free edges so the cloth has a visible thickness
    // (such an edge looks out of the cloth, down or to the side: `out` leans its normal over there. With the two faces' own normals the lamp before him shone on the hem behind him)
    const edge = (n: number, out: [number, number], f: (t: number) => [number, number]) => {
      const base = this.pos.length / 3;
      for (let i = 0; i <= n; i++) { const [cu, rv] = f(i / n); for (const side of [1, -1]) { const k = push(cu, rv, side) * 3; this.aSlope[k] = -OUT * out[0] * side; this.aSlope[k + 1] = -OUT * out[1] * side; } }
      for (let i = 0; i < n; i++) { const p0 = base + i * 2; this.idx.push(p0, p0 + 1, p0 + 3, p0, p0 + 3, p0 + 2, p0, p0 + 3, p0 + 1, p0, p0 + 2, p0 + 3); }
    };
    edge(o.nu, [0, 1], (t) => [across[Math.round(t * o.nu)], rows - 1]);
    edge(o.nv, [-1, 0], (t) => [0, down[Math.round(t * o.nv)]]);
    edge(o.nv, [1, 0], (t) => [cols - 1, down[Math.round(t * o.nv)]]);
    if (o.fringe) {
      const [count, len, wd] = o.fringe;
      for (let k = 0; k < count; k++) {
        const cu = ((k + 0.5) / count) * (cols - 1), l = len * (0.7 + 0.3 * Math.abs(Math.sin(k * 12.9898)));
        const dc = (wd / 2) / (Math.hypot(R(1, rows - 1, 0) - R(0, rows - 1, 0), R(1, rows - 1, 1) - R(0, rows - 1, 1), R(1, rows - 1, 2) - R(0, rows - 1, 2)) || 1);
        // (seen from behind it is lit from behind: each side of a thread has the normal of its own side. With one for both, the lamp in his hand made the fringe on his back glow)
        for (const side of [1, -1]) {
          const p0 = push(cu - dc, rows - 1, side), p1 = push(cu + dc, rows - 1, side), p2 = push(cu + dc * 0.3, rows - 1, side, l), p3 = push(cu - dc * 0.3, rows - 1, side, l);
          for (const p of [p0, p1, p2, p3]) this.aCloth[p * 4 + 2] -= side * o.thick * 0.5; // (one thread, not two a finger's breadth apart)
          if (side > 0) this.idx.push(p0, p3, p2, p0, p2, p1); else this.idx.push(p0, p2, p3, p0, p1, p2);
        }
      }
    }
  }

  toGeometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aCloth', new THREE.Float32BufferAttribute(this.aCloth, 4));
    g.setAttribute('aSlope', new THREE.Float32BufferAttribute(this.aSlope, 3));
    if (this.panel) g.setAttribute('panel', new THREE.Float32BufferAttribute(this.panel, 2));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 4));
    g.setAttribute('mat', new THREE.Float32BufferAttribute(this.mat, 1));
    g.setIndex(this.idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3);
    return g;
  }
}

/** whose sheet is this? (one material serves everybody, and each mesh brings its own: `mesh.userData.mine = clothGPU.mine`) */
const owner = new WeakMap<THREE.Texture, ClothGPU>();

/** The particle texture and the shader nodes that read it: rows of places, rows of normals, and the places of the picture before. */
export class ClothGPU {
  readonly data: Float32Array;
  readonly tex: THREE.DataTexture;
  readonly positionNode: any;
  readonly normalNode: any;
  readonly normalRow = uniform(0, 'int');
  /** every place where a shader reads the sheet: whoever gives it another sheet does it to all of these */
  readonly reads: any[] = [];
  /** down from a place to where it was in the last picture. 0 when the cloth has not been laid out since: then it is where it was */
  private readonly wasRow: any = uniform(0, 'int').onObjectUpdate(({ object, frameId }: any): number => (owner.get(object?.userData.mine?.sheet) ?? this).back(frameId));
  private fresh = false; private shownAt = -1;
  /** what the one cloth material asks of a mesh that wears it */
  readonly mine: { sheet: THREE.Texture; normalRow: number };
  private static shape: ClothGPU | null = null;
  /** the nodes for everybody's cloth: they read the sheet of whoever is being drawn */
  static anybody(): ClothGPU {
    if (ClothGPU.shape) return ClothGPU.shape; const all = ClothGPU.shape = new ClothGPU(1, 1), of = (o: THREE.Object3D | null | undefined): ClothGPU['mine'] => (o?.userData.mine as ClothGPU['mine'] | undefined) ?? all.mine;
    for (const n of all.reads) n.onObjectUpdate(({ object }: { object?: THREE.Object3D }) => of(object).sheet);
    all.normalRow.onObjectUpdate(({ object }) => of(object).normalRow); return all;
  }
  constructor(readonly cols: number, readonly rows: number) {
    this.data = new Float32Array(cols * rows * 3 * 4);
    this.tex = new THREE.DataTexture(this.data, cols, rows * 3, THREE.RGBAFormat, THREE.FloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter;
    this.tex.needsUpdate = true;
    owner.set(this.tex, this); this.mine = { sheet: this.tex, normalRow: rows };
    this.normalRow.value = rows;
    const a = attribute('aCloth', 'vec4'), s = attribute('aSlope', 'vec3');
    const c0 = floor(a.x), r0 = floor(a.y), fx = a.x.sub(c0), fy = a.y.sub(r0), ic = int(c0), ir = int(r0);
    const L = (dc: number, dr: number, row = ir) => { const t = textureLoad(this.tex, ivec2(ic.add(dc), row.add(dr))); this.reads.push(t); return t.xyz; };
    const p00 = L(0, 0), p10 = L(1, 0), p01 = L(0, 1), p11 = L(1, 1);
    const nr = int(ir.add(this.normalRow));
    const n = normalize(mix(mix(L(0, 0, nr), L(1, 0, nr), fx), mix(L(0, 1, nr), L(1, 1, nr), fx), fy));
    const tu = normalize(mix(p10.sub(p00), p11.sub(p01), fy)), tv = normalize(mix(p01.sub(p00), p11.sub(p10), fx));
    const pos = mix(mix(p00, p10, fx), mix(p01, p11, fx), fy);
    // (its thickness and its fringe are taken as they lie now: millimetres)
    const thick = n.mul(a.z).add(tv.mul(a.w)), wr = int(ir.add(this.wasRow));
    const was = mix(mix(L(0, 0, wr), L(1, 0, wr), fx), mix(L(0, 1, wr), L(1, 1, wr), fx), fy);
    this.positionNode = placed(() => pos.add(thick), () => was.add(thick));
    this.normalNode = varying(vec3(normalize(n.sub(tu.mul(s.x)).sub(tv.mul(s.y))).mul(s.z)), 'vClothN');
  }

  /** asked as somebody's cloth is drawn: the first picture after it was laid out shows it moving, in all its passes, and the next shows it still */
  private back(frame: number): number {
    if (this.fresh) { this.fresh = false; this.shownAt = frame; }
    return this.shownAt === frame ? this.rows * 2 : 0;
  }

  /** Copy a patch into the texture, moved into the person's own space. */
  write(p: Patch, row0: number, rootPos: THREE.Vector3, rootInvQ: THREE.Quaternion) {
    const { cols, rows } = p.spec, D = this.data, W = this.cols;
    const m = _m.makeRotationFromQuaternion(rootInvQ).elements;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 3, o = ((row0 + r) * W + c) * 4, on = ((row0 + r + this.rows) * W + c) * 4, ow = ((row0 + r + this.rows * 2) * W + c) * 4;
      const x = p.pos[i] - rootPos.x, y = p.pos[i + 1] - rootPos.y, z = p.pos[i + 2] - rootPos.z;
      if (D[ow + 3]) { D[ow] = D[o]; D[ow + 1] = D[o + 1]; D[ow + 2] = D[o + 2]; }
      D[o] = m[0] * x + m[4] * y + m[8] * z; D[o + 1] = m[1] * x + m[5] * y + m[9] * z; D[o + 2] = m[2] * x + m[6] * y + m[10] * z;
      if (!D[ow + 3]) { D[ow] = D[o]; D[ow + 1] = D[o + 1]; D[ow + 2] = D[o + 2]; D[ow + 3] = 1; } // (its first picture: it comes from nowhere)
      const nx = p.nrm[i], ny = p.nrm[i + 1], nz = p.nrm[i + 2];
      D[on] = m[0] * nx + m[4] * ny + m[8] * nz; D[on + 1] = m[1] * nx + m[5] * ny + m[9] * nz; D[on + 2] = m[2] * nx + m[6] * ny + m[10] * nz;
    }
    this.tex.needsUpdate = this.fresh = true;
  }
}
const _m = new THREE.Matrix4();

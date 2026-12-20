// GeoBuilder: accumulates boxes, prisms, roofs and quads into merged, chunked static meshes.
// Vertex layout: position f32x3, normal i8x3, aColor u8x4 (rgb + ink id), uv f32x2, aParams f32x4.
import * as THREE from 'three';
import { inkMaterial, type InkKind } from '../render/materials';

export type RGB = readonly [number, number, number];

export interface BoxOpts {
  rotY?: number;
  id?: number;
  params?: readonly [number, number, number, number];
  /** darken the bottom of the box by this fraction (ink pooling) */
  grad?: number;
  /** world y that v=0 maps to on side faces (keeps window rows aligned) */
  v0?: number;
  /** u offset for side faces */
  u0?: number;
  /** skip faces: bitmask 1:+x 2:-x 4:+z 8:-z 16:+y 32:-y */
  skip?: number;
  /** override top colour */
  top?: RGB;
}

class Bucket {
  cap = 1024;
  count = 0;
  icount = 0;
  pos = new Float32Array(this.cap * 3);
  nrm = new Int8Array(this.cap * 4);
  col = new Uint8Array(this.cap * 4);
  uv = new Float32Array(this.cap * 2);
  /** half floats: a third of the vertex was four mostly-zero params */
  prm = new Uint16Array(this.cap * 4);
  idx = new Uint32Array(this.cap * 2);
  private grow() {
    this.cap *= 2;
    const g = resize;
    this.pos = g(this.pos, this.cap * 3);
    this.nrm = g(this.nrm, this.cap * 4);
    this.col = g(this.col, this.cap * 4);
    this.uv = g(this.uv, this.cap * 2);
    this.prm = g(this.prm, this.cap * 4);
  }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, r: number, g: number, b: number, id: number, u: number, vv: number, prm: readonly number[]): number {
    if (this.count >= this.cap) this.grow();
    const i = this.count++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.nrm[i * 4] = nx * 127; this.nrm[i * 4 + 1] = ny * 127; this.nrm[i * 4 + 2] = nz * 127;
    this.col[i * 4] = r > 1 ? 255 : r * 255; this.col[i * 4 + 1] = g > 1 ? 255 : g * 255; this.col[i * 4 + 2] = b > 1 ? 255 : b * 255; this.col[i * 4 + 3] = id * 255;
    this.uv[i * 2] = u; this.uv[i * 2 + 1] = vv;
    const p0 = prm[0], p1 = prm[1], p2 = prm[2], p3 = prm[3];
    if (p0 !== 0) this.prm[i * 4] = half(p0);
    if (p1 !== 0) this.prm[i * 4 + 1] = half(p1);
    if (p2 !== 0) this.prm[i * 4 + 2] = half(p2);
    if (p3 !== 0) this.prm[i * 4 + 3] = half(p3);
    return i;
  }
  tri3(a: number, b: number, c: number) {
    if (this.icount + 3 > this.idx.length) {
      this.idx = resize(this.idx, this.idx.length * 2);
    }
    this.idx[this.icount++] = a; this.idx[this.icount++] = b; this.idx[this.icount++] = c;
  }
}

const half = THREE.DataUtils.toHalfFloat;
type TA = Float32Array | Int8Array | Uint8Array | Uint16Array | Uint32Array;
/** grow or trim a typed array to n elements; moves the memory instead of copying it where the browser can */
function resize<T extends TA>(a: T, n: number): T {
  const C = a.constructor as any, buf = a.buffer as any;
  if (typeof buf.transfer === 'function') return new C(buf.transfer(n * a.BYTES_PER_ELEMENT)) as T;
  const b = new C(n) as T;
  b.set(n < a.length ? a.subarray(0, n) : a);
  return b;
}
/** once a mesh is on the GPU its CPU copy is dead weight: a level is ~150 MB of it, and phones do not have that to spare */
function freeArray(this: THREE.BufferAttribute) { (this as any).array = null; }
const ZERO4 = [0, 0, 0, 0] as const;
const ROOF_PRM = [0, 0, 1, 0] as const;

export class GeoBuilder {
  private buckets = new Map<string, Bucket>();
  private idCounter = 1;
  /** chunk size in metres for frustum culling; 0 = single chunk */
  constructor(public chunk = 125, public signAtlas?: THREE.Texture) {}

  nextId(): number {
    this.idCounter++;
    return ((this.idCounter * 0.6180339887) % 1) * 0.98 + 0.01;
  }

  private bucket(kind: string, x: number, z: number): Bucket {
    const key = this.chunk > 0 ? `${kind}|${Math.floor(x / this.chunk)}|${Math.floor(z / this.chunk)}` : kind;
    let b = this.buckets.get(key);
    if (!b) {
      b = new Bucket();
      this.buckets.set(key, b);
    }
    return b;
  }

  /** raw quad, CCW when seen from the normal side. p: 4 points [x,y,z]. */
  quad(
    kind: string,
    p0: readonly number[], p1: readonly number[], p2: readonly number[], p3: readonly number[],
    c: RGB, id: number,
    uv: readonly number[] = [0, 0, 1, 0, 1, 1, 0, 1],
    params: readonly number[] = ZERO4,
    cTop?: RGB,
  ) {
    const b = this.bucket(kind, (p0[0] + p2[0]) * 0.5, (p0[2] + p2[2]) * 0.5);
    const base = b.count;
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p3[0] - p0[0], vy = p3[1] - p0[1], vz = p3[2] - p0[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    const ps = [p0, p1, p2, p3];
    for (let i = 0; i < 4; i++) {
      const cc = cTop && i >= 2 ? cTop : c;
      b.v(ps[i][0], ps[i][1], ps[i][2], nx, ny, nz, cc[0], cc[1], cc[2], id, uv[i * 2], uv[i * 2 + 1], params);
    }
    b.tri3(base, base + 1, base + 2);
    b.tri3(base, base + 2, base + 3);
  }

  /** axis-aligned (optionally Y-rotated) box centred at cx,cy,cz with full sizes sx,sy,sz */
  box(kind: string, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, c: RGB, o: BoxOpts = {}) {
    const id = o.id ?? this.nextId();
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const rot = o.rotY ?? 0;
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const P = (lx: number, ly: number, lz: number) => [cx + lx * cs + lz * sn, cy + ly, cz - lx * sn + lz * cs];
    const g = o.grad ?? 0;
    const cb: RGB = g ? [c[0] * (1 - g), c[1] * (1 - g), c[2] * (1 - g)] : c;
    const prm = o.params ?? ZERO4;
    const v0 = (o.v0 ?? cy - hy);
    const va = cy - hy - v0, vb = cy + hy - v0;
    const u0 = o.u0 ?? 0;
    const skip = o.skip ?? 0;
    // side faces: u runs around the perimeter so facades tile continuously
    if (!(skip & 4)) this.quad(kind, P(-hx, -hy, hz), P(hx, -hy, hz), P(hx, hy, hz), P(-hx, hy, hz), cb, id, [u0, va, u0 + sx, va, u0 + sx, vb, u0, vb], prm, c);
    if (!(skip & 1)) this.quad(kind, P(hx, -hy, hz), P(hx, -hy, -hz), P(hx, hy, -hz), P(hx, hy, hz), cb, id, [u0 + sx, va, u0 + sx + sz, va, u0 + sx + sz, vb, u0 + sx, vb], prm, c);
    if (!(skip & 8)) this.quad(kind, P(hx, -hy, -hz), P(-hx, -hy, -hz), P(-hx, hy, -hz), P(hx, hy, -hz), cb, id, [u0 + sx + sz, va, u0 + 2 * sx + sz, va, u0 + 2 * sx + sz, vb, u0 + sx + sz, vb], prm, c);
    if (!(skip & 2)) this.quad(kind, P(-hx, -hy, -hz), P(-hx, -hy, hz), P(-hx, hy, hz), P(-hx, hy, -hz), cb, id, [u0 + 2 * sx + sz, va, u0 + 2 * sx + 2 * sz, va, u0 + 2 * sx + 2 * sz, vb, u0 + 2 * sx + sz, vb], prm, c);
    const ct = o.top ?? c;
    if (!(skip & 16)) this.quad(kind, P(-hx, hy, hz), P(hx, hy, hz), P(hx, hy, -hz), P(-hx, hy, -hz), ct, id, [0, 0, sx, 0, sx, sz, 0, sz], prm);
    if (!(skip & 32)) this.quad(kind, P(-hx, -hy, -hz), P(hx, -hy, -hz), P(hx, -hy, hz), P(-hx, -hy, hz), cb, id, [0, 0, sx, 0, sx, sz, 0, sz], prm);
  }

  /** a beam of rectangular section between two points (cables, rails, pipes, stair stringers) */
  beam(kind: string, a: readonly number[], b: readonly number[], w: number, h: number, c: RGB, id?: number, params: readonly number[] = ZERO4) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return;
    const ax = dx / len, ay = dy / len, az = dz / len;
    // side vector: horizontal perpendicular (or x if vertical)
    let sx = -az, sy = 0, sz = ax;
    const sl = Math.hypot(sx, sz);
    if (sl < 1e-4) { sx = 1; sz = 0; } else { sx /= sl; sz /= sl; }
    // up = axis x side
    const ux = ay * sz - az * sy, uy = az * sx - ax * sz, uz = ax * sy - ay * sx;
    const hw = w / 2, hh = h / 2;
    const idv = id ?? this.nextId();
    const C = (p: readonly number[], s: number, u: number) => [p[0] + sx * s * hw + ux * u * hh, p[1] + sy * s * hw + uy * u * hh, p[2] + sz * s * hw + uz * u * hh];
    const a00 = C(a, -1, -1), a10 = C(a, 1, -1), a11 = C(a, 1, 1), a01 = C(a, -1, 1);
    const b00 = C(b, -1, -1), b10 = C(b, 1, -1), b11 = C(b, 1, 1), b01 = C(b, -1, 1);
    const uvq = [0, 0, len, 0, len, 1, 0, 1];
    this.quad(kind, a01, b01, b11, a11, c, idv, uvq, params); // top
    this.quad(kind, a10, b10, b00, a00, c, idv, uvq, params); // bottom
    this.quad(kind, a11, b11, b10, a10, c, idv, uvq, params); // +side
    this.quad(kind, a00, b00, b01, a01, c, idv, uvq, params); // -side
    this.quad(kind, a00, a01, a11, a10, c, idv, uvq, params); // cap a
    this.quad(kind, b10, b11, b01, b00, c, idv, uvq, params); // cap b
  }

  /** vertical prism / cone frustum. y0 bottom. r0 bottom radius, r1 top radius. */
  cyl(kind: string, cx: number, y0: number, cz: number, r0: number, r1: number, h: number, sides: number, c: RGB, o: { id?: number; params?: readonly number[]; caps?: boolean; rot?: number; cTop?: RGB; smooth?: boolean } = {}) {
    const id = o.id ?? this.nextId();
    const prm = o.params ?? ZERO4;
    const b = this.bucket(kind, cx, cz);
    const rot = o.rot ?? 0;
    const cT = o.cTop ?? c;
    const slope = (r0 - r1) / h;
    const smooth = o.smooth ?? sides >= 8;
    for (let i = 0; i < sides; i++) {
      const a0 = rot + (i / sides) * Math.PI * 2, a1 = rot + ((i + 1) / sides) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const base = b.count;
      const pts = [
        [cx + c0 * r0, y0, cz + s0 * r0], [cx + c1 * r0, y0, cz + s1 * r0],
        [cx + c1 * r1, y0 + h, cz + s1 * r1], [cx + c0 * r1, y0 + h, cz + s0 * r1],
      ];
      const am = (a0 + a1) / 2;
      const ns = smooth ? [[c0, s0], [c1, s1], [c1, s1], [c0, s0]] : [[Math.cos(am), Math.sin(am)], [Math.cos(am), Math.sin(am)], [Math.cos(am), Math.sin(am)], [Math.cos(am), Math.sin(am)]];
      const nl = Math.hypot(1, slope);
      for (let k = 0; k < 4; k++) {
        const cc = k >= 2 ? cT : c;
        b.v(pts[k][0], pts[k][1], pts[k][2], ns[k][0] / nl, slope / nl, ns[k][1] / nl, cc[0], cc[1], cc[2], id,
          ((k === 0 || k === 3 ? i : i + 1) / sides) * Math.PI * 2 * r0, k >= 2 ? h : 0, prm);
      }
      // winding: outward
      b.tri3(base, base + 2, base + 1);
      b.tri3(base, base + 3, base + 2);
      if (o.caps !== false) {
        if (r1 > 0.001) this.tri(b, [cx, y0 + h, cz], pts[2], pts[3], [0, 1, 0], cT, id, prm);
        if (r0 > 0.001) this.tri(b, [cx, y0, cz], pts[0], pts[1], [0, -1, 0], c, id, prm);
      }
    }
  }

  private tri(b: Bucket, p0: readonly number[], p1: readonly number[], p2: readonly number[], n: readonly number[], c: RGB, id: number, prm: readonly number[]) {
    const base = b.count;
    for (const p of [p0, p1, p2]) b.v(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], id, p[0], p[2], prm);
    b.tri3(base, base + 1, base + 2);
  }

  /** ellipsoid blob with smooth normals (foliage, lantern bodies, stone balls) */
  ball(kind: string, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, c: RGB, o: { id?: number; params?: readonly number[]; seg?: number; rings?: number; cTop?: RGB; jitter?: number } = {}) {
    const seg = o.seg ?? 7, rings = o.rings ?? 4;
    const id = o.id ?? this.nextId();
    const prm = o.params ?? ZERO4;
    const b = this.bucket(kind, cx, cz);
    const base = b.count;
    const cT = o.cTop ?? c;
    const jit = o.jitter ?? 0;
    for (let j = 0; j <= rings; j++) {
      const ph = (j / rings) * Math.PI;
      const sy = Math.cos(ph), sr = Math.sin(ph);
      const t = 1 - j / rings;
      for (let i = 0; i <= seg; i++) {
        const th = (i / seg) * Math.PI * 2;
        const nx = Math.cos(th) * sr, nz = Math.sin(th) * sr;
        const k = jit ? 1 + jit * Math.sin((i % seg) * 12.9898 + j * 78.233 + cx * 3.1 + cz * 1.7) : 1;
        b.v(cx + nx * rx * k, cy - sy * ry * -1 * k, cz + nz * rz * k, nx, sy, nz,
          c[0] + (cT[0] - c[0]) * (sy * 0.5 + 0.5), c[1] + (cT[1] - c[1]) * (sy * 0.5 + 0.5), c[2] + (cT[2] - c[2]) * (sy * 0.5 + 0.5), id, i / seg, t, prm);
      }
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a = base + j * (seg + 1) + i, bb = a + 1, cc = a + seg + 1, dd = cc + 1;
      b.tri3(a, bb, cc);
      b.tri3(bb, dd, cc);
    }
  }

  /** free triangle with explicit normal */
  triangle(kind: string, p0: readonly number[], p1: readonly number[], p2: readonly number[], c: RGB, id?: number, params: readonly number[] = ZERO4) {
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    this.tri(this.bucket(kind, p0[0], p0[2]), p0, p1, p2, [nx / nl, ny / nl, nz / nl], c, id ?? this.nextId(), params);
  }

  /**
   * Chinese hip roof with a concave slope and upturned corners.
   * Footprint w x d (including overhang) centred on cx,cz; eave height y; rise h.
   */
  roof(cx: number, y: number, cz: number, w: number, d: number, h: number, c: RGB, o: { rotY?: number; lift?: number; ridge?: number; seg?: number; edge?: RGB; id?: number } = {}) {
    const seg = o.seg ?? 6;
    const lift = o.lift ?? Math.min(w, d) * 0.09;
    const rot = o.rotY ?? 0;
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const id = o.id ?? this.nextId();
    const long = w >= d;
    const ridge = o.ridge ?? Math.max(0, 1 - Math.min(w, d) / Math.max(w, d)) * 0.9;
    const N = seg * 2;
    const H = (u: number, v: number): number[] => {
      // u,v in [-1,1]
      let ru = Math.abs(u), rv = Math.abs(v);
      if (long) ru = Math.max(0, ru - ridge) / (1 - ridge); else rv = Math.max(0, rv - ridge) / (1 - ridge);
      const r = Math.max(ru, rv);
      const corner = Math.min(ru, rv) / Math.max(r, 1e-4);
      const yy = y + h * Math.pow(1 - r, 1.7) + lift * Math.pow(corner, 3) * r * r * r;
      const lx = u * w / 2, lz = v * d / 2;
      return [cx + lx * cs + lz * sn, yy, cz - lx * sn + lz * cs];
    };
    const b = this.bucket('solid_ds', cx, cz);
    const base = b.count;
    const grid: number[][] = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) grid.push(H((i / N) * 2 - 1, (j / N) * 2 - 1));
    const at = (i: number, j: number) => grid[Math.max(0, Math.min(N, j)) * (N + 1) + Math.max(0, Math.min(N, i))];
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const p = at(i, j);
        const px = at(i + 1, j), mx = at(i - 1, j), pz = at(i, j + 1), mz = at(i, j - 1);
        const ax = px[0] - mx[0], ay = px[1] - mx[1], az = px[2] - mx[2];
        const bx = pz[0] - mz[0], by = pz[1] - mz[1], bz = pz[2] - mz[2];
        let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax;
        const nl = Math.hypot(nx, ny, nz) || 1;
        const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1;
        const r = Math.max(Math.abs(u), Math.abs(v));
        const sh = 0.72 + 0.28 * r;
        // uv: x runs along the eave of the dominant side so tile ribs follow the slope
        const alongX = Math.abs(v) >= Math.abs(u);
        b.v(p[0], p[1], p[2], nx / nl, ny / nl, nz / nl, c[0] * sh, c[1] * sh, c[2] * sh, id,
          alongX ? (u * w) / 2 : (v * d) / 2, r * Math.max(w, d) * 0.5, ROOF_PRM);
      }
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = base + j * (N + 1) + i, bb = a + 1, cc = a + N + 1, dd = cc + 1;
      b.tri3(a, cc, bb);
      b.tri3(bb, cc, dd);
    }
    // eave fascia: a dark band under the edge so the roof has thickness
    const ec = o.edge ?? [c[0] * 0.45, c[1] * 0.45, c[2] * 0.45];
    const th = 0.28;
    const edgeRun = (pts: number[][]) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i], p1 = pts[i + 1];
        this.quad('solid', [p0[0], p0[1] - th, p0[2]], [p1[0], p1[1] - th, p1[2]], p1, p0, ec, id);
      }
    };
    const e1: number[][] = [], e2: number[][] = [], e3: number[][] = [], e4: number[][] = [];
    for (let i = 0; i <= N; i++) {
      e1.push(at(i, N));
      e2.push(at(N - i, 0));
      e3.push(at(N, N - i));
      e4.push(at(0, i));
    }
    edgeRun(e1); edgeRun(e2); edgeRun(e3); edgeRun(e4);
    // ridge beam
    const rl = (long ? w : d) * ridge + 0.6;
    const rw = 0.45;
    this.box('solid', cx, y + h + 0.12, cz, long ? rl : rw, 0.5, long ? rw : rl, ec, { rotY: rot, id });
  }

  build(): THREE.Group {
    const group = new THREE.Group();
    for (const [key, b] of this.buckets) {
      if (b.count === 0) continue;
      const kind = key.split('|')[0];
      const geo = new THREE.BufferGeometry();
      const n = b.count;
      const prm = new THREE.BufferAttribute(resize(b.prm, n * 4), 4);
      (prm as any).isFloat16BufferAttribute = true;
      geo.setAttribute('position', new THREE.BufferAttribute(resize(b.pos, n * 3), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(resize(b.nrm, n * 4), 4, true));
      geo.setAttribute('aColorId', new THREE.BufferAttribute(resize(b.col, n * 4), 4, true));
      geo.setAttribute('uv', new THREE.BufferAttribute(resize(b.uv, n * 2), 2));
      geo.setAttribute('aParams', prm);
      geo.setIndex(new THREE.BufferAttribute(n > 65535 ? resize(b.idx, b.icount) : new Uint16Array(b.idx.subarray(0, b.icount)), 1));
      // let the working arrays go as we walk, not all at the end
      this.buckets.delete(key);
      geo.computeBoundingSphere();
      geo.computeBoundingBox();
      for (const a of Object.values(geo.attributes)) (a as THREE.BufferAttribute).onUpload(freeArray);
      geo.index!.onUpload(freeArray);
      const baseKind = kind.replace(/[0-9_].*$/, '') as InkKind;
      const sway = kind.includes('_sway') ? 0.12 : 0;
      const mat = inkMaterial({ kind: baseKind, atlas: baseKind === 'sign' ? this.signAtlas : undefined, sway, doubleSide: kind.includes('_ds') });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.matrixAutoUpdate = false;
      mesh.name = key;
      group.add(mesh);
    }
    this.buckets.clear();
    return group;
  }

  stats(): { verts: number; tris: number } {
    let v = 0, t = 0;
    for (const b of this.buckets.values()) { v += b.count; t += b.icount / 3; }
    return { verts: v, tris: t };
  }
}

export const rgb = (hex: number): RGB => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
export const mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
export const mix3 = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

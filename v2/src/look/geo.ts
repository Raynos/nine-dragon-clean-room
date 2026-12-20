// A small geometry builder for kit modules. Every vertex carries, beside position
// and normal:
//   aCol  rgb = base colour, a = surface id (+0.5 when the instance tint applies)
//   aFace xy = metres across and up the face, zw = the face's width and height
// so one material can draw every surface, with wear at real edges and drips from
// real top edges (bible law 1: shape in the mesh, material in the shader).
import * as THREE from 'three/webgpu';

/** Surface ids read by the kit material (surface.ts). */
export const S = {
  concrete: 0,
  plaster: 1,
  tile: 2,
  paintedMetal: 3,
  bareMetal: 4,
  timber: 5,
  cloth: 6,
  stone: 7,
  roofTile: 8,
  emissive: 9,
  rubber: 10,
  corrugated: 11,
  foliage: 12,
  gold: 13,
  lacquer: 14,
  paper: 15,
} as const;
export type SurfaceId = (typeof S)[keyof typeof S];

export const PX = 1, NX = 2, PY = 4, NY = 8, PZ = 16, NZ = 32;

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();
const _nm = new THREE.Matrix3();

function append(target: number[], source: readonly number[], offset = 0): void {
  const start = target.length, length = source.length;
  target.length = start + length;
  if (offset) {
    for (let i = 0; i < length; i++) target[start + i] = source[i] + offset;
  } else {
    for (let i = 0; i < length; i++) target[start + i] = source[i];
  }
}

function halfAttribute(values: readonly number[], size: number, stride: number, Native?: typeof Float16Array): THREE.BufferAttribute {
  const data = new Uint16Array(values.length / size * stride);
  writeHalf(values, size, data, stride, 0);
  return halfBuffer(data, stride, Native);
}

function writeHalf(values: readonly number[], size: number, data: Uint16Array, stride: number, offset: number): void {
  for (let i = 0, j = offset; i < values.length; i += size, j += stride) {
    for (let k = 0; k < size; k++) data[j + k] = THREE.DataUtils.toHalfFloat(values[i + k]);
  }
}

function halfBuffer(data: Uint16Array, stride: number, Native?: typeof Float16Array): THREE.BufferAttribute {
  const bits = data.buffer as ArrayBuffer;
  return Native ? new THREE.BufferAttribute(new Native(bits) as unknown as THREE.TypedArray, stride)
    : new THREE.Float16BufferAttribute(bits, stride);
}

export class Geo {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  face: number[] = [];
  idx: number[] = [];
  private r = 0.5; private g = 0.5; private b = 0.5; private s = 0;
  private stack: THREE.Matrix4[] = [];
  private m = new THREE.Matrix4();
  private ident = true;
  private normal: THREE.Matrix3 | null = null;
  private normalDirty = true;

  get vertexCount() { return this.pos.length / 3; }
  get triangleCount() { return this.idx.length / 3; }

  /** Base colour (linear) for what follows. */
  color(r: number, g: number, b: number): this { this.r = r; this.g = g; this.b = b; return this; }
  hex(h: number): this {
    const c = new THREE.Color(h);
    return this.color(c.r, c.g, c.b);
  }
  /** Surface id for what follows; `tint` lets the instance tint recolour it. */
  surf(id: SurfaceId, tint = false): this { this.s = id + (tint ? 0.5 : 0); return this; }

  push(m: THREE.Matrix4): this {
    this.stack.push(this.m.clone());
    this.m.multiply(m);
    this.ident = false;
    this.normalDirty = true;
    return this;
  }
  /** Push a translation, then a Y rotation, then optional X and Z rotations. */
  at(x: number, y: number, z: number, ry = 0, rx = 0, rz = 0): this {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
    return this.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)));
  }
  pop(): this {
    this.m.copy(this.stack.pop()!);
    this.ident = this.stack.length === 0;
    this.normalDirty = true;
    return this;
  }

  private normalMatrix(): THREE.Matrix3 {
    const normal = this.normal ??= new THREE.Matrix3();
    if (this.normalDirty) {
      normal.getNormalMatrix(this.m);
      this.normalDirty = false;
    }
    return normal;
  }

  private vert(p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, w: number, h: number): number {
    const i = this.pos.length / 3;
    if (this.ident) {
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(n.x, n.y, n.z);
    } else {
      _a.copy(p).applyMatrix4(this.m);
      _b.copy(n).applyMatrix3(this.normalMatrix()).normalize();
      this.pos.push(_a.x, _a.y, _a.z);
      this.nor.push(_b.x, _b.y, _b.z);
    }
    this.col.push(this.r, this.g, this.b, this.s);
    this.face.push(u, v, w, h);
    return i;
  }

  /** A flat quad, counter-clockwise from its front: a bottom-left, b bottom-right, c top-right, d top-left. */
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, w?: number, h?: number): this {
    const n = _n.copy(_b.copy(b).sub(a)).cross(_c.copy(d).sub(a)).normalize();
    const W = w ?? a.distanceTo(b), H = h ?? a.distanceTo(d);
    const i0 = this.vert(a, n, 0, 0, W, H);
    this.vert(b, n, W, 0, W, H);
    this.vert(c, n, W, H, W, H);
    this.vert(d, n, 0, H, W, H);
    this.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    return this;
  }

  /** A quad with its own face coordinates: fa..fd are [u, v] in metres on a face W by H. */
  quadF(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, fa: [number, number], fb: [number, number], fc: [number, number], fd: [number, number], W: number, H: number): this {
    const n = _n.copy(_b.copy(b).sub(a)).cross(_c.copy(d).sub(a)).normalize();
    const i0 = this.vert(a, n, fa[0], fa[1], W, H);
    this.vert(b, n, fb[0], fb[1], W, H);
    this.vert(c, n, fc[0], fc[1], W, H);
    this.vert(d, n, fd[0], fd[1], W, H);
    this.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    return this;
  }

  /** An upright rectangle facing +z, as a piece of a bigger face whose corner is (ox, oy) and size W by H. */
  rectZ(x0: number, y0: number, x1: number, y1: number, z: number, ox = x0, oy = y0, W = x1 - x0, H = y1 - y0): this {
    return this.quadF(
      new THREE.Vector3(x0, y0, z), new THREE.Vector3(x1, y0, z), new THREE.Vector3(x1, y1, z), new THREE.Vector3(x0, y1, z),
      [x0 - ox, y0 - oy], [x1 - ox, y0 - oy], [x1 - ox, y1 - oy], [x0 - ox, y1 - oy], W, H);
  }

  /** The four inner faces of a rectangular hole cut back from z0 to z1 (z1 < z0), facing into the hole. */
  reveal(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number): this {
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    this.quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0)); // left, faces +x
    this.quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1)); // right, faces -x
    this.quad(V(x0, y0, z1), V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1)); // bottom, faces +y
    this.quad(V(x0, y1, z0), V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0)); // top, faces -y
    return this;
  }

  /** A box centred at (x, y, z). `skip` drops faces by the PX..NZ flags. */
  box(w: number, h: number, d: number, x = 0, y = 0, z = 0, skip = 0): this {
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2;
    const V = (px: number, py: number, pz: number) => new THREE.Vector3(px, py, pz);
    if (!(skip & PZ)) this.quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1));
    if (!(skip & NZ)) this.quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0));
    if (!(skip & PX)) this.quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1));
    if (!(skip & NX)) this.quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0));
    if (!(skip & PY)) this.quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0));
    if (!(skip & NY)) this.quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1));
    return this;
  }

  /** A box by its base centre: stands on y. */
  post(w: number, h: number, d: number, x = 0, y = 0, z = 0, skip = 0): this {
    return this.box(w, h, d, x, y + h / 2, z, skip);
  }

  /** A cylinder or cone along an axis, base at (x, y, z). Smooth round, optional caps. */
  cyl(r0: number, r1: number, h: number, seg: number, x = 0, y = 0, z = 0, axis: 'x' | 'y' | 'z' = 'y', caps = true): this {
    const P = (ang: number, r: number, t: number) => {
      const c = Math.cos(ang) * r, s = Math.sin(ang) * r;
      if (axis === 'y') return new THREE.Vector3(x + c, y + t, z + s);
      if (axis === 'x') return new THREE.Vector3(x + t, y + c, z + s);
      return new THREE.Vector3(x + c, y + s, z + t);
    };
    const N = (ang: number) => {
      const c = Math.cos(ang), s = Math.sin(ang), k = (r0 - r1) / Math.max(h, 1e-6);
      const v = axis === 'y' ? new THREE.Vector3(c, k, s) : axis === 'x' ? new THREE.Vector3(k, c, s) : new THREE.Vector3(c, s, k);
      return v.normalize();
    };
    const flip = axis === 'y';
    const base = this.pos.length / 3;
    const rm = (r0 + r1) / 2;
    for (let i = 0; i <= seg; i++) {
      const ang = (i / seg) * Math.PI * 2;
      const n = N(ang);
      this.vert(P(ang, r0, 0), n, ang * rm, 0, 1e3, h);
      this.vert(P(ang, r1, h), n, ang * rm, h, 1e3, h);
    }
    for (let i = 0; i < seg; i++) {
      const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3;
      if (flip) this.idx.push(a, b, c, c, b, d); else this.idx.push(a, c, b, c, d, b);
    }
    if (caps) {
      for (const top of [false, true]) {
        const r = top ? r1 : r0;
        if (r < 1e-4) continue;
        const t = top ? h : 0;
        const n = axis === 'y' ? new THREE.Vector3(0, top ? 1 : -1, 0) : axis === 'x' ? new THREE.Vector3(top ? 1 : -1, 0, 0) : new THREE.Vector3(0, 0, top ? 1 : -1);
        const c0 = this.vert(P(0, 0, t), n, r, r, 2 * r, 2 * r);
        for (let i = 0; i <= seg; i++) {
          const ang = (i / seg) * Math.PI * 2;
          this.vert(P(ang, r, t), n, r + Math.cos(ang) * r, r + Math.sin(ang) * r, 2 * r, 2 * r);
        }
        for (let i = 0; i < seg; i++) {
          const a = c0 + 1 + i, b = c0 + 2 + i;
          const ccw = top !== flip;
          if (ccw) this.idx.push(c0, a, b); else this.idx.push(c0, b, a);
        }
      }
    }
    return this;
  }

  /** A round tube along a polyline (pipes, cables, rails). */
  tube(path: THREE.Vector3[], r: number, seg = 6, caps = false): this {
    const n = path.length;
    if (n < 2) return this;
    const base = this.pos.length / 3;
    let len = 0;
    const lens = [0];
    for (let i = 1; i < n; i++) { len += path[i].distanceTo(path[i - 1]); lens.push(len); }
    const tan = new THREE.Vector3(), nrm = new THREE.Vector3(), bin = new THREE.Vector3();
    // a first normal square to the first segment
    tan.copy(path[1]).sub(path[0]).normalize();
    nrm.set(0, 1, 0);
    if (Math.abs(tan.y) > 0.95) nrm.set(1, 0, 0);
    bin.crossVectors(tan, nrm).normalize();
    nrm.crossVectors(bin, tan).normalize();
    const prev = tan.clone();
    for (let i = 0; i < n; i++) {
      if (i === 0) tan.copy(path[1]).sub(path[0]);
      else if (i === n - 1) tan.copy(path[i]).sub(path[i - 1]);
      else tan.copy(path[i + 1]).sub(path[i - 1]);
      tan.normalize();
      // parallel transport of the frame
      const ax = new THREE.Vector3().crossVectors(prev, tan);
      const sl = ax.length();
      if (sl > 1e-5) {
        ax.divideScalar(sl);
        const ang = Math.asin(Math.min(1, sl)) * (prev.dot(tan) < 0 ? -1 : 1) + (prev.dot(tan) < 0 ? Math.PI : 0);
        nrm.applyAxisAngle(ax, ang);
      }
      bin.crossVectors(tan, nrm).normalize();
      nrm.crossVectors(bin, tan).normalize();
      prev.copy(tan);
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2;
        const dir = new THREE.Vector3().addScaledVector(nrm, Math.cos(a)).addScaledVector(bin, Math.sin(a));
        this.vert(new THREE.Vector3().copy(path[i]).addScaledVector(dir, r), dir, a * r, lens[i], 1e3, len);
      }
    }
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < seg; j++) {
        const a = base + i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1;
        this.idx.push(a, b, c, b, d, c);
      }
    }
    if (caps) {
      for (const end of [0, n - 1]) {
        const dir = end === 0 ? new THREE.Vector3().copy(path[0]).sub(path[1]).normalize() : new THREE.Vector3().copy(path[n - 1]).sub(path[n - 2]).normalize();
        const c0 = this.vert(path[end], dir, r, r, 2 * r, 2 * r);
        const ring = base + end * (seg + 1);
        const p = new THREE.Vector3();
        const start = this.pos.length / 3;
        for (let j = 0; j <= seg; j++) {
          p.set(this.pos[(ring + j) * 3], this.pos[(ring + j) * 3 + 1], this.pos[(ring + j) * 3 + 2]);
          // ring vertices are already in world space of the builder: copy them raw
          const i = this.pos.length / 3;
          this.pos.push(p.x, p.y, p.z);
          const nn = this.ident ? dir : _b.copy(dir).applyMatrix3(this.normalMatrix()).normalize();
          this.nor.push(nn.x, nn.y, nn.z);
          this.col.push(this.r, this.g, this.b, this.s);
          this.face.push(r, r, 2 * r, 2 * r);
          void i;
        }
        for (let j = 0; j < seg; j++) {
          if (end === 0) this.idx.push(c0, start + j + 1, start + j); else this.idx.push(c0, start + j, start + j + 1);
        }
      }
    }
    return this;
  }

  /** A smooth surface from a function of (u, v) in 0..1. W and H are its size in metres, for the face coordinates. */
  grid(nu: number, nv: number, fn: (u: number, v: number, out: THREE.Vector3) => void, W = 1, H = 1, double = false): this {
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = new THREE.Vector3();
      fn(i / nu, j / nv, p);
      pts.push(p);
    }
    const at = (i: number, j: number) => pts[Math.max(0, Math.min(nv, j)) * (nu + 1) + Math.max(0, Math.min(nu, i))];
    const nrms: THREE.Vector3[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const du = new THREE.Vector3().copy(at(i + 1, j)).sub(at(i - 1, j));
      const dv = new THREE.Vector3().copy(at(i, j + 1)).sub(at(i, j - 1));
      nrms.push(du.cross(dv).normalize());
    }
    for (const side of double ? [1, -1] : [1]) {
      const base = this.pos.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const k = j * (nu + 1) + i;
        this.vert(pts[k], side > 0 ? nrms[k] : nrms[k].clone().negate(), (i / nu) * W, (j / nv) * H, W, H);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
        if (side > 0) this.idx.push(a, b, d, a, d, c); else this.idx.push(a, d, b, a, c, d);
      }
    }
    return this;
  }

  /** A sphere or ellipsoid. */
  sphere(r: number, x = 0, y = 0, z = 0, ws = 10, hs = 6, sy = 1, sx = 1, sz = 1): this {
    const base = this.pos.length / 3;
    for (let j = 0; j <= hs; j++) {
      const ph = (j / hs) * Math.PI;
      for (let i = 0; i <= ws; i++) {
        const th = (i / ws) * Math.PI * 2;
        const n = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
        const p = new THREE.Vector3(x + n.x * r * sx, y + n.y * r * sy, z + n.z * r * sz);
        const nn = new THREE.Vector3(n.x / sx, n.y / sy, n.z / sz).normalize();
        this.vert(p, nn, th * r, (1 - j / hs) * Math.PI * r, 1e3, Math.PI * r);
      }
    }
    for (let j = 0; j < hs; j++) for (let i = 0; i < ws; i++) {
      const a = base + j * (ws + 1) + i, b = a + 1, c = a + ws + 1, d = c + 1;
      this.idx.push(a, b, d, a, d, c);
    }
    return this;
  }

  /**
   * A lump of leaf: a ball whose skin swells and dips by `lump` of its radius, `sy` as tall as it is wide.
   * Its normals follow the lumps, so the sun picks them out.
   */
  blob(r: number, x: number, y: number, z: number, ws: number, hs: number, sy: number, lump: number, seed: number): this {
    const base = this.pos.length / 3, c = new THREE.Vector3(x, y, z), pts: THREE.Vector3[] = [];
    const s1 = seed * 6.1, s2 = seed * 11.3 + 1.7, s3 = seed * 4.3 + 0.6;
    for (let j = 0; j <= hs; j++) {
      const ph = (j / hs) * Math.PI;
      for (let i = 0; i <= ws; i++) {
        const th = (i / ws) * Math.PI * 2, dx = Math.sin(ph) * Math.cos(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.sin(th);
        const f = Math.sin(dx * 4.1 + s1) * Math.sin(dz * 3.7 + s2) + 0.6 * Math.sin(dy * 5.3 + s3) * Math.sin((dx - dz) * 2.9 + s1);
        const k = r * (1 + lump * f);
        pts.push(new THREE.Vector3(x + dx * k, y + dy * k * sy, z + dz * k));
      }
    }
    const at = (i: number, j: number) => pts[j * (ws + 1) + ((i % ws) + ws) % ws];
    for (let j = 0; j <= hs; j++) for (let i = 0; i <= ws; i++) {
      const p = pts[j * (ws + 1) + i], out = new THREE.Vector3().copy(p).sub(c);
      let n = out.clone().normalize();
      if (j > 0 && j < hs) {
        const du = new THREE.Vector3().copy(at(i + 1, j)).sub(at(i - 1, j)), dv = new THREE.Vector3().copy(at(i, j + 1)).sub(at(i, j - 1));
        const cr = dv.cross(du);
        if (cr.lengthSq() > 1e-10) { cr.normalize(); if (cr.dot(out) < 0) cr.negate(); n = cr; }
      }
      this.vert(p, n, (i / ws) * 6.283 * r, (1 - j / hs) * Math.PI * r, 1e3, Math.PI * r);
    }
    for (let j = 0; j < hs; j++) for (let i = 0; i < ws; i++) {
      const a = base + j * (ws + 1) + i, b = a + 1, d0 = a + ws + 1, d = d0 + 1;
      this.idx.push(a, b, d, a, d, d0);
    }
    return this;
  }

  /**
   * A crown of leaves about a point: `n` sprays of `spray` pointed leaves, standing out of a ball of radius `r`
   * (squashed by `sy`), each leaf about `size` long. Their normals are the ball's, so the crown takes the sun as one
   * round thing while its outline is leaves; a leaf is dark at its stem and bright at its tip, and the crown is
   * brighter on top than underneath. Put a smaller, darker blob inside it to close the gaps.
   */
  leaves(r: number, x: number, y: number, z: number, n: number, size: number, sy: number, seed: number, spray = 3): this {
    let a = (Math.floor(seed * 99991) * 0x9e3779b1) >>> 0 || 1;
    const rnd = (): number => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const cr = this.r, cg = this.g, cb = this.b;
    const d = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), dir = new THREE.Vector3(), w = new THREE.Vector3(), nm = new THREE.Vector3();
    const p = new THREE.Vector3(), q = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const put = (v: THREE.Vector3, k: number): number => { this.r = cr * k; this.g = cg * k; this.b = cb * k; return this.vert(v, nm, 0.4, 0.4, 1e3, 1e3); };
    for (let k = 0; k < n; k++) {
      const ph = Math.acos(1 - (2 * (k + 0.5)) / n), th = k * 2.39996 + seed * 6.283;
      d.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      const rr = r * (0.84 + 0.26 * rnd());
      p.set(x + d.x * rr, y + d.y * rr * sy, z + d.z * rr);
      t1.set(d.z, 0, -d.x); if (t1.lengthSq() < 1e-4) t1.set(1, 0, 0); t1.normalize(); t2.crossVectors(d, t1);
      const tone = 0.74 + 0.4 * (d.y * 0.5 + 0.5) + (rnd() - 0.5) * 0.22;
      for (let j = 0; j < spray; j++) {
        const an = rnd() * 6.283, len = size * (0.8 + 0.5 * rnd()), wide = len * (0.24 + 0.1 * rnd());
        dir.copy(d).multiplyScalar(0.55).addScaledVector(t1, Math.cos(an) * 0.85).addScaledVector(t2, Math.sin(an) * 0.85); dir.y -= 0.3 * rnd(); dir.normalize();
        w.crossVectors(dir, d).normalize().multiplyScalar(wide);
        nm.copy(d).addScaledVector(dir, 0.35).normalize();
        q[0].copy(p); q[1].copy(p).addScaledVector(dir, len * 0.42).add(w); q[2].copy(p).addScaledVector(dir, len * 0.42).sub(w); q[3].copy(p).addScaledVector(dir, len);
        // (the face that looks out of the crown is the front)
        const out = t1.copy(q[1]).sub(q[0]).cross(t2.copy(q[2]).sub(q[0])).dot(d) > 0;
        const i0 = put(q[0], tone * 0.5), i1 = put(q[out ? 1 : 2], tone * 0.95), i2 = put(q[out ? 2 : 1], tone * 0.95), i3 = put(q[3], tone * 1.3);
        this.idx.push(i0, i1, i2, i1, i3, i2);
        t1.set(d.z, 0, -d.x); if (t1.lengthSq() < 1e-4) t1.set(1, 0, 0); t1.normalize(); t2.crossVectors(d, t1);
      }
    }
    this.r = cr; this.g = cg; this.b = cb;
    return this;
  }

  /** A lathe about the y axis from a profile of [radius, height] pairs, bottom to top. */
  lathe(profile: [number, number][], seg: number, x = 0, y = 0, z = 0): this {
    const base = this.pos.length / 3;
    const n = profile.length;
    let len = 0;
    const lens = [0];
    for (let i = 1; i < n; i++) { len += Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]); lens.push(len); }
    for (let i = 0; i < n; i++) {
      const a = profile[Math.max(0, i - 1)], b = profile[Math.min(n - 1, i + 1)];
      const dr = b[0] - a[0], dy = b[1] - a[1];
      const l = Math.hypot(dr, dy) || 1;
      const nr = dy / l, ny = -dr / l;
      for (let j = 0; j <= seg; j++) {
        const th = (j / seg) * Math.PI * 2;
        const c = Math.cos(th), s = Math.sin(th);
        this.vert(new THREE.Vector3(x + c * profile[i][0], y + profile[i][1], z + s * profile[i][0]), new THREE.Vector3(c * nr, ny, s * nr).normalize(), th * profile[i][0], lens[i], 1e3, len);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
      const a = base + i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1;
      this.idx.push(a, c, b, b, c, d);
    }
    return this;
  }

  /** Append another builder's triangles, through an optional matrix. */
  add(o: Geo, m?: THREE.Matrix4): this {
    const base = this.pos.length / 3;
    const full = m ? this.m.clone().multiply(m) : this.m;
    const normal = m ? _nm.getNormalMatrix(full) : this.ident ? null : this.normalMatrix();
    if (normal) {
      const start = this.pos.length, length = o.pos.length;
      this.pos.length = this.nor.length = start + length;
      for (let i = 0; i < length; i += 3) {
        _a.set(o.pos[i], o.pos[i + 1], o.pos[i + 2]).applyMatrix4(full);
        _b.set(o.nor[i], o.nor[i + 1], o.nor[i + 2]).applyMatrix3(normal).normalize();
        const at = start + i;
        this.pos[at] = _a.x; this.pos[at + 1] = _a.y; this.pos[at + 2] = _a.z;
        this.nor[at] = _b.x; this.nor[at + 1] = _b.y; this.nor[at + 2] = _b.z;
      }
    } else {
      append(this.pos, o.pos);
      append(this.nor, o.nor);
    }
    append(this.col, o.col);
    append(this.face, o.face);
    append(this.idx, o.idx, base);
    return this;
  }

  build(compact: false | 'webgl' | 'webgpu' = false): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    // The WebGPU backend widens Uint16 vertex arrays before upload.
    // Use native half floats if available, or preserve the original floats.
    const Native = compact === 'webgpu' && typeof Float16Array === 'function' ? Float16Array : undefined;
    const packed = compact === 'webgl' || Native !== undefined;
    // Keep full position precision for the close camera and the triangle
    // ranges. Normals and surface coordinates can use half floats.
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', packed ? halfAttribute(this.nor, 3, 4, Native) : new THREE.BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('aCol', packed ? halfAttribute(this.col, 4, 4, Native) : new THREE.BufferAttribute(new Float32Array(this.col), 4));
    g.setAttribute('aFace', packed ? halfAttribute(this.face, 4, 4, Native) : new THREE.BufferAttribute(new Float32Array(this.face), 4));
    const n = this.pos.length / 3;
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/** A phone's combined static mesh. Copy each finished piece straight to its
 * drawing precision instead of collecting a second set of JS number arrays. */
export class PackedGeo {
  private pos = new Float32Array(0);
  private nor = new Uint16Array(0);
  private col = new Uint16Array(0);
  private face = new Uint16Array(0);
  private idx = new Uint32Array(0);
  private vertices = 0;
  private indices = 0;

  get vertexCount(): number { return this.vertices; }

  add(piece: Geo, matrix?: THREE.Matrix4): void {
    const before = this.vertices, count = before + piece.vertexCount;
    if (count * 3 > this.pos.length) {
      const capacity = Math.max(count, Math.ceil(this.pos.length / 2));
      this.pos = resize(this.pos, capacity * 3);
      this.nor = resize(this.nor, capacity * 4);
      this.col = resize(this.col, capacity * 4);
      this.face = resize(this.face, capacity * 4);
    }
    const oldIndices = this.indices, indices = oldIndices + piece.idx.length;
    if (indices > this.idx.length) this.idx = resize(this.idx, Math.max(indices, Math.ceil(this.idx.length * 1.5)));
    const { pos, nor, col, face, idx } = piece;
    if (matrix) {
      _nm.getNormalMatrix(matrix);
      for (let i = 0, v = before; i < pos.length; i += 3, v++) {
        _a.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(matrix);
        _b.set(nor[i], nor[i + 1], nor[i + 2]).applyMatrix3(_nm).normalize();
        const p = v * 3, n = v * 4;
        this.pos[p] = _a.x; this.pos[p + 1] = _a.y; this.pos[p + 2] = _a.z;
        this.nor[n] = THREE.DataUtils.toHalfFloat(_b.x);
        this.nor[n + 1] = THREE.DataUtils.toHalfFloat(_b.y);
        this.nor[n + 2] = THREE.DataUtils.toHalfFloat(_b.z);
      }
    } else {
      this.pos.set(pos, before * 3);
      writeHalf(nor, 3, this.nor, 4, before * 4);
    }
    writeHalf(col, 4, this.col, 4, before * 4);
    writeHalf(face, 4, this.face, 4, before * 4);
    for (let i = 0; i < idx.length; i++) this.idx[oldIndices + i] = idx[i] + before;
    this.vertices = count;
    this.indices = indices;
  }

  build(Native?: typeof Float16Array): THREE.BufferGeometry {
    const n = this.vertices, g = new THREE.BufferGeometry();
    // Keep position precision for the close camera and the triangle ranges.
    g.setAttribute('position', new THREE.BufferAttribute(resize(this.pos, n * 3), 3));
    g.setAttribute('normal', halfBuffer(resize(this.nor, n * 4), 4, Native));
    g.setAttribute('aCol', halfBuffer(resize(this.col, n * 4), 4, Native));
    g.setAttribute('aFace', halfBuffer(resize(this.face, n * 4), 4, Native));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? resize(this.idx, this.indices) : new Uint16Array(this.idx.subarray(0, this.indices)), 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

type PackedArray = Float32Array | Uint16Array | Uint32Array;
function resize<T extends PackedArray>(a: T, n: number): T {
  if (a.length === n) return a;
  const Data = a.constructor as { new (length: number): T; new (buffer: ArrayBuffer): T };
  const buffer = a.buffer as ArrayBuffer & { transferToFixedLength?(length: number): ArrayBuffer };
  if (buffer.transferToFixedLength) return new Data(buffer.transferToFixedLength(n * a.BYTES_PER_ELEMENT));
  const next = new Data(n);
  next.set(n < a.length ? a.subarray(0, n) : a);
  return next;
}

export const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A matrix from position, yaw and scale: the transform every kit module takes. */
export function xform(x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx): THREE.Matrix4 {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
}

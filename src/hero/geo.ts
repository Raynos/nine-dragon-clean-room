// A small mesh builder for skinned parts made in code: lofted tubes with
// metric UVs, up to four bone weights a vertex, a material id and a tint.
import { BufferGeometry, Float32BufferAttribute, Quaternion, Vector3 } from 'three/webgpu';
import { joints } from '../draw/joints';

/** Material ids, read by the shader through the `mat` attribute. */
export const MAT = { cloth: 0, wool: 1, leather: 2, straw: 3, metal: 4, skin: 5, eye: 6, hair: 7, sole: 8, glow: 9, face: 10, polish: 11, /** hard matt plastic: helmets and plates */ shell: 12, /** smooth thread: light runs along its folds (chest.ts, silken) */ silk: 13, plate: 14, tape: 15 } as const;

/** Collects bone weights for one vertex; keeps the four largest. */
export class Skin {
  b = [0, 0, 0, 0]; w = [0, 0, 0, 0]; private n = 0;
  clear() { this.n = 0; this.w[0] = this.w[1] = this.w[2] = this.w[3] = 0; this.b[0] = this.b[1] = this.b[2] = this.b[3] = 0; return this; }
  add(bone: number, w: number) {
    if (!(w > 1e-4)) return this;
    for (let i = 0; i < this.n; i++) if (this.b[i] === bone) { this.w[i] += w; return this; }
    if (this.n < 4) { this.b[this.n] = bone; this.w[this.n++] = w; return this; }
    let m = 0;
    for (let i = 1; i < 4; i++) if (this.w[i] < this.w[m]) m = i;
    if (w > this.w[m]) { this.b[m] = bone; this.w[m] = w; }
    return this;
  }
  one(bone: number) { return this.clear().add(bone, 1); }
  /** Scale what is there by (1 - t) and add bone at t. */
  mix(bone: number, t: number) {
    if (t <= 0) return this;
    for (let i = 0; i < this.n; i++) this.w[i] *= 1 - t;
    return this.add(bone, t);
  }
}

export interface Ring {
  c: Vector3;          // centre
  q: Quaternion;       // frame: rings advance along +Y, angle 0 is +Z, a quarter turn is +X
  rx: number; rz: number;
  rzb?: number;        // back radius when it differs from the front
  n?: number;          // superellipse power; 2 is an ellipse, higher is boxier
  wing?: number;       // how far the two sides alone reach out beyond rx, front and back staying as they are
  v: number;           // distance along, metres, for UVs
  s?: number;          // caller's own station value, passed back to callbacks
}

export interface TubeOpts {
  mat: number;
  col?: (r: Ring, i: number, a: number, out: number[]) => void; // rgba, a = cavity (1 open)
  skin: (r: Ring, i: number, a: number, p: Vector3, out: Skin) => void;
  /** Added radius, metres, at angle a of ring i. */
  disp?: (r: Ring, i: number, a: number) => number;
  cap0?: boolean; cap1?: boolean;
  uScale?: number;
  /** Start the weave under the arm, leaving the front and back unbroken. */
  sideSeam?: boolean;
  /** For a fitted wrap, a fixed number of repeats across every ring. */ turns?: number;
  /** Second UV set, for a part with its own painted map. */
  uv1?: (p: Vector3, out: number[], ring: Ring, angle: number) => void;
}

const _p = new Vector3(), _sk = new Skin(), _col = [1, 1, 1, 1], _uv1 = [0, 0];

export class Geo {
  pos: number[] = []; nrm: number[] = []; uv: number[] = []; uv1: number[] = []; col: number[] = [];
  si: number[] = []; sw: number[] = []; mat: number[] = []; idx: number[] = [];
  get verts() { return this.pos.length / 3; }
  get tris() { return this.idx.length / 3; }
  mark() { return { v: this.verts, i: this.idx.length }; }

  vert(p: Vector3, sk: Skin, u: number, v: number, mat: number, col: number[] = _col, u1 = 0, v1 = 0): number {
    const i = this.verts;
    this.pos.push(p.x, p.y, p.z); this.nrm.push(0, 0, 0); this.uv.push(u, v); this.uv1.push(u1, v1);
    this.col.push(col[0], col[1], col[2], col[3] ?? 1);
    let t = sk.w[0] + sk.w[1] + sk.w[2] + sk.w[3];
    if (t <= 0) t = 1;
    this.si.push(sk.b[0], sk.b[1], sk.b[2], sk.b[3]); this.sw.push(sk.w[0] / t, sk.w[1] / t, sk.w[2] / t, sk.w[3] / t);
    this.mat.push(mat);
    return i;
  }
  tri(a: number, b: number, c: number) { this.idx.push(a, b, c); }
  quad(a: number, b: number, c: number, d: number, altDiag = false) {
    if (altDiag) this.idx.push(a, b, d, b, c, d); else this.idx.push(a, b, c, a, c, d);
  }

  /** A grid of nv+1 rows by nu+1 columns from a callback; returns the first vertex index. */
  grid(nu: number, nv: number, fn: (i: number, j: number) => number, flip = false, diag?: (i: number, j: number) => boolean): number {
    const base = this.verts, w = nu + 1;
    for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) fn(i, j);
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) {
      const a = base + i * w + j, b = a + 1, c = a + w + 1, d = a + w;
      const alt = diag ? diag(i, j) : false;
      if (flip) this.quad(a, d, c, b, alt); else this.quad(a, b, c, d, alt);
    }
    return base;
  }

  /** Point on a ring at angle a (0 front, a quarter turn is the frame's +X). */
  ringPoint(r: Ring, a: number, extra: number, out: Vector3): Vector3 {
    const s = Math.sin(a), c = Math.cos(a), n = r.n ?? 2, e = 2 / n;
    const sx = Math.sign(s) * Math.pow(Math.abs(s), e), cz = Math.sign(c) * Math.pow(Math.abs(c), e);
    const rz = c >= 0 ? r.rz : r.rzb ?? r.rz;
    const x = sx * (r.rx + (r.wing ?? 0) * sx ** 6), z = cz * rz, l = Math.hypot(x, z) || 1, k = 1 + extra / l;
    return out.set(x * k, 0, z * k).applyQuaternion(r.q).add(r.c);
  }

  /** Loft a tube through rings. */
  tube(rings: Ring[], nu: number, o: TubeOpts): number {
    const us = o.uScale ?? 1, ROUND = Math.PI * 2;
    const first = o.sideSeam ? Math.round(nu * .75) : 0;
    // Folds that wander do not end where they began, and the tube would stand open along that line: its last fifth goes over into the beginning
    const open = o.disp ? rings.map((r, i) => Math.abs(o.disp!(r, i, ROUND) - o.disp!(r, i, 0)) > 1e-7) : [];
    const off = (r: Ring, i: number, a: number): number => { const d = o.disp!(r, i, a), k = open[i] ? Math.max(0, a / ROUND - 0.8) * 5 : 0; return k ? d + (o.disp!(r, i, a - ROUND) - d) * k * k * (3 - 2 * k) : d; };
    const base = this.grid(nu, rings.length - 1, (i, j) => {
      const r = rings[i], at = first ? (j + first) % nu : j, a = (at / nu) * Math.PI * 2;
      this.ringPoint(r, a, o.disp ? off(r, i, a) : 0, _p);
      _sk.clear(); o.skin(r, i, a, _p, _sk);
      _col[0] = _col[1] = _col[2] = _col[3] = 1; o.col?.(r, i, a, _col);
      _uv1[0] = _uv1[1] = 0; o.uv1?.(_p, _uv1, r, a);
      const circ = o.turns ?? Math.PI * (r.rx + r.rz);
      return this.vert(_p, _sk, (j / nu - 0.5) * circ * us, r.v * us, o.mat, _col, _uv1[0], _uv1[1]);
    });
    const cap = (ri: number, flip: boolean) => {
      const r = rings[ri], row = base + ri * (nu + 1);
      _sk.clear(); o.skin(r, ri, 0, r.c, _sk);
      _col[0] = _col[1] = _col[2] = _col[3] = 1; o.col?.(r, ri, 0, _col);
      _uv1[0] = _uv1[1] = 0; o.uv1?.(r.c, _uv1, r, Math.PI);
      const c = this.vert(r.c, _sk, 0, r.v * us, o.mat, _col, _uv1[0], _uv1[1]);
      for (let j = 0; j < nu; j++) flip ? this.tri(c, row + j + 1, row + j) : this.tri(c, row + j, row + j + 1);
    };
    if (o.cap0) cap(0, true);
    if (o.cap1) cap(rings.length - 1, false);
    return base;
  }

  /** Smooth normals over a range; vertices at one point share a normal, so UV seams do not show. */
  smooth(from = { v: 0, i: 0 }, to = this.mark()) {
    const acc = new Float64Array((to.v - from.v) * 3);
    const P = this.pos, I = this.idx;
    for (let t = from.i; t < to.i; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
      const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { const o = k - from.v * 3; if (o >= 0 && o < acc.length) { acc[o] += nx; acc[o + 1] += ny; acc[o + 2] += nz; } }
    }
    // Weld on a 50 micrometre grid. The first corner holds the sum for
    // its seam. Verify all three coordinates after hashing so unrelated
    // folds never share a normal, even at a collision.
    const count = to.v - from.v, first = from.v * 3;
    let size = 8; while (size < count * 2) size *= 2;
    // A zero slot is free. Its occupant is one plus the offset in acc.
    const table = new Int32Array(size), owner = new Int32Array(count);
    for (let i = 0; i < count; i++) {
      const o = i * 3, v = first + o;
      const x = Math.round(P[v] * 2e4), y = Math.round(P[v + 1] * 2e4), z = Math.round(P[v + 2] * 2e4);
      let k = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (size - 1);
      for (;;) {
        if (!table[k]) { table[k] = o + 1; owner[i] = o; break; }
        const seen = table[k] - 1, p = first + seen;
        if (Math.round(P[p] * 2e4) === x && Math.round(P[p + 1] * 2e4) === y && Math.round(P[p + 2] * 2e4) === z) {
          owner[i] = seen;
          acc[seen] += acc[o]; acc[seen + 1] += acc[o + 1]; acc[seen + 2] += acc[o + 2];
          break;
        }
        k = (k + 1) & (size - 1);
      }
    }
    for (let i = 0; i < count; i++) {
      const o = owner[i], v = first + i * 3;
      if (o === i * 3) {
        const x = acc[o], y = acc[o + 1], z = acc[o + 2], length = Math.hypot(x, y, z) || 1;
        this.nrm[v] = x / length; this.nrm[v + 1] = y / length; this.nrm[v + 2] = z / length;
      } else {
        this.nrm[v] = this.nrm[first + o]; this.nrm[v + 1] = this.nrm[first + o + 1]; this.nrm[v + 2] = this.nrm[first + o + 2];
      }
    }
  }

  setNormal(v: number, n: Vector3) { this.nrm[v * 3] = n.x; this.nrm[v * 3 + 1] = n.y; this.nrm[v * 3 + 2] = n.z; }

  toGeometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    g.setAttribute('uv1', new Float32BufferAttribute(this.uv1, 2));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 4));
    g.setAttribute('skinIndex', joints(this.si));
    g.setAttribute('skinWeight', new Float32BufferAttribute(this.sw, 4));
    g.setAttribute('mat', new Float32BufferAttribute(this.mat, 1));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

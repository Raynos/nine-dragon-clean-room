// Cloth for coat tails and scarves: a small grid of particles per piece.
// Position based, so it cannot blow up: each particle is pulled toward the
// shape the garment was cut in, tied to its top row, kept out of the legs and
// body, then blown by the air it moves through. Pure maths.
import { Quaternion, Vector3 } from 'three/webgpu';

export interface PatchSpec {
  name: string;
  cols: number; rows: number;
  /** Rest positions in person space, row by row from the pinned top. */
  rest: Float32Array;
  /** Bone the rest shape rides on. */
  bone: number;
  /** Pull toward the rest shape each 1/60 s, 0..1, a value per row. */
  hold: number[];
  /** Furthest a particle may sit from its rest place, metres, a value per row. */
  reach: number[];
  /** 0 the row turns with the bone, 1 it only yaws with it (it hangs). */
  hang: number[];
  /** Cloth half thickness kept clear of bodies. */
  skin: number;
  /** Which collider groups touch it. */
  collide: number;
  /** Rows pinned to the bone; 1 unless a patch is held along more. */
  pinRows?: number;
  /** Weight of air drag, 1/s. */
  drag: number;
}

/** A capsule between two points, moved by its owner every step. */
export interface Capsule { a: Vector3; b: Vector3; r: number; group: number }

export interface Frame { pos: Vector3; q: Quaternion }

const _g = new Vector3(), _l = new Vector3(), _d = new Vector3(), _n = new Vector3(), _u = new Vector3(), _v = new Vector3();
const _qy = new Quaternion(), _y = new Vector3(0, 1, 0);

export class Patch {
  readonly n: number;
  readonly pos: Float32Array; readonly prev: Float32Array; readonly goal: Float32Array; readonly nrm: Float32Array;
  /** Rest offsets from the bone, in the bone's rest frame. */
  readonly local: Float32Array;
  readonly lenU: Float32Array; readonly lenV: Float32Array; readonly lenTop: Float32Array;
  constructor(readonly spec: PatchSpec, boneRestPos: Vector3, boneRestQ: Quaternion) {
    const { cols, rows, rest } = spec;
    this.n = cols * rows;
    this.pos = new Float32Array(this.n * 3); this.prev = new Float32Array(this.n * 3);
    this.goal = new Float32Array(this.n * 3); this.nrm = new Float32Array(this.n * 3);
    this.local = new Float32Array(this.n * 3);
    this.lenU = new Float32Array(this.n); this.lenV = new Float32Array(this.n); this.lenTop = new Float32Array(this.n);
    const inv = boneRestQ.clone().invert();
    for (let i = 0; i < this.n; i++) {
      _l.set(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]).sub(boneRestPos).applyQuaternion(inv);
      this.local[i * 3] = _l.x; this.local[i * 3 + 1] = _l.y; this.local[i * 3 + 2] = _l.z;
    }
    const d = (a: number, b: number) => Math.hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1], rest[a * 3 + 2] - rest[b * 3 + 2]);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols) this.lenU[i] = d(i, i + 1);
      if (r + 1 < rows) this.lenV[i] = d(i, i + cols);
      this.lenTop[i] = r === 0 ? 0 : this.lenTop[i - cols] + d(i, i - cols);
    }
  }

  /** Where the rest shape is now. Lower rows lean on the yaw alone, so they hang. */
  setGoals(f: Frame) {
    const { cols, rows, hang } = this.spec, L = this.local, G = this.goal;
    // yaw of the bone: where its forward lands on the ground plane
    _d.set(0, 0, 1).applyQuaternion(f.q);
    _qy.setFromAxisAngle(_y, Math.atan2(_d.x, _d.z));
    for (let r = 0; r < rows; r++) {
      const h = hang[r];
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 3;
        _l.set(L[i], L[i + 1], L[i + 2]);
        _g.copy(_l).applyQuaternion(f.q);
        if (h > 0) { _l.applyQuaternion(_qy); _g.lerp(_l, h); }
        G[i] = _g.x + f.pos.x; G[i + 1] = _g.y + f.pos.y; G[i + 2] = _g.z + f.pos.z;
      }
    }
  }

  reset() { this.pos.set(this.goal); this.prev.set(this.goal); }

  step(dt: number, wind: Vector3, caps: Capsule[], floorY: number) {
    const { cols, rows, hold, reach, skin, drag } = this.spec, pin = this.spec.pinRows ?? 1;
    const P = this.pos, O = this.prev, G = this.goal, N = this.nrm;
    const g = -9.8 * dt * dt, k = Math.min(1, drag * dt);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 3;
      if (r < pin) { O[i] = P[i]; O[i + 1] = P[i + 1]; O[i + 2] = P[i + 2]; P[i] = G[i]; P[i + 1] = G[i + 1]; P[i + 2] = G[i + 2]; continue; }
      let vx = P[i] - O[i], vy = P[i + 1] - O[i + 1], vz = P[i + 2] - O[i + 2];
      // air: the cloth is dragged toward the wind, mostly across its face
      const rx = wind.x * dt - vx, ry = wind.y * dt - vy, rz = wind.z * dt - vz;
      const dn = rx * N[i] + ry * N[i + 1] + rz * N[i + 2];
      vx += (rx * 0.25 + N[i] * dn * 0.75) * k; vy += (ry * 0.25 + N[i + 1] * dn * 0.75) * k; vz += (rz * 0.25 + N[i + 2] * dn * 0.75) * k;
      O[i] = P[i]; O[i + 1] = P[i + 1]; O[i + 2] = P[i + 2];
      const h = hold[r];
      P[i] += vx * 0.985 + (G[i] - P[i]) * h; P[i + 1] += vy * 0.985 + g + (G[i + 1] - P[i + 1]) * h; P[i + 2] += vz * 0.985 + (G[i + 2] - P[i + 2]) * h;
    }
    for (let it = 0; it < 2; it++) {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (r + 1 < rows) this.link(i, i + cols, this.lenV[i], r < pin, r + 1 < pin, 1);
        if (c + 1 < cols) this.link(i, i + 1, this.lenU[i], r < pin, r < pin, 0.6);
      }
    }
    for (let r = pin; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 3, t = ((pin - 1) * cols + c) * 3;
      // never longer than the cloth from its pinned top
      let dx = P[i] - P[t], dy = P[i + 1] - P[t + 1], dz = P[i + 2] - P[t + 2];
      let d = Math.hypot(dx, dy, dz);
      const max = (this.lenTop[r * cols + c] - this.lenTop[(pin - 1) * cols + c]) * 1.03;
      if (d > max) { const s = max / d; P[i] = P[t] + dx * s; P[i + 1] = P[t + 1] + dy * s; P[i + 2] = P[t + 2] + dz * s; }
      // nor further from its cut than the row allows
      dx = P[i] - G[i]; dy = P[i + 1] - G[i + 1]; dz = P[i + 2] - G[i + 2];
      d = Math.hypot(dx, dy, dz);
      if (d > reach[r]) { const s = reach[r] / d; P[i] = G[i] + dx * s; P[i + 1] = G[i + 1] + dy * s; P[i + 2] = G[i + 2] + dz * s; }
      for (const cp of caps) {
        if (!(cp.group & this.spec.collide)) continue;
        _d.subVectors(cp.b, cp.a);
        const ll = _d.lengthSq();
        let u = ll > 0 ? ((P[i] - cp.a.x) * _d.x + (P[i + 1] - cp.a.y) * _d.y + (P[i + 2] - cp.a.z) * _d.z) / ll : 0;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        const qx = P[i] - (cp.a.x + _d.x * u), qy = P[i + 1] - (cp.a.y + _d.y * u), qz = P[i + 2] - (cp.a.z + _d.z * u);
        const q2 = qx * qx + qy * qy + qz * qz, rr = cp.r + skin;
        if (q2 < rr * rr && q2 > 1e-10) { const s = rr / Math.sqrt(q2) - 1; P[i] += qx * s; P[i + 1] += qy * s; P[i + 2] += qz * s; }
      }
      if (P[i + 1] < floorY + skin) P[i + 1] = floorY + skin;
      // a particle that still moved too far this step has lost its speed
      dx = P[i] - O[i]; dy = P[i + 1] - O[i + 1]; dz = P[i + 2] - O[i + 2];
      d = Math.hypot(dx, dy, dz);
      if (d > 0.25) { const s = 0.25 / d; O[i] = P[i] - dx * s; O[i + 1] = P[i + 1] - dy * s; O[i + 2] = P[i + 2] - dz * s; }
    }
    this.normals();
  }

  private link(a: number, b: number, rest: number, pa: boolean, pb: boolean, stiff: number) {
    if (pa && pb) return;
    const P = this.pos, i = a * 3, j = b * 3;
    const dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2];
    const d = Math.hypot(dx, dy, dz);
    if (d < 1e-7) return;
    let e = (d - rest) / d;
    e *= e > 0 ? stiff : stiff * 0.35; // cloth resists stretch far more than it resists folding
    const wa = pa ? 0 : pb ? 1 : 0.5, wb = pb ? 0 : pa ? 1 : 0.5;
    P[i] += dx * e * wa; P[i + 1] += dy * e * wa; P[i + 2] += dz * e * wa;
    P[j] -= dx * e * wb; P[j + 1] -= dy * e * wb; P[j + 2] -= dz * e * wb;
  }

  /** Outward normals: down the cloth crossed with along it. */
  normals() {
    const { cols, rows } = this.spec, P = this.pos, N = this.nrm;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const c0 = c > 0 ? c - 1 : c, c1 = c + 1 < cols ? c + 1 : c, r0 = r > 0 ? r - 1 : r, r1 = r + 1 < rows ? r + 1 : r;
      const a = (r * cols + c0) * 3, b = (r * cols + c1) * 3, t = (r0 * cols + c) * 3, u = (r1 * cols + c) * 3;
      _u.set(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]);
      _v.set(P[u] - P[t], P[u + 1] - P[t + 1], P[u + 2] - P[t + 2]);
      _n.crossVectors(_v, _u).normalize();
      const i = (r * cols + c) * 3;
      N[i] = _n.x; N[i + 1] = _n.y; N[i + 2] = _n.z;
    }
  }
}

/** Every patch of one person, stepped on a fixed clock. */
export class ClothSim {
  readonly patches: Patch[] = [];
  readonly caps: Capsule[] = [];
  private acc = 0;
  private started = false;
  static readonly STEP = 1 / 60;

  add(spec: PatchSpec, boneRestPos: Vector3, boneRestQ: Quaternion): Patch {
    const p = new Patch(spec, boneRestPos, boneRestQ);
    this.patches.push(p);
    return p;
  }

  /**
   * Advance by dt. frameOf gives each patch's bone in the world now; the caller has already moved the capsules.
   * Returns the number of steps taken.
   */
  update(dt: number, frameOf: (bone: number) => Frame, wind: Vector3, floorY: number, reset = false): number {
    for (const p of this.patches) p.setGoals(frameOf(p.spec.bone));
    if (!this.started || reset) {
      for (const p of this.patches) { p.reset(); p.normals(); }
      this.started = true; this.acc = 0;
      return 0;
    }
    this.acc = Math.min(this.acc + dt, ClothSim.STEP * 3);
    let n = 0;
    while (this.acc >= ClothSim.STEP - 1e-6) {
      for (const p of this.patches) p.step(ClothSim.STEP, wind, this.caps, floorY);
      this.acc -= ClothSim.STEP; n++;
    }
    return n;
  }
}
